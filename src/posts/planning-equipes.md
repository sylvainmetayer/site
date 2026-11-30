---
title: "Planning Équipes : le planning des bénévoles, sans tableur"
metaTitle: "Planning bénévoles sans tableur : Planning Équipes · Sylvain"
date: "2026-11-24"
draft: true
tags:
  - projet
  - open-source
excerpt: "Refaire le planning d'un festival demandait des dizaines d'heures de tableur. J'en ai fait un outil libre, Planning Équipes, qui place animateurs et bénévoles sur les stands. Une démo en ligne permet de l'essayer."
metaDesc: "Planning Équipes est un logiciel libre qui place animateurs et bénévoles sur les stands d'un événement, Code du travail compris. Une démo en ligne permet de l'essayer."
---

[Le site](https://planning.sylvain.dev/) [Essayer la démo](https://planning.sylvain.dev/demo/) [Sources (GitHub)](https://github.com/sylvainmetayer/planning-equipes)

## Le besoin

Sur un événement associatif, j'ai vu le fichier Excel qui servait à faire le planning des équipes. Un fichier « de l'enfer », et je le dis avec admiration : des années de réglages, des formules partout, et quelqu'un qui le connaît par cœur. Chapeau à la personne qui le maintient, ce n'est pas un travail qu'on fait à la légère.

Le souci, c'est qu'il fallait plusieurs dizaines d'heures pour le remettre à jour à chaque édition, et qu'un désistement de dernière minute pouvait tout casser. 😩

Je me suis dit qu'un programme pouvait faire ce travail à notre place. C'est comme ça qu'est né [Planning Équipes](/projets/#planning-equipes), qui a déjà servi pour un festival.

## Ce que fait l'outil

On décrit son événement : les stands, leurs horaires, les animateurs avec leurs compétences et leurs disponibilités. Planning Équipes place ensuite chaque personne sur ses créneaux, dans cet ordre :

1. **d'abord la loi** : le Code du travail, les incompatibilités et les affectations imposées ne sont jamais franchis ;
2. **puis chaque place** : chaque poste est tenu, et s'il en manque un, l'outil dit lequel ;
3. **enfin le confort** : l'équité de charge, les souhaits de chacun, les journées continues.

![Planning d'une journée dans l'application : une ligne par stand, une colonne par créneau, et dans chaque case les prénoms des animateurs affectés](/images/planning-equipes/planning.webp "Une journée de la Fête du jeu de Pierrefeuille, un festival fictif qui sert aux démonstrations.")

L'outil s'adresse aux [festivals](https://planning.sylvain.dev/planning-festival/), aux [salons](https://planning.sylvain.dev/planning-salon-foire/) et aux [événements sportifs](https://planning.sylvain.dev/planning-evenement-sportif/), dès qu'une équipe de plusieurs dizaines de personnes est à répartir sur plusieurs jours.

## Essayer la démo

Le plus simple pour se faire une idée, c'est d'essayer. Une [démo en ligne](https://planning.sylvain.dev/demo/) est ouverte à tous, sans inscription et sans rien installer. Sa page donne les comptes à utiliser, un par rôle.

Trois choses à y tenter :

- lancer un calcul depuis **Planning**, onglet **Calculer**, et regarder le planning se remplir ;
- ouvrir l'espace d'un animateur, comme si vous étiez dans l'équipe ;
- ouvrir **Aujourd'hui**, déclarer une absence, et voir qui peut prendre la place.

Quelques précautions avant de vous lancer :

- toutes les données sont fictives, et la démo est remise à zéro toutes les 30 minutes ;
- l'instance est partagée : les autres visiteurs voient ce que vous saisissez, n'y mettez donc rien de réel ;
- aucun e-mail ne part, et un seul calcul tourne à la fois, pendant 40 secondes au plus.

Si vous préférez l'essayer chez vous, le [README](https://github.com/sylvainmetayer/planning-equipes#readme) donne les commandes Docker qui démarrent l'application.

## Le Code du travail, mineurs compris

Une équipe d'animation compte souvent des mineurs, et les règles ne sont pas les mêmes à 15, 16 ou 18 ans : durée de la journée, pauses, travail de nuit, repos.

L'outil applique à chacun le droit de son âge réel, **à la date de chaque créneau**. Quelqu'un qui fête ses 16 ans pendant l'événement change de régime ce jour-là. Et quand un poste est refusé, l'écran cite l'article du Code du travail qui l'explique. Le détail est sur la page [Code du travail](https://planning.sylvain.dev/code-du-travail/) du site.

![Écran Règles du planning : la liste des obligations légales avec, pour chacune, les articles du Code du travail, ses réglages et son état, puis la politique de l'organisation avec un niveau à choisir par règle](/images/planning-equipes/regles.webp "Chaque règle légale avec ses articles, puis les règles propres à l'organisation.")

Pour des bénévoles, qui n'ont pas de contrat de travail, les mêmes règles s'appliquent par défaut. Une organisation peut en désactiver une, et l'outil lui fait alors confirmer ce choix.

Une précision importante : le logiciel aide à décider, mais l'organisation qui publie le planning reste l'employeur.

## Le jour J

Samedi, 15 h, quelqu'un manque à l'appel. C'est précisément le cas qui faisait casser le tableur. Ici, on déclare l'absence, l'écran **Aujourd'hui** montre la place vide et propose les personnes qui peuvent la tenir sans enfreindre une règle. Il reste à prévenir les intéressés.

Pour une salle de contrôle, un affichage pensé pour une télé montre qui tient quel stand en ce moment, et se met à jour tout seul.

![Affichage pour une télé de salle de contrôle : l'heure en grand et une carte par stand, avec le créneau en cours et les prénoms des animateurs présents](/images/planning-equipes/mural.webp "L'affichage TV, pour savoir d'un coup d'œil qui est où.")

## Côté animateurs

Chaque animateur reçoit un lien et un code par e-mail, qui ouvrent son espace dans un navigateur. Rien à installer. Il y retrouve :

- son planning, avec un bouton « J'ai lu, je serai là » pour confirmer sa présence ;
- ses coéquipiers, créneau par créneau ;
- les échanges : il en propose un, l'organisation tranche.

Le planning s'exporte aussi en PDF avec un QR code, ou s'ajoute au calendrier du téléphone par un abonnement. Les annonces peuvent partir vers Slack, Discord, Matrix ou Telegram, avec des chiffres et jamais de noms.

![Planning par personne sur une semaine : une ligne par animateur, une colonne par jour, avec le stand et l'horaire de chaque vacation](/images/planning-equipes/personne.webp "La semaine de chacun, vue par l'organisation.")

## Libre, à héberger chez soi ou non

Le code est libre, sous licence AGPL-3.0, et les sources sont sur [GitHub](https://github.com/sylvainmetayer/planning-equipes). Vous pouvez héberger l'outil vous-même, la page [Héberger](https://planning.sylvain.dev/heberger/) explique comment. Si vous préférez ne rien administrer, je peux m'en occuper : le tarif dépend de la taille de l'événement, [parlons-en](https://planning.sylvain.dev/contact/).

Sous le capot, c'est du Java (Quarkus et Timefold), du PostgreSQL et de l'Angular.

<!-- TODO: décommenter à la publication de B : Je raconte les choix techniques dans [un second article, pour les développeurs](/article/planning-equipes-technique/). -->

## Écrit avec des outils d'IA

Comme [kdvc](/article/kdrive-version-cleaner/), ce projet est développé avec l'aide d'outils d'IA. Chaque changement est relu, et les choix d'architecture, le modèle de domaine et l'interprétation du cadre légal restent les miens.

<!-- TODO: conclusion personnelle : ce que je retiens, suite prévue (facultatif). -->

Si vous organisez un événement et que la démo vous parle, ou si vous y trouvez un bug, n'hésitez pas à [m'écrire](https://planning.sylvain.dev/contact/) ou à ouvrir un ticket sur [GitHub](https://github.com/sylvainmetayer/planning-equipes/issues) !
