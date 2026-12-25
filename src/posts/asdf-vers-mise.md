---
title: "De asdf à mise : versions, tâches et secrets dans un seul fichier"
date: 2027-01-05
updated: ""
excerpt: >-
  J'ai donné un talk sur asdf dans trois conférences. Aujourd'hui, je ne
  l'utilise plus : mise gère mes versions, mais aussi mes tâches et mes secrets,
  dans un seul fichier.
tldr:
  - "mise reprend l'idée d'asdf et décrit les outils, les tâches et l'environnement d'un projet dans un seul `mise.toml`."
  - "La bascule est rapide : mise lit les fichiers `.tool-versions` existants, on migre projet par projet."
  - "Les secrets SOPS sont déchiffrés à la volée ; avec `mise activate`, ils restent dans le shell tant qu'on est dans le dossier."
tags:
  - blog
  - mise
  - outils
redirect_from: []
draft: true
star: false
noToc: false
aiAssisted: true
coauthors: []
metaTitle: "De asdf à mise : versions, tâches et secrets · Sylvain"
metaDesc: >-
  Pourquoi je suis passé d'asdf à mise : versions des outils, tâches à la place
  du Makefile, et secrets SOPS déchiffrés à la volée, dans un seul mise.toml.
---
{# TODO Sylvain : premier jet dans ton style, à relire et reprendre à ta façon. #}

Il y a quelque temps, je suis monté sur scène pour parler d'[asdf](https://asdf-vm.com/), un outil pour gérer les versions de tous ses outils (Node, Python, Terraform…) projet par projet. Le talk est passé par le DevFest Nantes, Devoxx France et le BreizhCamp, et [les vidéos sont toujours en ligne](/talks/#asdf-un-outil-pour-toutes-vos-versions).

Aujourd'hui, je n'utilise plus asdf. Pas parce qu'il est mauvais, loin de là, mais parce que [mise](https://mise.jdx.dev/) fait la même chose, et bien plus.

Pourtant, j'ai mis du temps à passer le cap. J'avais vu mise prendre de l'ampleur, et on vantait partout sa rapidité par rapport à asdf, mais je restais accroché à ma config asdf. Et puis, soyons honnêtes, changer d'outil, c'était aussi refaire mon talk, ou ne plus pouvoir le présenter 😅

C'est finalement un collègue qui m'a décidé : il a basculé d'asdf à mise en une heure. Quelques semaines plus tard, j'ai emboîté le pas, et la migration a été tout aussi rapide.

## Ce qu'asdf faisait très bien

Un fichier `.tool-versions` à la racine du projet, une ligne par outil, et chaque personne qui clone le dépôt a les mêmes versions que moi. Fini le « chez moi ça marche » parce que j'ai Node 20 et toi Node 22.

L'avantage : un seul outil pour tout, au lieu de nvm, pyenv, tfenv et compagnie.

L'inconvénient ? Tout le reste. Les commandes du projet vivaient dans un Makefile ou des scripts, les variables d'environnement dans un `.envrc`, et les secrets… dans un coin, en espérant ne jamais les commiter 🥲

## mise, c'est quoi ?

mise reprend l'idée d'asdf, mais décrit dans un seul fichier, `mise.toml`, trois choses : les outils, les tâches et l'environnement.

Bonne nouvelle pour la migration : mise lit les fichiers `.tool-versions` existants et sait utiliser les plugins asdf. On peut donc basculer sans rien casser, et migrer projet par projet.

## Les versions

```toml
[tools]
node = "26"
```

C'est tout ce qu'il faut pour ce site. `mise install` installe Node et, une fois mise activé dans le shell (`mise activate`), c'est cette version qui est utilisée dès qu'on entre dans le dossier.

Là où mise va plus loin, c'est sur la provenance des outils. En plus des plugins asdf, il sait récupérer un binaire depuis les releases GitHub, depuis le registre [aqua](https://aquaproj.github.io/), ou passer par pipx, npm, cargo… Plus besoin d'attendre qu'un plugin existe pour l'outil qu'on veut :

```toml
[tools]
opentofu = "1.13.13"
sops = "3.13.3"
"aqua:rhysd/actionlint" = "1.7.12"
"pipx:ssh-audit" = "3.9.0"
```

## Les tâches

Deuxième morceau : les tâches. Sur ce site, plus besoin de se souvenir de la bonne commande npm et de la bonne variable d'environnement :

```toml
[tasks.install]
description = "Installe les dépendances npm"
run = "npm install"
sources = ["package.json", "package-lock.json"]
outputs = ["node_modules/.package-lock.json"]

[tasks.build]
description = "Génère le site de production dans dist/"
depends = ["install", "clean"]
run = "ELEVENTY_ENV=production npm run production"
```

`mise run build` installe les dépendances, nettoie, puis construit. Et grâce à `sources` et `outputs`, `npm install` n'est relancé que si `package.json` a changé depuis la dernière fois.

Enfin, `mise tasks` liste tout ce qu'on peut faire dans le projet, description comprise. Bien pratique quand on revient sur un projet six mois plus tard et qu'on a tout oublié !

Bref, mon Makefile a pris sa retraite 😊

## L'environnement, et les secrets

Troisième morceau, et celui qui m'a définitivement convaincu : l'environnement.

```toml
[env]
_.path = [".venv/bin"]
_.file = { path = "secrets/secrets.sops.yaml", redact = true }
```

`_.file` charge un fichier dans l'environnement, y compris un fichier chiffré avec [SOPS](https://github.com/getsops/sops) : mise le déchiffre à la volée. Les secrets restent chiffrés sur le disque et ne sont en clair qu'en mémoire. Avec `redact = true`, leurs valeurs sont en plus masquées dans la sortie des tâches, au cas où un script un peu bavard déciderait de les afficher. Attention, `mise env`, lui, les affiche toujours.

Un point à garder en tête : avec `mise activate`, les secrets sont dans l'environnement du shell tant qu'on reste dans le dossier, donc lisibles par toutes les commandes qu'on y lance.

Dans mon dépôt homelab, c'est comme ça qu'OpenTofu reçoit ses jetons d'API, sans qu'aucun secret ne traîne en clair sur le disque :

{% raw %}
```toml
[env]
TF_VAR_api_key = "{{ env.api_key | default(value='') }}"
```
{% endraw %}

Si SOPS ne vous dit rien, j'en ai parlé dans [un autre talk](/talks/#sops-passez-un-savon-a-vos-secrets-en-clair).

## Les pièges

Tout n'est pas rose pour autant.

**Les versions qui bougent.** `node = "26"` prend la dernière 26.x disponible : pratique, mais deux machines peuvent se retrouver avec deux versions différentes. Pour un projet où ça compte, j'épingle la version complète, et Renovate, qui sait lire un `mise.toml`, me propose les mises à jour.

**La CI.** Si la CI installe ses outils de son côté, on maintient les versions à deux endroits, et elles finissent par diverger. Il existe une [action GitHub](https://github.com/jdx/mise-action) qui installe les outils du `mise.toml`.

**mise bouge vite.** Plusieurs nouvelles versions par semaine. C'est plutôt bon signe, mais il arrive qu'un comportement change. Exemple vécu : la bibliothèque SOPS intégrée à mise ne savait pas lire mes clés age post-quantiques, il a fallu lui dire de passer par le binaire `sops` (`sops.rops = false`).

## Et maintenant ?

Si vous utilisez déjà asdf, la bascule ne coûte presque rien : installez mise, lancez-le dans un projet avec un `.tool-versions`, et tout fonctionne. Ensuite, déplacez une tâche, puis une variable d'environnement, et voyez si vous revenez en arrière.

De mon côté, je ne reviendrai pas en arrière, même si asdf reste un excellent outil, et c'est grâce à lui que j'ai pris l'habitude d'épingler mes versions 😉
