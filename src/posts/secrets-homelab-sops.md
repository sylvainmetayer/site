---
title: "Où ranger les secrets d'un homelab, SOPS ou Ansible Vault ?"
date: 2027-01-12
updated: ""
excerpt: >-
  Mots de passe, jetons d'API, clés de chiffrement : un homelab en accumule vite.
  Comment je les range dans Git avec SOPS et age, comment je les fais tourner, et
  pourquoi je n'utilise pas Ansible Vault.
tldr:
  - "SOPS chiffre les valeurs d'un fichier (YAML, JSON…) et laisse les clés en clair : les secrets vivent dans Git, et le diff reste lisible."
  - "Chaque destinataire (une clé age) peut déchiffrer ; changer la liste des destinataires ne suffit pas, il faut aussi renouveler la clé de données (`updatekeys` puis `rotate`)."
  - "Ansible Vault reste simple et sans dépendance pour un projet 100 % Ansible, mais il repose sur un mot de passe partagé et ne sert à rien en dehors d'Ansible."
tags:
  - blog
  - sops
  - secrets
  - homelab
redirect_from: []
draft: true
star: false
noToc: false
aiAssisted: true
coauthors: []
metaTitle: "Secrets d'un homelab : SOPS, age ou Ansible Vault ? · Sylvain"
metaDesc: >-
  Où ranger les secrets d'un homelab dans Git : SOPS et age (arborescence, clés,
  rotation) face à Ansible Vault, avec les commandes essayées et leurs limites.
---
{# TODO Sylvain : premier jet écrit à partir des slides du talk, de la documentation de SOPS, d'age et d'Ansible, et de la documentation publique du homelab. Les passages « À compléter par Sylvain » attendent ton vécu : rien n'y est inventé. #}

Un homelab, c'est vite des dizaines de secrets : jetons d'API de l'hébergeur, mots de passe de bases de données, clés de chiffrement des sauvegardes… Et la même question revient à chaque projet : où persister la valeur de ces secrets ?

Je me la suis posée assez souvent pour en faire un talk, [« SOPS, passez un savon à vos secrets en clair ! »](/talks/#sops-passez-un-savon-a-vos-secrets-en-clair), que j'ai donné à BDX I/O, Touraine Tech, SnowCamp, au DevFest Toulouse, à Sunny Tech, au BreizhCamp et à Devoxx France. Les slides sont [en ligne](https://github.com/sylvainmetayer/talk-sops), mais il n'existait pas d'article : le voici, avec ce que le talk n'a pas le temps de dire, comme la rotation des clés ou la comparaison avec Ansible Vault.

> **À compléter par Sylvain :** l'histoire derrière le talk. Quel projet t'a fait chercher une solution ? Qu'utilisais-tu avant (variables à la main, fichier `.env` ignoré par Git, autre chose) ?

## Les options qu'on a sur la table

Dans le talk, je pars de cette question et je liste les pistes :

- le **fournisseur de cloud** (gestionnaire de secrets de l'hébergeur) : pratique, mais ça demande une configuration manuelle, et ça n'existe pas chez soi ;
- **à la main** dans l'application : ça marche jusqu'au jour où il faut tout reconstruire ;
- un **coffre** de type Vault : très complet, mais c'est une brique de plus à installer, à sauvegarder et à maintenir ;
- **dans le code source**, chiffrés : c'est le cas de SOPS.

Pour un homelab, la dernière option a un gros avantage : les secrets voyagent avec le reste de la configuration, sont versionnés, et sont relus en pull request comme n'importe quel changement. Aucun serveur à maintenir.

## SOPS en deux minutes

[SOPS](https://github.com/getsops/sops) (« Secrets OPerationS ») est lancé en 2015 chez Mozilla, et rejoint la CNCF en 2023 comme projet Sandbox. C'est un éditeur de fichiers chiffrés : il lit du YAML, du JSON, du `.env` ou de l'INI, et **chiffre les valeurs, pas les clés**.

Voici un fichier avant et après (la valeur est inventée, comme toutes celles de cet article) :

```yaml title="infra/app.sops.yaml"
# avant
db_password: correct-horse-battery-staple
api_token: demo-token-not-real
```

```yaml title="infra/app.sops.yaml"
# après : sops encrypt -i infra/app.sops.yaml
db_password: ENC[AES256_GCM,data:rgsbPUFP/kTufcK5SNqEXccevmf6TbW9Yx1dzQ==,iv:…,tag:…,type:str]
api_token: ENC[AES256_GCM,data:6czMC2bZ1VeX/feFV0dY46PKRA==,iv:…,tag:…,type:str]
sops:
    age:
        - recipient: age1pq1…
          enc: |
            -----BEGIN AGE ENCRYPTED FILE-----
            …
            -----END AGE ENCRYPTED FILE-----
    lastmodified: "2026-12-25T15:43:06Z"
    mac: ENC[AES256_GCM,data:…]
    version: 3.13.3
```

Le fonctionnement tient en trois phrases :

1. une **clé de données** unique chiffre le contenu du fichier, en symétrique ;
2. cette clé de données est elle-même chiffrée **une fois par destinataire**, avec sa clé publique ;
3. tout est rangé dans le fichier, sous la clé `sops`, y compris la liste des destinataires.

Conséquence directe : tant qu'**un** des destinataires a accès au fichier, il peut le lire, et le modifier. Dans les deux sens, c'est le même droit.

Autre conséquence agréable : comme les clés restent en clair, on voit dans Git *quelle* variable a changé, sans voir sa valeur. Les commentaires YAML, eux, sont chiffrés. La documentation du collection Ansible `community.sops` en fait d'ailleurs un argument : on voit quels fichiers contiennent quelles variables, mais pas les valeurs[^ansible-sops].

## Les clés : age, et un détail qui a changé depuis mon talk

SOPS sait chiffrer avec AWS KMS, GCP KMS, Azure Key Vault, PGP… et [age](https://github.com/FiloSottile/age), que j'utilise dans le talk : un outil de chiffrement simple, sans configuration, avec des clés explicites. Une clé se génère ainsi :

```bash
age-keygen -o alice.key
```

La clé publique (le destinataire) est affichée, la clé privée est dans `alice.key`. Un détail a changé depuis mon talk, dont les slides montrent une clé `age1…` courte. Depuis age 1.3, les clés **post-quantiques** sont gérées, et la 1.4.0 génère ce type de clé par défaut. Elle affiche aussi un avertissement dès qu'on chiffre pour une ancienne clé :

```text
age: warning: the encrypted file could be decrypted by a future quantum computer,
see https://age-encryption.org/pq-warning
```

Les nouvelles clés commencent par `age1pq1` et sont **beaucoup** plus longues : le README d'age en donne une longueur de près de 2 000 caractères. Ça se voit dans le `.sops.yaml` et dans l'en-tête de chaque fichier chiffré.

Le raisonnement des auteurs d'age vaut la peine d'être lu[^age-pq] : un fichier chiffré qui traîne dans un dépôt Git y reste pour toujours, et peut être copié aujourd'hui pour être déchiffré demain. C'est exactement le cas d'un secret rangé dans un historique Git. Pour des mots de passe qu'on fait tourner de toute façon, le risque est modéré ; pour une clé qui chiffre des sauvegardes, c'est moins évident.

Pour déchiffrer, SOPS lit la clé privée dans le fichier que désigne la variable `SOPS_AGE_KEY_FILE` (et, sans elle, dans `~/.config/sops/age/keys.txt`).

> **À compléter par Sylvain :** ta migration vers des destinataires post-quantiques. Pourquoi, quand, ce qui a cassé (l'intégration de SOPS dans mise, par exemple : voir plus bas). Et si tu gardes des clés classiques quelque part.

## L'arborescence du dépôt

Voici une arborescence **inventée**, mais qui suit les règles que je me suis fixées :

```text
mon-homelab/
├── .sops.yaml                 # les destinataires, la seule config SOPS
├── mise.toml                  # charge les secrets des tâches (voir plus bas)
├── secrets/
│   ├── infra.sops.yaml        # lu par OpenTofu (jetons des fournisseurs)
│   ├── apps.sops.yaml         # lu par les playbooks Ansible
│   └── secrets-rotation.yaml  # l'inventaire : qui, quand, comment
├── ansible/
└── tofu/
```

### Un fichier par public

La règle qui m'a le plus servi : **un fichier par ensemble de destinataires**. Dans mon homelab, la CI déchiffre les secrets des playbooks pour déployer, mais elle n'a aucune raison de lire les jetons des fournisseurs de cloud. Sa clé est donc destinataire d'un seul des deux fichiers : si elle fuit, les jetons de l'hébergeur restent fermés[^adr9].

C'est `.sops.yaml` qui décide, par expression régulière sur le chemin du fichier :

```yaml title=".sops.yaml"
creation_rules:
  - path_regex: ^secrets/infra\.sops\.yaml$
    key_groups:
      - age:
          - age1pq1…   # alice (poste perso)
          - age1pq1…   # secours (copie hors ligne)
  - path_regex: ^secrets/apps\.sops\.yaml$
    key_groups:
      - age:
          - age1pq1…   # alice
          - age1pq1…   # secours
          - age1pq1…   # ci
```

Deux pièges que j'ai rencontrés en essayant les commandes pour cet article :

- avec **plusieurs règles qui peuvent correspondre**, c'est la première qui s'applique. Dans mon essai, un fichier `prod` qui correspondait à deux règles n'a reçu que les destinataires de la première ;
- un fichier qui ne correspond à **aucune** règle est refusé (`no matching creation rules found`), même si on passe `--age` à la main, tant qu'un `.sops.yaml` est trouvé dans le dossier ou ses parents.

### Dans le dépôt, ou à côté ?

Mon dépôt d'infrastructure est public. Les fichiers SOPS y étaient donc publics aussi : chiffrés, mais avec la valeur chiffrée de chaque secret, et l'inventaire de leurs noms. J'ai fini par les sortir dans un dépôt privé monté en sous-module (la décision est [écrite en ADR](https://github.com/sylvainmetayer/homelab/blob/main/docs/adr/0018-secrets-depot-prive.md)). Le coût : un changement de secret devient deux commits, un dans le dépôt privé et un pour avancer le sous-module.

> **À compléter par Sylvain :** ce qui t'a fait passer du dépôt public au dépôt privé, et si ça valait le coup. Un dépôt public avec des fichiers SOPS, c'est aussi le choix du talk : à toi de dire où tu te situes aujourd'hui.

### Le piège Ansible : le nom des clés

Une subtilité propre à Ansible, notée dans ma documentation : les variables chargées avec `community.sops.load_vars` atterrissent dans la couche `include_vars`, qui **passe devant** les `vars:` d'un play ou d'un rôle depuis ansible-core 2.21. Si une clé SOPS porte le même nom qu'une variable de rôle, elle l'écrase sans bruit. J'ai donc deux règles : une clé SOPS ne porte jamais le nom d'une variable de rôle, et on la préfixe par instance (`prod_app_db_password`, `demo_app_db_password`). Un script de lint vérifie que personne ne l'oublie[^adr9].

## Utiliser les secrets

Quelques commandes de base, toutes essayées avec une clé jetable créée pour l'occasion :

```bash
# lancer une commande avec les valeurs du fichier dans son environnement
sops exec-env infra/app.sops.yaml './deploy.sh'

# modifier une valeur sans passer par l'éditeur
printf '"nouvelle-valeur"' | sops set --value-stdin infra/app.sops.yaml '["api_token"]'
```

Avec `sops set`, on peut passer la valeur en argument, mais elle se retrouve alors dans la liste des processus (et dans l'historique du shell) : `--value-stdin` ou `--value-file` évitent cela.

Pour le reste, des connecteurs existent pour la plupart des outils de déploiement (Terraform/OpenTofu, Ansible, Argo CD, Flux, Kustomize…), ce sont ceux que montre la conclusion du talk. Côté Ansible, c'est la collection [`community.sops`](https://docs.ansible.com/projects/ansible/latest/collections/community/sops/index.html), qui demande que SOPS soit installé sur la machine qui lance Ansible[^ansible-sops]. Et pour les tâches du quotidien, [mise](https://mise.jdx.dev/environments/secrets/sops.html) sait charger un fichier SOPS dans l'environnement avec `_.file` : les valeurs sont masquées dans la sortie des tâches avec `redact = true`, mais `mise env`, lui, les affiche toujours.

Le talk montre aussi un petit confort : un filtre Git qui déchiffre le fichier à la volée pour afficher un diff lisible (`git config diff.sopsdiffer.textconv "sops -d"`, avec une ligne `diff=sopsdiffer` dans `.gitattributes`). À réserver aux postes qui ont la clé, bien sûr. {# TODO Sylvain : commande reprise des slides, non rejouée pour ce premier jet (déchiffrement direct refusé par le garde-fou de la session). #}

## Faire tourner les secrets

« Rotation » recouvre en fait trois choses différentes.

### Changer la valeur d'un secret

La plus courante : un jeton est renouvelé chez le fournisseur. La règle que je suis : **créer le nouveau, basculer, vérifier, puis révoquer l'ancien**. Dans l'ordre :

1. nouveau jeton chez le fournisseur ;
2. `sops set` dans le fichier ;
3. déploiement, ou `tofu plan` qui doit être vide ;
4. révocation de l'ancien.

Révoquer avant de vérifier, c'est couper sa propre CI. Chaque clé du fichier a aussi une entrée dans un inventaire (`secrets-rotation.yaml`) : sa nature, la date de la dernière rotation et le lien vers la procédure. Un contrôle en CI échoue si une clé n'a pas d'entrée, et un autre alerte quand une échéance est dépassée[^rotation].

> **À compléter par Sylvain :** une rotation vécue (une vraie, avec ce qui a coincé), et ce que l'inventaire t'a évité. Le chiffre qui te parle : combien de clés suivies, quelles échéances.

### Changer qui peut lire

Une personne arrive, une machine est perdue, la clé de la CI change : il faut modifier la liste des destinataires. On change `.sops.yaml`, puis :

```bash
sops updatekeys -y secrets/apps.sops.yaml
sops rotate -i secrets/apps.sops.yaml
```

Les deux commandes ne font pas la même chose. `updatekeys` met à jour la liste des destinataires du fichier d'après `.sops.yaml`. `rotate` génère une **nouvelle clé de données** et chiffre à nouveau toutes les valeurs. Dans mon essai, après `updatekeys` seul, l'ancien destinataire n'ouvrait plus le nouveau fichier... mais ouvrait toujours la version précédente, celle qui reste dans l'historique Git, puisque la clé de données n'avait pas changé. Après `rotate`, les valeurs chiffrées sont différentes, ce qui change le diff.

Et il faut garder en tête la limite : **l'historique Git reste lisible par l'ancienne clé**. Si une clé a été volée, `rotate` ne suffit pas : il faut aussi changer les secrets eux-mêmes.

### Perdre une clé

Là, tout dépend de la clé de secours. Mon homelab a une clé age « secours » en plus des clés de travail, avec **deux copies** à deux endroits différents, et un test chaque trimestre : on déchiffre les fichiers avec cette seule clé, un script le fait et note la date du dernier succès, et une alerte se déclenche au-delà de 100 jours[^secours]. Une clé de secours qu'on n'a jamais essayée est une clé dont on ignore si elle fonctionne.

> **À compléter par Sylvain :** si tu as déjà dû t'en servir, ou si le test trimestriel a déjà révélé un problème.

## Pourquoi pas Ansible Vault ?

[Ansible Vault](https://docs.ansible.com/projects/ansible/latest/vault_guide/index.html) est livré avec Ansible : pas de binaire en plus, pas de clé à générer. C'est un vrai avantage, et pour un projet 100 % Ansible, avec une personne ou deux, il suffit très bien. Voici pourtant ce que dit sa documentation, et pourquoi ça ne m'a pas suffi.

**C'est un mot de passe, pas des destinataires.** Un secret Vault est chiffré avec un mot de passe, qu'il faut fournir à nouveau pour le lire. On peut en avoir plusieurs, avec des *vault IDs*, par exemple un par environnement ou par niveau d'accès. Mais l'identifiant n'est qu'une étiquette : par défaut, Ansible ne vérifie même pas qu'elle correspond au mot de passe fourni[^vault-ids]. Donner accès à une personne, c'est lui confier le mot de passe ; la retirer, c'est le changer pour tout le monde (`ansible-vault rekey`). Avec SOPS, chaque personne et chaque machine a sa propre clé, qu'on ajoute ou qu'on retire de la liste.

**Soit tout le fichier, soit variable par variable.** Vault chiffre un fichier entier (les noms des variables disparaissent, et un diff n'a plus rien à montrer) ou chaque valeur séparément, avec `ansible-vault encrypt_string`. La documentation précise que dans ce second cas on ne peut **pas** changer le mot de passe (« you cannot rekey encrypted variables ») et que Ansible déchiffre tous les fichiers chiffrés qu'un play référence[^vault-files]. SOPS laisse les clés en clair et ne chiffre que les valeurs, dans un fichier qui reste un YAML lisible.

**Ça ne sert qu'à Ansible.** Un fichier Vault se lit avec Ansible. Mes secrets servent aussi à OpenTofu, à mise, à la CI. Avec SOPS, un seul format, plusieurs outils.

**Un éditeur qui peut faire fuiter.** `ansible-vault edit` passe par votre éditeur, et la documentation prévient que ses fichiers annexes peuvent contenir une copie en clair des secrets[^vault-files]. SOPS passe aussi par un éditeur : la même vigilance s'applique aux deux.

Vault n'est donc pas « mauvais » : la page de `community.sops` elle-même dit que la variété des sources de clés rend SOPS plus facile à utiliser dans des environnements complexes qu'Ansible Vault[^ansible-sops], ce qui est exactement mon cas, et pas forcément le vôtre.

> **À compléter par Sylvain :** ta vraie raison. As-tu déjà utilisé Ansible Vault ? Qu'est-ce qui t'a fait basculer, ou qu'est-ce qui t'a fait ne jamais l'essayer ? Ce paragraphe est reconstitué de la documentation, pas de ton vécu.

## Ce que SOPS ne fait pas

- **Il ne remplace pas la gestion des clés.** Si la seule clé privée est sur un poste qui meurt, les secrets sont perdus : d'où la clé de secours.
- **Il n'y a pas d'audit.** Un coffre sait dire qui a lu quoi ; avec des fichiers dans Git, on sait qui a modifié, pas qui a déchiffré.
- **Lire = modifier.** Pas de droit en lecture seule pour un destinataire.
- **Les secrets déchiffrés finissent quelque part.** Dans l'environnement d'un processus, dans un fichier généré par Ansible, dans un conteneur : SOPS protège le dépôt, pas la machine qui s'en sert. Chez moi, les fichiers de configuration générés ont des droits restreints et ne sont pas affichés dans les journaux de déploiement.
- **L'intégration à mise** a un angle mort : la bibliothèque SOPS intégrée de mise ne lit pas les destinataires post-quantiques. Il faut lui demander de passer par le binaire `sops` (`sops.rops = false`)[^mise-sops].

## Alors, SOPS ou Ansible Vault ?

Tableau : de quoi dépend le choix.

| | SOPS + age | Ansible Vault |
| --- | --- | --- |
| Installation | un binaire en plus (SOPS, age) | déjà dans Ansible |
| Qui peut lire | une clé par personne ou machine | un mot de passe par vault ID |
| Retirer quelqu'un | retirer sa clé, `updatekeys`, `rotate` | changer le mot de passe (`rekey`) |
| Diff dans Git | clés en clair, valeurs chiffrées | fichier entier opaque, ou valeur par valeur |
| Autres outils (OpenTofu, mise, CI) | oui | non |
| Idéal pour | plusieurs outils, plusieurs personnes ou machines | un projet Ansible seul, petit |

Si vous n'utilisez qu'Ansible, que vous êtes seul et que l'idée d'un binaire en plus vous gêne, Vault est un point de départ honnête. Dès que les secrets doivent servir à plusieurs outils, ou à plusieurs personnes ou machines, SOPS et age commencent à valoir leur petite complexité.

> **À compléter par Sylvain :** ta conclusion personnelle, et le conseil que tu donnes à la fin du talk. Plus un lien vers la vidéo qui te semble la meilleure.

[^ansible-sops]: [Protecting Ansible secrets with SOPS](https://docs.ansible.com/projects/ansible/latest/collections/community/sops/docsite/guide.html), documentation de la collection `community.sops`.
[^age-pq]: [README d'age](https://github.com/FiloSottile/age#post-quantum-keys), sections « Post-quantum keys » et « Legacy non-PQ keys ».
[^adr9]: [ADR 0009](https://github.com/sylvainmetayer/homelab/blob/main/docs/adr/0009-sops-age-deux-fichiers.md) du dépôt homelab : deux fichiers, une clé de CI qui n'ouvre que l'un d'eux, et la règle de nommage des clés.
[^rotation]: [Rotation planifiée des secrets](https://github.com/sylvainmetayer/homelab/blob/main/docs/runbooks/rotation-des-secrets.md), dans la documentation publique du homelab.
[^secours]: [Tester la clé age de secours](https://github.com/sylvainmetayer/homelab/blob/main/docs/runbooks/test-cle-secours.md), même dépôt.
[^vault-ids]: [Managing vault passwords](https://docs.ansible.com/projects/ansible/latest/vault_guide/vault_managing_passwords.html) : « By default, the vault ID label is only a hint ».
[^vault-files]: [Encrypting content with Ansible Vault](https://docs.ansible.com/projects/ansible/latest/vault_guide/vault_encrypting_content.html).
[^mise-sops]: [SOPS files](https://mise.jdx.dev/environments/secrets/sops.html), documentation de mise.
