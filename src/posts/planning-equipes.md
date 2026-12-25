---
title: "Planning Équipes : le planning d'un évènement, sans tableur"
date: 2026-12-02
updated: ""
excerpt: >-
  Faire le planning d'un évènement sur un tableur, ça prend des dizaines
  d'heures. J'en ai fait un outil libre, Planning Équipes, et une démo en ligne
  permet de l'essayer.
tags:
  - projet
  - open-source
redirect_from: []
short: planning
draft: true
star: true
noToc: false
aiAssisted: true
coauthors: []
metaTitle: "Planning d'évènement sans tableur : Planning Équipes · Sylvain"
metaDesc: >-
  Planning Équipes est un logiciel libre qui place des animateurs sur les stands
  d'un évènement, Code du travail compris. Une démo en ligne permet de
  l'essayer.
---
[Le site](https://planning.sylvain.dev/) [Essayer la démo](https://planning.sylvain.dev/demo/) [Sources (GitHub)](https://github.com/sylvainmetayer/planning-equipes)

## Le besoin

Une personne que je connais s'est occupée du planning d'un évènement. Au début, c'était relativement simple : quelques dizaines de personnes et de stands, ça pouvait encore se gérer « à la main ».

Année après année, l'évènement est devenu de plus en plus gros, avec un besoin de plus d'animateurs et de plus en plus de stands présents. Gérer ça à la main devenait impossible, et un Excel a été mis en place pour automatiser la création du planning.

L'avantage : ça fonctionne, et il y a même des macros pour générer un planning par personne, ainsi qu'un planning global pour l'organisation !

L'inconvénient ? Un fichier Excel de l'enfer, avec des milliers de cellules, et un temps pour configurer tout ça qui se comptait en dizaines d'heures, une fois le fichier maîtrisé (il fallait un tuto pour que le reste de l'équipe puisse utiliser le fichier sans tout casser).

Le deuxième inconvénient ? Un changement de dernière minute (ce qui arrive **toujours**), et c'étaient des heures pour refaire un planning.

Je ne lui jette pas la pierre, loin de là : ce fichier répond au besoin, et je suis admiratif du travail réalisé pour paramétrer tout ça. Il mériterait presque de s'inscrire au [championnat du monde d'Excel](https://excel-esports.com/) !

> **À compléter par Sylvain :** (1) la personne est-elle d'accord pour être décrite, et le « Excel de l'enfer » ne risque-t-il pas de la vexer ? (2) L'outil a-t-il été mis au point sur de vraies données d'une édition passée ? Si oui, ont-elles été anonymisées (prénoms, mineurs compris) ? Dis-le ici, ou dis qu'elles étaient fictives. Par prudence, l'article ne dit plus rien du nom de l'évènement, de sa durée ni de ses chiffres.

Cependant, il devait y avoir une meilleure façon de faire pour ne pas passer des heures à configurer un planning. C'est comme ça qu'est né [Planning Équipes](/projets/#planning-equipes). Il doit servir de test lors d'une prochaine édition, et si le test est concluant, espérons que le fichier Excel pourra prendre sa retraite bien méritée !

## Ce que fait l'outil

On commence par décrire son évènement, c'est-à-dire les stands, leurs horaires, et les animateurs avec leurs compétences et leurs disponibilités. Ensuite on clique sur « Calculer », et l'outil place chaque personne sur ses créneaux, en respectant cet ordre de priorité :

1. **d'abord la loi** : l'outil ne sacrifie jamais le Code du travail pour remplir une place, pas plus que les incompatibilités ou les affectations imposées ;
2. **puis chaque place** : chaque poste est tenu, et s'il en manque un, l'outil dit lequel ;
3. **enfin le confort** : l'équité entre animateurs, les souhaits de chacun, des enchaînements pas trop épuisants.

![Planning d'une journée dans l'application : une ligne par stand, une colonne par créneau, et dans chaque case les prénoms des animateurs affectés](/images/planning-equipes/planning.webp "Une journée de la Fête du jeu de Pierrefeuille, un festival inventé pour les démonstrations (aucun vrai prénom n'a été maltraité).")

Même s'il est né pour un évènement d'animation, il peut tout à fait servir pour un [salon](https://planning.sylvain.dev/planning-salon-foire/) ou à un [évènement sportif](https://planning.sylvain.dev/planning-evenement-sportif/), dès qu'il y a quelques dizaines de personnes à répartir sur plusieurs jours.

## Le Code du travail, mineurs compris

Une équipe d'animation compte souvent des mineurs, et les règles ne sont pas les mêmes selon l'âge : durée de la journée, pauses, travail de nuit, repos. Le tableur les gérait à coups de formules et de cases qui virent au rouge. Ça marchait, tant que personne ne touchait à la mauvaise colonne.

Quand un poste est refusé, l'écran cite l'article du Code du travail concerné, ce qui évite les « mais pourquoi il ne veut pas ? ». Le détail est sur la page [Code du travail](https://planning.sylvain.dev/code-du-travail/) du site.

![Écran Règles du planning : la liste des obligations légales avec, pour chacune, les articles du Code du travail, ses réglages et son état, puis la politique de l'organisation avec un niveau à choisir par règle](/images/planning-equipes/regles.webp "Chaque règle légale avec ses articles, puis les règles propres à l'organisation.")

Attention cependant, le logiciel ne fait qu'aider à décider, et je ne suis pas juriste : pour des animateurs salariés, l'organisateur qui publie le planning reste l'employeur, donc responsable du respect du droit du travail. Selon le statut des animateurs, d'autres règles peuvent s'appliquer.

> **À compléter par Sylvain :** un exemple concret d'un poste refusé, avec la règle et l'article que l'écran affiche (à prendre sur la démo, pour ne rien inventer) : ce serait la meilleure démonstration de l'écran « Règles ».

## Et le jour J ?

Imaginons un samedi, à 15 h, où quelqu'un manque à l'appel. C'est typiquement le genre de moment où le tableur rendait l'âme. Dans l'outil, on déclare l'absence, et l'écran propose les personnes qui peuvent prendre la place sans enfreindre une règle.

De leur côté, les animateurs reçoivent un lien par e-mail et retrouvent leur planning sur leur téléphone, sans rien avoir à installer. Ils peuvent y confirmer leur présence, voir avec qui ils sont, ou proposer un échange que l'organisation valide ou non. Et pour ceux qui préfèrent le papier, il y a aussi un PDF.

![Affichage pour une télé de salle de contrôle : l'heure en grand et une carte par stand, avec le créneau en cours et les prénoms des animateurs présents](/images/planning-equipes/mural.webp "L'affichage TV, pour savoir d'un coup d'œil qui est où.")

Je ne vais pas recopier ici toute la liste des fonctionnalités, [le site](https://planning.sylvain.dev/) est fait pour ça.

## Essayer la démo

Le plus simple pour se faire une idée reste encore d'essayer. J'ai donc mis en ligne une [démo](https://planning.sylvain.dev/demo/), ouverte à tous et sans inscription. La page indique les comptes à utiliser, un par rôle.

Si vous ne savez pas par où commencer, voici quelques pistes :

- lancer un calcul depuis **Planning**, onglet **Calculer**, et suivre sa progression jusqu'au résultat ;
- ouvrir l'espace d'un animateur, comme si vous étiez dans l'équipe (le code d'accès s'affiche à l'écran) ;
- cliquer sur un prénom dans le planning, puis sur **Remplacer**, et regarder qui d'autre pourrait tenir cette place.

Quelques points à savoir avant de vous lancer :

- toutes les données sont fictives, et la démo est remise à zéro toutes les 30 minutes (cassez ce que vous voulez, donc) ;
- l'instance est partagée, les autres visiteurs voient donc ce que vous saisissez. N'y mettez rien de réel ;
- aucun e-mail ne part.

## Libre, à héberger chez soi

Le code est libre, sous licence AGPL-3.0[^1], et les sources sont sur [GitHub](https://github.com/sylvainmetayer/planning-equipes). Vous pouvez donc l'héberger vous-même, la page [Héberger](https://planning.sylvain.dev/heberger/) explique comment faire. Si vous préférez ne rien administrer, [le site](https://planning.sylvain.dev/contact/) explique comment on peut en parler.

Sous le capot, c'est du Java avec Quarkus (un framework pour applications web), un solveur[^2] (Timefold, une bibliothèque Java), du PostgreSQL et de l'Angular.

{# TODO: décommenter à la publication de B : Je raconte les choix techniques dans [un second article, pour les développeurs](/article/planning-equipes-technique/). #}

## Écrit avec des agents IA

Comme [kdvc](/article/kdrive-version-cleaner/), ce projet est écrit avec des agents IA, mais à une tout autre échelle. kdvc m'avait pris deux soirées, alors qu'ici j'ai commencé en juillet 2026.

Sans agents, ce projet n'existerait tout simplement pas. Seul et sur mon temps libre, je n'aurais jamais écrit en quelques mois un solveur, une interface, un espace pour les animateurs, une documentation et une démo. D'autant que beaucoup de choses étaient nouvelles pour moi, comme le droit du travail, un solveur avec autant de règles, ou tout ce qu'il faut autour du code quand on mène un produit seul. Je n'aurais sûrement pas non plus pris le temps de soigner ce qu'on laisse d'habitude de côté sur un projet perso (les tests, l'accessibilité).

En revanche, tout ça a un prix. Mon rôle a surtout été de fixer les règles, de relire et de trancher. Relire prend du temps, et je suis bien plus lent à relire que l'agent à écrire le code. Je maîtrise aussi moins le code que si je l'avais écrit moi-même 🥲

Enfin, des erreurs sont passées. La première version du planning avec cet outil indiquait que l'on pouvait tenir l'évènement avec moitié moins de personnes que prévu, faute de contraintes assez cadrées dans l'outil. Ce n'est pas l'IA qui l'a vu : c'est le cadrage avec la personne qui connaît le métier, et des scénarios adaptés, qui ont levé le doute.

> **À compléter par Sylvain :** la réaction de la personne face à ce premier résultat. Si tu en as gardé une réplique réelle, cite-la ; sinon, raconte-la en une phrase sans guillemets, sans reconstituer de dialogue.

Aujourd'hui, l'outil est utilisable pour essayer, mais la vraie épreuve sera la prochaine édition 😊

## Et maintenant ?

Si vous organisez un évènement, essayez [la démo](https://planning.sylvain.dev/demo/) et [dites-moi](https://planning.sylvain.dev/contact/) ce qui vous manque, ce sont les retours de terrain qui font avancer l'outil. Et si vous trouvez un bug, les [tickets GitHub](https://github.com/sylvainmetayer/planning-equipes/issues) sont ouverts !

[^1]: Une licence libre qui impose de partager ses modifications, y compris quand le logiciel est proposé comme un service en ligne.
[^2]: Un programme à qui l'on décrit un problème et ses règles, et qui cherche tout seul une bonne solution.
