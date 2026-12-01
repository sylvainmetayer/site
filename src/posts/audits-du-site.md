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

<!-- TODO Sylvain : brouillon pré-rédigé à partir du rapport d'audit et des PR #447 et #465. Les faits et les chiffres en viennent ; les avis à la première personne sont à relire et à reprendre à ta façon. -->

Fin octobre, après [la refonte du site](/changelog/), je me suis demandé ce qu'il valait vraiment. Les contrôles automatiques étaient tous au vert (HTML valide, accessibilité, liens), mais ces contrôles ne vérifient que ce qu'on leur demande de vérifier.

J'ai donc fait passer le site à travers deux grilles : les 245 règles d'[Opquast](https://www.opquast.com/), puis un audit de design.

## Opquast, c'est quoi ?

[Opquast](https://checklists.opquast.com/fr/qualite-numerique/) est une liste de 245 bonnes pratiques pour la qualité d'un site web. Elle couvre aussi bien le contenu que la sécurité, les formulaires, les liens ou les performances. Chaque règle est vérifiable : on peut y répondre par oui ou par non, sans débat.

Je n'ai pas fait l'audit à la main. Je l'ai confié à un agent de code, [Claude Code](https://www.anthropic.com/claude-code), qui a croisé plusieurs sources : un script d'analyse sur les 101 pages générées, les contrôles déjà présents dans le dépôt, les en-têtes renvoyés par la production, et quelques vérifications dans un navigateur. Mon rôle a été de relire le rapport et de trancher.

## Le résultat

Sur 245 règles, 113 ne s'appliquent pas : je n'ai ni boutique, ni newsletter, ni formulaire d'inscription. Sur les 130 qui restent[^1] :

- 100 étaient respectées, soit 77 % ;
- 21 ne l'étaient pas ;
- 9 l'étaient en partie.

La bonne nouvelle, c'est que la technique tenait la route : en-têtes de sécurité, HTTPS, page 404, compression, cache, accessibilité.

La moins bonne, c'est que presque tout ce qui manquait relevait de l'éditorial et du légal. Autrement dit, ce qu'aucun outil ne m'avait jamais signalé, parce que ça ne casse rien. 🥲

## Ce qui manquait

Quelques exemples, du plus gênant au plus anecdotique :

- **Aucune page sur la confidentialité.** Le site mesure son audience (sans cookie), et rien ne le disait clairement. Il a maintenant des [mentions légales](/mentions-legales/), liées dans le pied de page.
- **Aucune licence sur les textes.** Le code du site est libre, mais rien ne disait si l'on pouvait reprendre un article. Les textes sont désormais sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr).
- **Un plan du site illisible.** Le lien du pied de page menait vers un fichier XML brut. Il y a maintenant une [vraie page](/plan/).
- **Des sigles jamais expliqués.** 81 pages en contenaient (CI, SSH, YAML…). La première occurrence de chaque sigle est maintenant expliquée au survol, et un [glossaire](/glossaire/) les rassemble.
- **Des liens visités identiques aux autres.** Ils sont maintenant en violet.
- **Une recherche qu'on ne pouvait pas partager.** L'adresse ne changeait pas ; on peut maintenant écrire `?q=ansible` à la fin d'une adresse.
- **Un curseur qui clignotait sans fin** dans l'en-tête. Il s'arrête après quatre clignotements.
- **Un titre « TODO » oublié** dans un article de 2020. Six ans qu'il était là.

Le reste tient en une ligne chacun : la durée des vidéos, le poids du CV en PDF, les dates écrites en toutes lettres plutôt que `2023-04-27`.

## Ce que j'ai choisi de laisser

Tout corriger n'aurait pas eu de sens, et trois écarts restent, en connaissance de cause :

- **Les vidéos de conférences n'ont pas de transcription.** Ce sont celles des organisateurs, hébergées chez eux.
- **Le site ne choisit pas la langue à votre place.** Il se contente de proposer la version anglaise quand votre navigateur la préfère.
- **Le script de mesure d'audience n'a pas de contrôle d'intégrité.** Il change sans prévenir, un contrôle le casserait. L'exception est [documentée](/sous-le-capot/).

## Et le design ?

Une semaine plus tard, même exercice sur l'apparence, avec une grille de règles de design. Ici, j'avais posé une limite dès le départ : on ne touche ni à la mise en page ni à l'allure de terminal, qui est l'idée même du site.

L'audit a tout de même trouvé un vrai bug (un titre coupé en deux dans les liens « article précédent »), un en-tête trop haut sur téléphone, et quelques couleurs écrites en dur. À l'inverse, plusieurs de ses reproches visaient justement ce que j'aime dans ce site, comme la police à chasse fixe partout. Ceux-là, je les ai écartés.

## Ce que j'en retiens

- Les contrôles automatiques rassurent, mais ils ne regardent que la technique. Ce qui manquait ici, c'était du texte.
- Une liste de règles fermées se prête bien à un agent : il n'y a pas d'avis à donner, seulement des constats à vérifier. Les décisions, elles, restent à prendre soi-même.
- Un audit sert autant à décider ce qu'on ne corrigera pas qu'à corriger. Encore faut-il l'écrire quelque part, sinon on se repose la question six mois plus tard.

Si vous avez un site perso, la [liste Opquast](https://checklists.opquast.com/fr/qualite-numerique/) est libre et se parcourt en une soirée. Vous y trouverez sûrement, vous aussi, un « TODO » qui traîne.

[^1]: Deux règles sur le parcours au clavier n'ont pas pu être vérifiées automatiquement.
