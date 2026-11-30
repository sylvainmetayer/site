---
title: "Planning Équipes sous le capot : ce que j'ai décidé, ce que j'ai délégué"
metaTitle: "Planning Équipes : Quarkus, Timefold et agents de code · Sylvain"
date: "2026-11-24"
draft: true
tags:
  - projet
  - java
  - quarkus
  - timefold
  - angular
  - ia
excerpt: "Planning Équipes est écrit avec des agents de code. Voici ce que j'ai décidé, ce que j'ai délégué, les garde-fous qui tiennent l'ensemble, et ce que je ne maîtrise pas encore."
metaDesc: "Retour d'expérience sur Planning Équipes (Quarkus, Timefold, Angular), écrit avec des agents de code : mes décisions, les garde-fous, et ce que je ne maîtrise pas encore."
---

[Sources (GitHub)](https://github.com/sylvainmetayer/planning-equipes) [Documentation](https://planning.sylvain.dev/docs/) [Essayer la démo](https://planning.sylvain.dev/demo/)

Cet article est la suite technique de [la présentation de Planning Équipes](/article/planning-equipes/), l'outil qui place animateurs et bénévoles sur les stands d'un événement. Il s'adresse aux développeurs.

Autant le dire tout de suite : la quasi-totalité du code de ce projet a été écrite par des agents de code, et je n'ai pas l'intention de faire comme si c'était moi qui avais tout tapé. 😅 Ce que je veux raconter ici, c'est ce que ça change au travail : ce que j'ai décidé, ce que j'ai délégué, ce qui a dérapé, et ce que je ne maîtrise pas (encore).

## Le problème, et pourquoi un solveur

Le point de départ est un tableur Excel très optimisé, qui demandait des dizaines d'heures de mise à jour à chaque édition d'un festival, et qui cassait au moindre changement de dernière minute.

Dans un tableur, une règle est une formule rangée quelque part, et le planning est un état qu'on corrige à la main. Avec un solveur, on fait l'inverse : on décrit le problème et ses règles, et on le laisse chercher une solution.

Ce choix-là vient de moi. J'avais déjà travaillé avec [OptaPlanner](https://www.optaplanner.org/) au boulot, sur un projet de gestion d'espace. En cherchant où en était le projet, je suis tombé sur son successeur, [Timefold](https://timefold.ai/), et ça m'a semblé une bonne idée. Java et Quarkus ont suivi : Timefold tourne sur la JVM, et Quarkus en est l'intégration la plus directe. J'avais déjà fait du Quarkus et de l'Angular, sans être un expert de l'un ni de l'autre. Assez pour relire le code, en tout cas bien plus facilement que si c'était du Rust ou du Go.

Le modèle est un classique du _shift rostering_ : des animateurs, des stands, des créneaux, et des places à pourvoir ([`PosteAffectation`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/main/java/dev/sylvain/planning/domain/PosteAffectation.java), une instance par place) dont il faut trouver le titulaire. Les règles sont rangées sur trois niveaux :

- **dur** : bloquant. Le cadre légal en fait partie ;
- **medium** : fortement pénalisé, et signalé à l'organisateur ;
- **soft** : une préférence, qui départage deux plannings valides.

Il y en a 39 aujourd'hui. L'écran « Règles du planning » les affiche toutes, et [la documentation](https://planning.sylvain.dev/docs/comprendre/pourquoi-ces-regles/) explique pourquoi elles existent.

![Écran Règles du planning : les obligations légales en lecture seule, avec leurs articles du Code du travail et leurs seuils, puis la politique de l'organisation où chaque règle reçoit un niveau (obligatoire, forte, normale, légère)](/images/planning-equipes/regles.webp "Les règles côté interface : la loi ne se règle pas, la politique de l'organisation se dose.")

Deux choix de modélisation, pour donner une idée :

- **Le statut de mineur n'est jamais stocké.** Il se déduit de la date de naissance, à la date du créneau. Trois régimes légaux en dépendent, et un booléen finirait par se désynchroniser.
- **Une pause est un trou dans la grille, ou un relais.** Soit la personne n'a rien pendant la durée de la pause, soit un collègue du même stand tient sa place.

Le tout tient dans [un seul service](https://planning.sylvain.dev/docs/comprendre/vue-d-ensemble/) : un Quarkus (Java 25) qui embarque le solveur dans la même JVM, sert l'interface Angular déjà compilée et parle à PostgreSQL. Pas de micro-service. Le revers : un seul calcul tourne à la fois, les autres attendent dans une file.

## Ce que j'ai décidé, ce que j'ai délégué

Mon travail sur ce projet tient en trois choses.

**Arbitrer.** Entre deux options, c'est moi qui tranche. La décision est ensuite écrite dans le dépôt, avec les options écartées et ce qu'elle engage : c'est le journal de décisions ([`docs/decisions/`](https://github.com/sylvainmetayer/planning-equipes/tree/main/docs/decisions)), environ 125 fichiers à ce jour. Et il m'arrive de refuser. Un agent m'a proposé une navigation en six étapes, affichée en permanence. Sur le papier, c'était logique. À l'écran, c'était « un écran dans l'écran ». J'ai refusé, et j'en ai tiré une règle pour tous les agents : un seul niveau de navigation, le contenu d'abord.

**Fixer la méthode.** Un fichier unique, [`AGENTS.md`](https://github.com/sylvainmetayer/planning-equipes/blob/main/AGENTS.md), porte les conventions pour tous les agents. Cinq agents relecteurs spécialisés repassent sur les changements (Timefold, Angular, devops, RGPD, conformité RH), et un sixième trie et affine les tickets. Et quelques règles se sont imposées en route, que [la mémoire du projet](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/memoire-du-projet.md) a fini par écrire. Deux d'entre elles :

- un test écrit après un correctif ne prouve rien tant qu'on ne l'a pas vu rouge contre le code d'avant ;
- « flaky » n'est pas une cause racine : chaque échec intermittent du dépôt s'est révélé être un vrai défaut.

**Exploiter.** L'hébergement, le déploiement, la sécurité, la démo : c'est mon métier, et c'est là que je suis le plus exigeant. Même ici, un agent écrit la configuration et déploie. Mais c'est moi qui décide (où, ouvert à qui, avec quelles limites) et qui valide chaque étape. Avant d'ouvrir la démo, par exemple, j'ai fait mener un test d'intrusion par un agent, et fait intégrer les durcissements qui en sont sortis.

Ce que j'ai délégué, c'est l'écriture : le code, les tests, une bonne partie de la documentation. Relire, en revanche, ne se délègue pas, et c'est ce qui limite la vitesse.

## Trois décisions, et ce qui les a provoquées

### Cloisonner par édition (un bug)

Au début, la base ne contenait qu'un seul référentiel. Préparer l'édition suivante revenait à écraser la précédente. La décision ([ADR 0001](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0001-cloisonnement-par-edition.md)) : toutes les tables métier portent un `edition_id`, avec une clé primaire composite `(edition_id, id)`, et le client désigne son édition par un en-tête `X-Edition-Id` à chaque requête. Deux onglets peuvent ainsi travailler sur deux éditions.

Sur le papier, c'est simple. En pratique, un bug est passé, avant même la première version publique : cocher une option sur une catégorie de jeu dans une édition l'effaçait en silence dans toutes les autres. Une requête `UPDATE` avait contourné l'outil qui pose le prédicat d'édition, et le prédicat était parti avec. Il a tenu deux versions avant d'être vu. 🥲

La réponse n'a pas été « relire plus attentivement ». Un test ([`IsolationEditionStructurelleTest`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/test/java/dev/sylvain/planning/service/IsolationEditionStructurelleTest.java)) lit désormais le SQL de tout le backend et échoue sur toute requête qui vise une table métier sans ce prédicat. Ce qu'il ne sait pas lire le fait échouer, plutôt que de passer en silence.

> **Mon rôle :** j'ai tranché le modèle (une édition par requête, pas d'état global). Le garde-fou, lui, vient de l'agent, et j'aurais dû le demander plus tôt.

### Le passé est figé (un cas de terrain)

L'événement est en cours. Un désistement tombe, l'organisateur relance un calcul, et le solveur réécrit une journée déjà travaillée parce qu'il y trouve un meilleur score. Le planning enregistré ne raconte plus ce qui s'est passé, et des gens reçoivent un « votre emploi du temps a changé » pour une journée qui est derrière eux.

L'[ADR 0044](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0044-le-passe-est-fige.md) part de trois constats : personne ne peut tenir un poste hier, le passé conditionne la suite (repos, heures de la semaine, jours d'affilée), et il ne se corrige pas. Retirer le passé du problème aurait été plus simple, mais le solveur aurait alors autorisé demain ce que la journée d'hier interdit. À la place, chaque calcul reprend du plan enregistré les places des créneaux déjà commencés, et les épingle. Elles comptent dans les règles sans jamais être reprochées. Depuis, la règle a été affinée : le passé est figé [à la minute](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0066-le-passe-est-fige-a-la-minute.md).

> **Mon rôle :** j'ai vu le solveur réécrire une journée passée en essayant l'outil. L'agent a posé les options, et j'ai tranché.

### Une démo publique (mon métier d'ops)

Ouvrir une [démo](https://planning.sylvain.dev/demo/) à tout le monde, avec des identifiants affichés, pose trois problèmes : un visiteur qui change un mot de passe ferme la porte aux suivants, une saisie peut partir vers l'extérieur (un e-mail, un webhook), et le calcul, qui occupe un cœur, peut être relancé sans fin.

La configuration savait déjà presque tout faire, mais avec huit variables séparées. Une seule oubliée, et la démo envoyait des e-mails. D'où un drapeau unique, `DEMO_INSTANCE=true`, qui impose ce qu'il implique, quelles que soient les variables posées à côté ([ADR 0130](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0130-un-drapeau-pour-l-instance-de-demonstration.md)). Les gestes qui changent un compte sont refusés par une annotation, et, comme pour le cloisonnement, un test structurel refuse toute méthode qui ne la porte pas sans exemption argumentée.

Les données viennent d'un dump que l'hôte restaure toutes les trente minutes. Il n'est ni dans le dépôt ni dans l'image : l'application ne charge jamais de données de démonstration d'elle-même. [La documentation](https://planning.sylvain.dev/docs/installer/instance-de-demo/) explique comment héberger la vôtre.

Côté hébergement, je suis parti d'un principe : une démo publique est un service hostile par défaut.

- **Un serveur à part**, séparé de la production. Une vague de visiteurs ne peut rien prendre à une instance réelle.
- **Des sorties réseau filtrées** sur l'hôte. Même compromise, l'application ne peut ni envoyer de courrier ni joindre un réseau privé. C'est une seconde barrière, en plus du mode démo.
- **Un test de charge avant d'ouvrir.** Il a montré que l'application tombait sous une vague de visiteurs. Plutôt que de grossir le serveur, j'ai mis un plafond de requêtes simultanées devant elle, et une page « démo saturée » au-delà.
- **Une base recréée, pas nettoyée.** À chaque remise à zéro, la base repart du dump, puis l'application est préchauffée pour que le premier visiteur n'attende pas. Et pas de sauvegarde, par choix : tout est fictif, et tout revient dans la demi-heure.

> **Mon rôle :** le mode démo de l'application vient de l'agent, je l'ai relu. L'hébergement, ce sont mes décisions.

## Les garde-fous valent mieux que ma vigilance

C'est la leçon que je retiens le plus. Sur un projet de cette taille, je ne peux pas compter sur ma relecture pour tout attraper. Chaque défaut qui est passé a donc donné un contrôle automatique. Quelques exemples, tous racontés dans [la mémoire du projet](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/memoire-du-projet.md) :

- la règle « code et commentaires en anglais » existait depuis longtemps, et elle n'était plus suivie. À sa première exécution, le test qui la vérifie a relevé 315 blocs de prose en français ;
- un renommage a déplacé 13 clés JSON d'un coup, avec un build vert. Un test gèle maintenant les clés de chaque type exposé ;
- en production, toutes les icônes ont disparu à cause de la politique de sécurité du contenu. HTML valide, tests verts : seul un vrai navigateur le montrait. Un script le contrôle depuis.

Côté chiffres : 1 405 tests tournent sans conteneur en une minute trente, et des tests de mutation passent chaque nuit.

Un détail de conception au passage : plusieurs de ces tests vérifient aussi qu'ils trouvent encore quelque chose. Un scan qui ne regarde plus rien passe au vert pour la pire des raisons.

## Ce que je ne maîtrise pas (encore)

Je préfère l'écrire moi-même plutôt que de laisser quelqu'un le découvrir à ma place. 😄

- **L'intérieur du second moteur de recherche.** Je trouvais le calcul trop lent, et j'ai demandé à creuser. L'agent a proposé, puis écrit, une recherche locale à la main ([ADR 0087](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0087-un-second-moteur-de-recherche-arbitre-par-timefold.md)), bien plus rapide parce qu'un déplacement ne relit que les deux personnes concernées. Ce que j'ai exigé, c'est le filet : Timefold note à nouveau le plan final, et si les deux scores diffèrent, le calcul échoue. Un test compare aussi les deux moteurs, règle par règle. Je sais expliquer pourquoi ce moteur existe et ce qui le rend sûr. Je ne saurais pas réécrire sa recherche de tête.
- **Angular.** J'en ai déjà fait, sans en être un expert. Je m'appuie sur le lint, les tests de bout en bout et un agent relecteur dédié.
- **Le droit du travail.** Je ne suis pas juriste. Chaque règle cite son article, un agent « conformité RH » les relit, mais aucun juriste ne les a validées à ce jour. L'organisation qui publie le planning reste l'employeur.
- **Le volume.** Plus de 2 000 commits en un peu plus de quatre mois : je n'ai pas lu chaque ligne avec la même attention, et je préfère le dire. C'est exactement pour ça que les garde-fous existent.

Il y a aussi des pans que je ne détaille pas ici faute de pouvoir les défendre sans rouvrir le dépôt, comme le [diagnostic](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0013-diagnostic-par-le-score-director.md) d'un planning.

## Ce que je referais autrement

- **Poser les garde-fous plus tôt.** Les tests structurels, le lint et les contrats JSON sont tous arrivés après un bug. Les prochains projets les auront dès le premier jour.
- **Écrire les décisions dès le début.** Les neuf premières ont été consignées après coup, cinq semaines après le premier commit.
- **Le montrer plus tôt.** J'ai beaucoup construit avant de le mettre dans les mains de celui qui s'en servira. Les premières versions du solveur étaient bien trop souples : elles résolvaient le problème avec moitié moins de personnes, en oubliant des contraintes essentielles. 😅 C'est en cadrant avec l'utilisateur, à partir de scénarios adaptés, que les doutes ont été levés et le tir rectifié.

Et ce que je referais sans hésiter : partir sur un solveur, tenir un journal de décisions, et faire relire chaque changement par des agents spécialisés avant de le relire moi-même.

Si vous avez des questions sur un de ces choix, ou si vous n'êtes pas d'accord, les [tickets GitHub](https://github.com/sylvainmetayer/planning-equipes/issues) sont ouverts. Et si vous menez un projet de cette taille avec des agents, je suis curieux de comparer nos garde-fous !

## Pour aller plus loin

- [la démo en ligne](https://planning.sylvain.dev/demo/), pour voir tout ça tourner
- [la présentation du produit](/article/planning-equipes/)
- [la documentation pour les développeurs](https://planning.sylvain.dev/docs/comprendre/)
- [le journal de décisions](https://github.com/sylvainmetayer/planning-equipes/tree/main/docs/decisions)
