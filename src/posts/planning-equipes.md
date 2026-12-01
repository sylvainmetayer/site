---
title: "Planning Équipes : le planning des bénévoles, sans tableur"
metaTitle: "Planning bénévoles sans tableur : Planning Équipes · Sylvain"
date: "2026-11-24"
draft: true
tags:
  - projet
  - open-source
excerpt: "Un ami passait des dizaines d'heures sur un tableur pour faire le planning d'un festival. J'en ai fait un outil libre, Planning Équipes, et une démo en ligne permet de l'essayer."
metaDesc: "Planning Équipes est un logiciel libre qui place animateurs et bénévoles sur les stands d'un événement, Code du travail compris. Une démo en ligne permet de l'essayer."
---

[Le site](https://planning.sylvain.dev/) [Essayer la démo](https://planning.sylvain.dev/demo/) [Sources (GitHub)](https://github.com/sylvainmetayer/planning-equipes)

## Le besoin

Un ami s'occupe chaque année du planning des équipes d'un festival : plus d'une centaine d'animateurs, dont des mineurs, à répartir sur des dizaines de stands pendant deux semaines. Pour ça, il a un fichier Excel « de l'enfer », et je le dis avec admiration, parce qu'il y a là-dedans des années de réglages et des formules dans tous les coins. Chapeau à lui, ce n'est pas un travail qu'on fait à la légère.

Le souci, c'est qu'il lui fallait plusieurs dizaines d'heures pour le remettre à jour à chaque édition, et qu'un désistement de dernière minute pouvait tout casser (et des désistements de dernière minute, sur un festival, il y en a toujours 😩).

Je me suis dit que je pouvais lui faire gagner quelques week-ends, et c'est comme ça qu'est né [Planning Équipes](/projets/#planning-equipes). L'outil a été mis au point sur les données d'une édition passée, et il servira pour de vrai lors de la prochaine.

## Ce que fait l'outil

On commence par décrire son événement, c'est-à-dire les stands, leurs horaires, et les animateurs avec leurs compétences et leurs disponibilités. Ensuite on clique sur « Calculer », et l'outil place chaque personne sur ses créneaux, en respectant cet ordre de priorité :

1. **d'abord la loi** : le Code du travail n'est jamais franchi, pas plus que les incompatibilités ou les affectations imposées ;
2. **puis chaque place** : chaque poste est tenu, et s'il en manque un, l'outil dit lequel ;
3. **enfin le confort** : l'équité entre animateurs, les souhaits de chacun, les journées sans trou.

![Planning d'une journée dans l'application : une ligne par stand, une colonne par créneau, et dans chaque case les prénoms des animateurs affectés](/images/planning-equipes/planning.webp "Une journée de la Fête du jeu de Pierrefeuille, un festival inventé pour les démonstrations (aucun vrai prénom n'a été maltraité).")

Même s'il est né pour un festival, il peut tout à fait servir pour un [salon](https://planning.sylvain.dev/planning-salon-foire/) ou à un [événement sportif](https://planning.sylvain.dev/planning-evenement-sportif/), dès qu'il y a quelques dizaines de personnes à répartir sur plusieurs jours.

## Le Code du travail, mineurs compris

Une équipe d'animation compte souvent des mineurs, et les règles ne sont pas les mêmes à 15, 16 ou 18 ans : durée de la journée, pauses, travail de nuit, repos. Le tableur les gérait à coups de formules et de cases qui virent au rouge. Ça marchait, du moins tant que personne ne touchait à la mauvaise colonne.

L'outil applique à chacun le droit de son âge réel, **à la date de chaque créneau**. Quelqu'un qui fête ses 16 ans pendant l'événement change de régime ce jour-là (et oui, ça arrive). Et quand un poste est refusé, l'écran cite l'article du Code du travail concerné, ce qui évite les « mais pourquoi il ne veut pas ? ». Le détail est sur la page [Code du travail](https://planning.sylvain.dev/code-du-travail/) du site.

![Écran Règles du planning : la liste des obligations légales avec, pour chacune, les articles du Code du travail, ses réglages et son état, puis la politique de l'organisation avec un niveau à choisir par règle](/images/planning-equipes/regles.webp "Chaque règle légale avec ses articles, puis les règles propres à l'organisation.")

Attention cependant, le logiciel ne fait qu'aider à décider, et l'organisation qui publie le planning reste l'employeur.

## Et le jour J ?

Imaginons un samedi, à 15 h, où quelqu'un manque à l'appel. C'est typiquement le genre de moment où le tableur rendait l'âme. Dans l'outil, on déclare l'absence, et l'écran propose les personnes qui peuvent prendre la place sans enfreindre une règle.

De leur côté, les animateurs reçoivent un lien par e-mail et retrouvent leur planning sur leur téléphone, sans rien avoir à installer. Ils peuvent y confirmer leur présence, voir avec qui ils sont, ou proposer un échange que l'organisation valide ou non. Et pour ceux qui préfèrent le papier, il y a aussi un PDF.

![Affichage pour une télé de salle de contrôle : l'heure en grand et une carte par stand, avec le créneau en cours et les prénoms des animateurs présents](/images/planning-equipes/mural.webp "L'affichage TV, pour savoir d'un coup d'œil qui est où.")

Je ne vais pas recopier ici toute la liste des fonctionnalités, [le site](https://planning.sylvain.dev/) le fait mieux que moi.

## Essayer la démo

Le plus simple pour se faire une idée reste encore d'essayer. J'ai donc mis en ligne une [démo](https://planning.sylvain.dev/demo/), ouverte à tous et sans inscription. La page indique les comptes à utiliser, un par rôle.

Si vous ne savez pas par où commencer, voici quelques pistes :

- lancer un calcul depuis **Planning**, onglet **Calculer**, et suivre sa progression jusqu'au résultat ;
- ouvrir l'espace d'un animateur, comme si vous étiez dans l'équipe (le code d'accès s'affiche à l'écran) ;
- cliquer sur un prénom dans le planning, puis sur **Remplacer**, et regarder qui d'autre pourrait tenir cette place.

Quelques points à savoir avant de vous lancer :

- toutes les données sont fictives, et la démo est remise à zéro toutes les 30 minutes (cassez ce que vous voulez, donc). Elle s'interrompt alors une vingtaine de secondes, à l'heure pile et à la demie ;
- l'instance est partagée, les autres visiteurs voient donc ce que vous saisissez. N'y mettez rien de réel ;
- aucun e-mail ne part, et un seul calcul tourne à la fois, pendant 40 secondes au plus.

## Libre, à héberger chez soi

Le code est libre, sous licence AGPL-3.0[^1], et les sources sont sur [GitHub](https://github.com/sylvainmetayer/planning-equipes). Vous pouvez donc l'héberger vous-même, la page [Héberger](https://planning.sylvain.dev/heberger/) explique comment faire. Si vous préférez ne rien administrer, [le site](https://planning.sylvain.dev/contact/) explique comment on peut en parler.

Sous le capot, c'est du Java (Quarkus), un solveur[^2] (Timefold), du PostgreSQL et de l'Angular.

<!-- TODO: décommenter à la publication de B : Je raconte les choix techniques dans [un second article, pour les développeurs](/article/planning-equipes-technique/). -->

## Écrit avec des agents de code

Comme [kdvc](/article/kdrive-version-cleaner/), ce projet est écrit avec des agents de code, mais à une tout autre échelle. kdvc m'avait pris deux soirées, alors qu'ici j'ai commencé en juillet 2026 et que le projet compte déjà plus de trente-cinq versions.

Sans agents, ce projet n'existerait tout simplement pas. Seul et sur mon temps libre, je n'aurais jamais écrit en quelques mois un solveur, une interface, un espace pour les animateurs, une documentation et une démo. D'autant que beaucoup de choses étaient nouvelles pour moi, comme le droit du travail, un solveur avec autant de règles, ou tout ce qu'il faut autour du code quand on mène un produit seul. Je n'aurais sûrement pas non plus pris le temps de soigner ce qu'on laisse d'habitude de côté sur un projet perso (les tests, l'accessibilité, la traduction anglaise).

En revanche, tout ça a un prix. Mon rôle a surtout été de fixer les règles, de relire et de trancher, et relire prend du temps, bien plus que ce que met l'agent à écrire le code.

Je maîtrise aussi moins le code que si je l'avais écrit moi-même. C'est en partie pour ça que chaque décision d'architecture est écrite dans le dépôt, histoire de pouvoir m'y retrouver. 🥲

Enfin, des erreurs sont passées. Par exemple, cocher une option pour une édition l'effaçait en silence dans toutes les autres, et ça a duré deux versions. À chaque fois, j'ai fait ajouter un test ou un contrôle automatique pour que l'erreur ne revienne pas.

## Et maintenant ?

Si vous organisez un événement, essayez [la démo](https://planning.sylvain.dev/demo/) et [dites-moi](https://planning.sylvain.dev/contact/) ce qui vous manque, ce sont les retours de terrain qui font avancer l'outil. Et si vous trouvez un bug, les [tickets GitHub](https://github.com/sylvainmetayer/planning-equipes/issues) sont ouverts !

[^1]: Une licence libre qui impose de partager ses modifications, y compris quand le logiciel est proposé comme un service en ligne.
[^2]: Un programme à qui l'on décrit un problème et ses règles, et qui cherche tout seul une bonne solution.
