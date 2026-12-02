---
title: "J'ai fait auditer mon site : 245 règles Opquast plus tard"
metaTitle: "Audit Opquast d'un site perso : 245 règles · Sylvain"
date: "2026-12-01"
draft: true
tags:
  - blog
  - eleventy
excerpt: "Je pensais mon site plutôt propre. Un audit des 245 règles Opquast m'a montré qu'il lui manquait surtout ce que je n'avais jamais pensé à écrire."
metaDesc: "Retour sur l'audit Opquast (245 règles) et l'audit de design de sylvain.dev : ce qui manquait, ce qui a été corrigé, et ce que j'ai choisi de laisser."
---

<!-- TODO Sylvain : version réécrite dans le ton de l'article Planning Équipes. Les faits et les chiffres viennent du rapport d'audit et des PR #447 et #465 ; les avis à la première personne restent à relire. -->

Fin octobre, j'ai terminé [la refonte du site](/changelog/). Tout était au vert : HTML valide, accessibilité, liens… Bref, j'étais plutôt content de moi.

Sauf que ces contrôles ne vérifient que ce qu'on leur demande de vérifier. Je me suis donc demandé ce que valait vraiment le site, vu par autre chose que mes propres scripts.

Je l'ai fait passer à travers deux grilles : les 245 règles d'[Opquast](https://www.opquast.com/), puis un audit de design.

## Opquast, c'est quoi ?

[Opquast](https://checklists.opquast.com/fr/qualite-numerique/) est une liste de 245 bonnes pratiques pour la qualité d'un site web : contenu, sécurité, formulaires, liens, performances, un peu de tout.

L'avantage : chaque règle se vérifie par oui ou par non, sans débat possible.

L'inconvénient ? 245 règles, c'est long à vérifier à la main. J'ai donc confié l'audit à un agent IA, [Claude Code](https://www.anthropic.com/claude-code), qui a croisé plusieurs sources : un script d'analyse sur les 101 pages du site, les contrôles déjà présents dans le dépôt, les en-têtes renvoyés par la production, et quelques vérifications dans un navigateur. Mon rôle a été de relire le rapport et de trancher.

## Le verdict

Sur les 245 règles, 113 ne s'appliquent pas : pas de boutique, pas de newsletter, pas de formulaire d'inscription. Sur les 130 qui restent[^1], 100 étaient respectées (soit 77 %), 21 ne l'étaient pas et 9 l'étaient en partie.

La bonne nouvelle : la technique tenait la route ! En-têtes de sécurité, HTTPS, page 404, compression, cache, accessibilité, rien à redire.

La moins bonne ? Presque tout ce qui manquait relevait de l'éditorial et du légal. Autrement dit, tout ce qu'aucun outil ne m'avait jamais signalé, parce que ça ne casse rien 🥲

## Ce qui manquait

Le plus gênant d'abord : il n'y avait **aucune page sur la confidentialité**. Le site mesure son audience (sans cookie), et rien ne le disait clairement. C'est réglé avec des [mentions légales](/mentions-legales/), liées dans le pied de page.

Même chose pour la **licence des textes** : le code du site est libre, mais rien ne disait si l'on pouvait reprendre un article. Les textes sont désormais sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr).

Ensuite, une série de petites choses que je n'avais jamais remarquées :

- le lien « plan du site » menait vers un fichier XML brut, il mène maintenant vers une [vraie page](/plan/) ;
- 81 pages contenaient des sigles jamais expliqués (CI, SSH, YAML…). La première occurrence de chaque sigle est maintenant expliquée au survol, et un [glossaire](/glossaire/) les rassemble ;
- les liens visités ressemblaient aux autres, ils sont maintenant en violet ;
- on ne pouvait pas partager une recherche, il suffit maintenant d'ajouter `?q=ansible` à la fin de l'adresse ;
- le curseur de l'en-tête clignotait sans fin, il s'arrête maintenant après quatre clignotements.

Et ma préférée : un titre « TODO » oublié dans un article de 2020. Six ans qu'il était là, sans que personne ne le remarque, moi le premier !

Le reste tient en une ligne : la durée des vidéos, le poids du CV en PDF, les dates écrites en toutes lettres plutôt que `2023-04-27`.

## Ce que j'ai laissé de côté

Tout corriger n'aurait pas eu de sens, et trois écarts restent, en connaissance de cause :

- les vidéos de conférences n'ont pas de transcription, mais ce sont celles des organisateurs, hébergées chez eux ;
- le site ne choisit pas la langue à votre place, il se contente de proposer la version anglaise si votre navigateur la préfère ;
- le script de mesure d'audience n'a pas de contrôle d'intégrité, parce qu'il change sans prévenir et qu'un contrôle le casserait. L'exception est [documentée](/sous-le-capot/).

## Et le design ?

Une semaine plus tard, j'ai refait l'exercice sur l'apparence, avec une grille de règles de design. Cette fois, j'avais posé une limite dès le départ : on ne touche ni à la mise en page, ni à l'allure de terminal, qui est quand même l'idée même du site.

L'audit a tout de même trouvé un vrai bug (un titre coupé en deux dans les liens « article précédent »), un en-tête trop haut sur téléphone et quelques couleurs écrites en dur. Par contre, plusieurs de ses reproches visaient justement ce que j'aime dans ce site, comme la police à chasse fixe partout. Ceux-là, je les ai poliment ignorés 😊

## Et au final ?

Les contrôles automatiques rassurent, mais ils ne regardent que la technique. Ici, ce qui manquait, c'était surtout du texte.

Pour une liste de règles fermées comme celle-ci, un agent IA fait très bien le travail : il n'y a pas d'avis à donner, seulement des constats à vérifier. Les décisions, elles, restent à prendre soi-même.

Enfin, un audit sert autant à décider ce qu'on ne corrigera pas qu'à corriger. Encore faut-il l'écrire quelque part, sinon on se repose la même question six mois plus tard !

Si vous avez un site perso, la [liste Opquast](https://checklists.opquast.com/fr/qualite-numerique/) est libre et se parcourt en une soirée. Je suis prêt à parier que vous y trouverez, vous aussi, un « TODO » qui traîne.

[^1]: Deux règles sur le parcours au clavier n'ont pas pu être vérifiées automatiquement.
