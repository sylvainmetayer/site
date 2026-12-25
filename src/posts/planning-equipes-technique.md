---
title: "Planning Équipes sous le capot : ce que j'ai décidé, ce que j'ai délégué"
metaTitle: "Planning Équipes : Quarkus, Timefold et agents de code · Sylvain"
date: "2026-12-09"
draft: true
aiAssisted: true
tags:
  - projet
  - java
  - quarkus
  - timefold
  - angular
  - ia
excerpt: "Un bug d'isolation entre deux éditions, passé deux versions sans être vu, a tout changé dans ma façon de travailler avec des agents de code. Retour sur Planning Équipes, ses garde-fous, et ce que je ne maîtrise pas."
metaDesc: "Retour d'expérience sur Planning Équipes (Quarkus, Timefold, Angular), écrit avec des agents de code : mes décisions, les garde-fous, et ce que je ne maîtrise pas encore."
---

[Sources (GitHub)](https://github.com/sylvainmetayer/planning-equipes) [Documentation](https://planning.sylvain.dev/docs/) [Essayer la démo](https://planning.sylvain.dev/demo/)

Cocher une option sur une catégorie de jeu dans une édition l'effaçait en silence dans toutes les autres. Le bug est passé avant même la première version publique, et il a tenu deux versions avant que quelqu'un le voie. Une requête `UPDATE` avait contourné l'outil qui pose le prédicat d'édition, et le prédicat était parti avec.

Ce bug résume assez bien le projet : [Planning Équipes](/article/planning-equipes/), l'outil qui place les animateurs sur les stands d'un événement, est presque entièrement écrit par des agents de code. Cet article est la suite technique de sa présentation, et s'adresse aux développeurs. J'y raconte ce que j'ai décidé, ce que j'ai délégué, ce qui a dérapé, et ce que je ne maîtrise pas (encore).

## Pourquoi un solveur

Dans un tableur, une règle est une formule rangée quelque part, et le planning est un état qu'on corrige à la main. Avec un solveur, on décrit le problème et ses règles, puis on le laisse chercher une solution.

Ce choix-là vient de moi. J'avais déjà travaillé avec [OptaPlanner](https://www.optaplanner.org/) au boulot, sur un projet de gestion d'espace, et son successeur, [Timefold](https://timefold.ai/), m'a semblé une bonne idée. Java et Quarkus ont suivi : Timefold tourne sur la JVM, et j'ai choisi Quarkus parce que je le connais. J'avais déjà fait du Quarkus et de l'Angular, sans être un expert de l'un ni de l'autre, mais ça me permet de relire le code bien plus facilement que si c'était du Rust ou du Go.

Le modèle est un classique du _shift rostering_ : des animateurs, des stands, des créneaux, et des places à pourvoir ([`PosteAffectation`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/main/java/dev/sylvain/planning/domain/PosteAffectation.java), une instance par place) dont il faut trouver le titulaire. Les règles sont rangées sur trois niveaux :

- **dur** : bloquant. Le cadre légal en fait partie ;
- **medium** : fortement pénalisé, et signalé à l'organisateur ;
- **soft** : une préférence, qui départage deux plannings valides.

L'écran « Règles du planning » les affiche toutes, et [la documentation](https://planning.sylvain.dev/docs/comprendre/pourquoi-ces-regles/) explique pourquoi elles existent. Le tout tient dans [un seul service](https://planning.sylvain.dev/docs/comprendre/vue-d-ensemble/) : un Quarkus (Java 25) qui embarque le solveur dans la même JVM, sert l'interface Angular déjà compilée et parle à PostgreSQL. Pas de micro-service, avec pour contrepartie qu'un seul calcul tourne à la fois.

## Qui fait quoi

**Arbitrer.** Entre deux options, c'est moi qui tranche, et la décision est écrite dans le dépôt, avec les options écartées, dans un journal de décisions ([`docs/decisions/`](https://github.com/sylvainmetayer/planning-equipes/tree/main/docs/decisions), environ 140 fichiers à ce jour). Il m'arrive aussi de refuser. Un agent m'avait par exemple proposé une navigation en six étapes, affichée en permanence. Une fois à l'écran, ça donnait « un écran dans l'écran ». J'ai refusé, et j'en ai tiré une règle que tous les agents suivent depuis : un seul niveau de navigation, et le contenu d'abord.

**Fixer la méthode.** Un fichier unique, [`AGENTS.md`](https://github.com/sylvainmetayer/planning-equipes/blob/main/AGENTS.md), porte les conventions pour tous les agents. Cinq agents relecteurs spécialisés repassent sur les changements (Timefold, Angular, devops, RGPD, conformité RH), et un sixième trie les tickets. Deux règles se sont imposées en route, et [la mémoire du projet](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/memoire-du-projet.md) les a écrites :

- un test écrit après un correctif ne prouve rien tant qu'on ne l'a pas vu rouge contre le code d'avant ;
- « flaky » n'est pas une cause racine : chaque échec intermittent du dépôt s'est révélé être un vrai défaut.

**Exploiter.** L'hébergement, le déploiement et la sécurité, c'est mon métier, et c'est donc là que je suis le plus exigeant. Un agent écrit la configuration et déploie, mais je décide où, ouvert à qui, avec quelles limites, et je valide chaque étape.

**Déléguer, et relire.** L'écriture du code, des tests et d'une bonne partie de la documentation revient aux agents. La relecture se fait en deux temps : un agent relecteur passe d'abord sur chaque changement, puis je regarde les décisions et les points de risque. Je ne lis pas chaque ligne.

## Trois décisions, et ce qui les a provoquées

### Cloisonner par édition (le bug)

Au début, la base ne contenait qu'un seul référentiel : préparer l'édition suivante revenait à écraser la précédente. Avec la décision retenue ([ADR 0001](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0001-cloisonnement-par-edition.md)), toutes les tables métier portent un `edition_id`, avec une clé primaire composite `(edition_id, id)`, et le client désigne son édition par un en-tête `X-Edition-Id`. Deux onglets peuvent ainsi travailler sur deux éditions différentes.

Relire plus attentivement n'aurait pas suffi à éviter le bug du début. Depuis, un test ([`IsolationEditionStructurelleTest`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/test/java/dev/sylvain/planning/service/IsolationEditionStructurelleTest.java)) lit le SQL de tout le backend et échoue sur toute requête qui vise une table métier sans ce prédicat, et aussi sur du SQL qu'il ne sait pas lire. Le garde-fou vient de l'agent, et j'aurais dû le demander plus tôt.

Il ne lit que le code, donc une requête qu'il ne comprend pas lui échappe. La version 7.0 ajoute une seconde barrière dans la base elle-même : une politique de ligne PostgreSQL ([ADR 0150](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0150-seconde-barriere-de-cloisonnement-dans-la-base.md)) fait que l'application, qui se connecte avec un compte limité, ne voit que l'édition posée sur sa connexion, même si un prédicat est oublié.

### Le passé est figé (un cas de terrain)

Un événement est en cours, un désistement tombe, l'organisateur relance un calcul, et le solveur réécrit une journée déjà travaillée parce qu'il y trouve un meilleur score. Le planning enregistré ne raconte plus ce qui s'est passé, et des gens reçoivent un « votre emploi du temps a changé » pour une journée derrière eux. Je l'ai vu en essayant l'outil.

L'[ADR 0044](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0044-le-passe-est-fige.md) part d'un constat : personne ne peut tenir un poste hier, le passé ne se corrige pas, et pourtant il conditionne la suite (repos, heures de la semaine, jours d'affilée). Retirer le passé du problème aurait été plus simple, mais le solveur aurait alors autorisé demain ce que la journée d'hier interdit. À la place, chaque calcul reprend du plan enregistré les places des créneaux déjà commencés, et les épingle : elles comptent dans les règles sans jamais être reprochées. Depuis, le passé est figé [à la minute](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0066-le-passe-est-fige-a-la-minute.md). L'agent a posé les options, et j'ai tranché.

### Une démo publique (mon métier d'ops)

Ouvrir une [démo](https://planning.sylvain.dev/demo/) à tout le monde, avec des identifiants affichés, pose quelques problèmes : un visiteur qui change un mot de passe ferme la porte aux suivants, une saisie ne doit rien envoyer vers l'extérieur, et le calcul, qui occupe un cœur, peut être relancé sans fin.

La réponse tient en un principe : une démo publique est un service hostile par défaut. Elle a donc son propre serveur, séparé de la production, et un drapeau unique (`DEMO_INSTANCE=true`) impose tout ce que le mode démo implique, quelles que soient les autres variables. Avant, il suffisait d'en oublier une parmi huit. Les gestes qui changent un compte sont refusés par une annotation, et un test structurel refuse toute méthode qui ne la porte pas, comme pour le cloisonnement. Le mode démo de l'application vient de l'agent, je l'ai relu ; l'hébergement, ce sont mes décisions. [La documentation](https://planning.sylvain.dev/docs/installer/instance-de-demo/) explique comment héberger la vôtre.

## Les garde-fous valent mieux que ma vigilance

S'il y a une leçon que je retiens, c'est celle-là. Je ne peux pas compter sur ma relecture pour tout attraper, et chaque défaut qui est passé a donc donné un contrôle automatique. Quelques exemples, tous racontés dans [la mémoire du projet](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/memoire-du-projet.md) :

- la règle « code et commentaires en anglais » existait depuis longtemps, et elle n'était plus suivie. À sa première exécution, le test qui la vérifie a relevé 315 blocs de prose en français ;
- un renommage a déplacé 13 clés JSON d'un coup, avec un build vert. Un test gèle maintenant les clés de chaque type exposé ;
- en production, toutes les icônes ont disparu à cause de la politique de sécurité du contenu. Le HTML était valide et les tests verts, seul un vrai navigateur le montrait. Un script le contrôle depuis.

La relecture par un second agent attrape aussi des défauts avant la fusion. Récemment, en ajoutant deux routes qui fabriquent des documents personnels pour toute l'équipe, l'agent les avait laissées ouvertes au compte en lecture seule. L'agent relecteur l'a relevé, et la correction est partie avec son test dans le même changement : rien n'a été publié dans cet état. La règle existait pourtant déjà ([ADR 0099](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0099-le-lecteur-voit-sans-rien-ecrire.md)), et c'est bien pour ça qu'elle a maintenant un test de plus.

Plus de 4 000 tests tournent côté serveur, et des tests de mutation passent chaque nuit. Plusieurs de ces garde-fous vérifient aussi qu'ils trouvent encore quelque chose, parce qu'un scan qui ne regarde plus rien passe au vert lui aussi.

## Ce que je referais autrement

- **Poser les garde-fous et écrire les décisions dès le début.** Les tests structurels, le lint et les contrats JSON sont tous arrivés après un bug, et les neuf premières décisions ont été consignées après coup, cinq semaines après le premier commit.
- **Le montrer plus tôt** à celui qui s'en servira : c'est le cadrage avec lui, avec des scénarios adaptés, qui a levé les doutes sur les premières versions du solveur, trop souples.

## Ce que je ne maîtrise pas (encore)

Autant l'écrire moi-même.

- **L'intérieur du second moteur de recherche.** Je trouvais le calcul trop lent, et j'ai demandé à creuser. L'agent a proposé, puis écrit, une recherche locale à la main ([ADR 0087](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0087-un-second-moteur-de-recherche-arbitre-par-timefold.md)), bien plus rapide parce qu'un déplacement ne relit que les deux personnes concernées. Depuis la 6.0, c'est le seul moteur de recherche ([ADR 0147](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0147-le-choix-de-l-ancien-moteur-de-calcul-est-retire.md)), et Timefold ne garde que le rôle d'arbitre : il note à nouveau le plan final, et si les deux scores diffèrent, le calcul échoue. Je sais expliquer pourquoi ce moteur existe et ce qui le rend sûr, mais je ne saurais pas réécrire sa recherche de tête.
- **Angular.** Je m'appuie sur le lint, les tests de bout en bout et un agent relecteur dédié.
- **Le droit du travail.** Je ne suis pas juriste. Chaque règle cite son article et un agent « conformité RH » les relit, mais aucun juriste ne les a validées à ce jour.
- **Le volume.** Avec plus de 2 300 commits en cinq mois, je n'ai pas lu chaque ligne avec la même attention, et je préfère le dire.

Si vous avez des questions sur un de ces choix, ou si vous n'êtes pas d'accord, les [tickets GitHub](https://github.com/sylvainmetayer/planning-equipes/issues) sont ouverts. Et si vous menez un projet de cette taille avec des agents, je suis curieux de comparer nos garde-fous !
