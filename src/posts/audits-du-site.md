---
title: "J'ai fait auditer mon site : 245 règles Opquast plus tard"
date: 2026-12-02
updated: ""
excerpt: >-
  Je pensais mon site plutôt propre. Un audit des 245 règles Opquast m'a montré
  qu'il lui manquait surtout ce que je n'avais jamais pensé à écrire.
tags:
  - blog
  - eleventy
  - opquast
redirect_from: []
draft: true
star: false
noToc: false
coauthors: []
metaTitle: "Audit Opquast d'un site perso : 245 règles · Sylvain"
metaDesc: >-
  Retour sur l'audit Opquast (245 règles) de sylvain.dev : ce qui manquait, ce
  qui a été corrigé, et ce que j'ai choisi de laisser.
---
Fin octobre, j'ai terminé [la refonte du site](/changelog/). Tout était au vert : HTML valide, accessibilité, liens… J'étais plutôt content de moi.

Sauf que ces contrôles ne vérifient que ce qu'on leur demande de vérifier. Je me suis donc demandé ce que valait vraiment le site, vu de l'extérieur.

Je l'ai fait passer à travers les 245 règles d'[Opquast](https://www.opquast.com/).

## Opquast, c'est quoi ?

[Opquast](https://checklists.opquast.com/fr/qualite-numerique/) est une liste de 245 bonnes pratiques pour la qualité d'un site web : contenu, sécurité, formulaires, liens, performances, un peu de tout.

L'avantage : chaque règle se vérifie par oui ou par non, sans débat possible.

L'inconvénient ? 245 règles, c'est long à vérifier à la main. J'ai donc confié l'audit à un agent IA, [Claude Code](https://www.anthropic.com/claude-code)[^prompt], qui a croisé plusieurs sources : un script d'analyse sur les 101 pages du site, les contrôles déjà présents dans le dépôt, les en-têtes renvoyés par la production, et quelques vérifications dans un navigateur. Mon rôle a été de relire le rapport et de trancher.

## Le verdict

Sur les 245 règles, 113 ne s'appliquent pas : pas de boutique, pas de newsletter, pas de formulaire d'inscription. Sur les 130 qui restent[^1], 100 étaient respectées (soit 77 %), 21 ne l'étaient pas et 9 l'étaient en partie.

La bonne nouvelle : la technique tenait la route ! En-têtes de sécurité, HTTPS, page 404, compression, cache, accessibilité, rien à redire.

La moins bonne ? Presque tout ce qui manquait relevait de l'éditorial et du légal. Autrement dit, tout ce qu'aucun outil ne m'avait jamais signalé, parce que ça ne casse rien => A REFORMULER.

Pourtant, ce n'est pas faute d'être [certifié Opquast](https://directory.opquast.com/fr/certificat/L1OBJQ/). Comme quoi, un rappel de temps à autre ne fait de mal à personne 😅

## Ce qui manquait

Le plus gênant d'abord : il n'y avait aucune page sur la confidentialité. Le site mesure son audience (sans cookie), et rien ne le disait clairement. C'est réglé avec des [mentions légales](/mentions-legales/), liées dans le pied de page. => A fusionner avec section du dessous, et à reformuler.

Même chose pour la **licence des textes** : le code du site est libre, mais rien ne disait si l'on pouvait reprendre un article. Les textes sont désormais sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr).

Ensuite, une série de petites choses que je n'avais jamais remarquées :

- le lien « plan du site » menait vers un fichier XML brut, il mène maintenant vers une [vraie page](/plan/) ;
- Plusieurs pages contenaient des sigles jamais expliqués (CI, SSH, YAML…). La première occurrence de chaque sigle est maintenant expliquée au survol, et un [glossaire](/glossaire/) les rassemble ;
- le curseur de l'en-tête clignotait sans fin, il s'arrête maintenant après quatre clignotements.

Ma préférée : un titre « TODO » oublié dans un article de 2020 (Indiquer le lien vers l'article concerné). Six ans qu'il était là, sans que personne ne le remarque ! 😆

Le reste tient en une ligne : la durée des vidéos, le poids du CV en PDF, les dates écrites en toutes lettres plutôt que `2023-04-27`.

## Ce que j'ai laissé de côté

Tout corriger n'aurait pas eu de sens, et quelques écarts restent, en connaissance de cause :

- les vidéos de conférences n'ont pas de transcription, mais ce sont celles des organisateurs, hébergées chez eux (souvent sur Youtube) ;
- le script de mesure d'audience n'a pas de contrôle d'intégrité, parce qu'il change sans prévenir et qu'un contrôle le casserait. L'exception est [documentée](/sous-le-capot/).

## Et au final ?

Les contrôles automatiques rassurent, mais ils ne regardent que la technique. Ici, ce qui manquait, c'était surtout du texte.

Pour une liste de règles fermées comme celle-ci, un agent IA fait très bien le travail : il n'y a pas d'avis à donner, seulement des constats à vérifier. Les décisions, elles, restent à prendre soi-même.

Si vous avez un site perso, la [liste Opquast](https://checklists.opquast.com/fr/qualite-numerique/) est libre et se parcourt en une soirée. Je suis prêt à parier que vous y trouverez, vous aussi, un « TODO » qui traîne.

[^1]: Deux règles sur le parcours au clavier n'ont pas pu être vérifiées automatiquement.
[^prompt]: Pour les feignants, voici le prompt : « Lance une analyse du site https://sylvain.dev pour voir s'il est conforme aux bonnes pratiques Opquast https://checklists.opquast.com/fr/qualite-numerique/ ».
