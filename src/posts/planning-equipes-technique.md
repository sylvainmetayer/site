---
title: "Planning Équipes sous le capot : du tableur au solveur"
metaTitle: "Planning Équipes : Timefold, Quarkus et choix techniques · Sylvain"
date: "2026-11-24"
draft: true
tags:
  - projet
  - java
  - quarkus
  - timefold
  - angular
  - ia
excerpt: "Comment on transforme les règles d'un planning d'événement en contraintes pour un solveur, pourquoi j'ai fini par écrire un second moteur de recherche, et quatre décisions d'architecture."
metaDesc: "Planning Équipes côté technique : contraintes Timefold, second moteur de recherche, cloisonnement par édition, passé figé, démo publique et développement avec l'IA."
---

[Sources (GitHub)](https://github.com/sylvainmetayer/planning-equipes) [Documentation](https://planning.sylvain.dev/docs/) [Essayer la démo](https://planning.sylvain.dev/demo/)

Cet article est la suite technique de [la présentation de Planning Équipes](/article/planning-equipes/), l'outil qui place animateurs et bénévoles sur les stands d'un événement. Il s'adresse aux développeurs. Si c'est le produit qui vous intéresse, l'autre article vous conviendra mieux.

Petit rappel du point de départ : un tableur Excel très optimisé, qui demandait plusieurs dizaines d'heures de mise à jour à chaque édition d'un festival, et qui cassait au moindre changement de dernière minute. Je voulais déclarer les règles une fois, et laisser un programme chercher le planning.

## Du tableur au solveur

Dans un tableur, une règle est une formule rangée quelque part, et le planning est un état qu'on corrige à la main. Avec un solveur, on fait l'inverse : on décrit le problème et ses règles, et on le laisse chercher une solution.

J'ai utilisé [Timefold Solver](https://timefold.ai/), avec un modèle classique de _shift rostering_ : des animateurs, des stands, des créneaux, et des places à pourvoir ([`PosteAffectation`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/main/java/dev/sylvain/planning/domain/PosteAffectation.java), une instance par place) dont il faut trouver le titulaire. Les classes du domaine gardent leur nom français, celui du métier.

Les règles sont des contraintes, rangées sur les trois niveaux du `HardMediumSoftScore` de Timefold :

- **dur** : bloquant. Le cadre légal en fait partie ;
- **medium** : fortement pénalisé, et signalé à l'organisateur ;
- **soft** : une préférence, qui départage deux plannings valides.

Le catalogue ([`ConstraintCatalog`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/main/java/dev/sylvain/planning/solver/ConstraintCatalog.java)) compte aujourd'hui 39 règles, toutes listées dans [la documentation](https://planning.sylvain.dev/docs/comprendre/pourquoi-ces-regles/). Une consigne du dépôt ne se discute pas : on ne reclasse jamais une règle dure en medium ou en soft sans validation explicite, surtout si elle touche aux mineurs.

![Écran Règles du planning : les obligations légales en lecture seule, avec leurs articles du Code du travail et leurs seuils, puis la politique de l'organisation où chaque règle reçoit un niveau (obligatoire, forte, normale, légère)](/images/planning-equipes/regles.webp "Les règles côté interface : la loi ne se règle pas, la politique de l'organisation se dose.")

Deux choix de modélisation me paraissent importants :

- **Le statut de mineur n'est jamais stocké.** Il se déduit de la date de naissance, à la date du créneau. Trois régimes légaux en dépendent, et un booléen finirait par se désynchroniser.
- **Une pause est un trou dans la grille, ou un relais.** Soit la personne n'a rien pendant la durée de la pause, soit un collègue du même stand tient sa place pendant ce temps. L'outil ne connaît pas de troisième manière.

![Vue en rail d'une journée : une ligne par animateur et une frise horaire sur laquelle chaque vacation est une barre colorée selon le type de stand](/images/planning-equipes/rail.webp "Le rail : la journée de chacun sur un axe horaire.")

### Tout dans la même JVM

L'application tient dans [un seul service](https://planning.sylvain.dev/docs/comprendre/vue-d-ensemble/) : un Quarkus (Java 25) qui embarque le solveur dans la même JVM, sert l'interface Angular déjà compilée et parle à PostgreSQL. Pas de micro-service, pas de serveur Node en production.

Le revers est assumé : un seul calcul tourne à la fois pour toute l'instance, les autres attendent dans une file. Quand le serveur est trop lent, le calcul peut partir sur [une autre machine](https://planning.sylvain.dev/docs/installer/calcul-sur-une-autre-machine/), avec la même image lancée en mode worker.

<!-- TODO: la raison de départ du choix Quarkus + Timefold (familiarité avec Java, autre option écartée ?). Les docs décrivent le choix mais pas son origine. -->

### Un second moteur, que Timefold arbitre

C'est le changement le plus récent. Pour chercher un plan, un solveur évalue des mouvements : « si je donne cette place à cette personne, que devient le score ? ». Avec les contraintes écrites en flux, chaque mouvement traverse tout le réseau de règles, même s'il n'en concerne qu'une.

Or presque toutes nos règles ne lisent que les places d'une seule personne : ses durées, ses repos, ses pauses, ses repas. Déplacer une place ne change donc le score que de la personne qui la quitte et de celle qui la prend, et relire ces deux personnes prend quelques microsecondes.

D'où un second moteur ([ADR 0087](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0087-un-second-moteur-de-recherche-arbitre-par-timefold.md)) : une recherche locale écrite à la main, qui tient son propre score à jour mouvement par mouvement. Depuis la version 3.0, c'est lui qui cherche par défaut ([ADR 0088](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0088-le-moteur-direct-devient-le-moteur-par-defaut.md)).

Le prix à payer : chaque règle est écrite deux fois, et deux écritures peuvent diverger. La parade tient en une phrase : le score du moteur direct n'est jamais cru. Une fois le meilleur plan trouvé, Timefold le note à nouveau avec les contraintes d'origine, et c'est ce second score que l'application enregistre et explique. Si les deux scores diffèrent, le calcul échoue en affichant les deux, et le plan enregistré reste intact. Il n'y a pas de repli silencieux sur l'autre moteur, parce qu'un moteur qui a dérivé des règles est une panne que je veux voir.

Timefold garde donc la définition des règles, le diagnostic et le dernier mot. [La documentation](https://planning.sylvain.dev/docs/comprendre/comment-le-planning-est-calcule/) détaille les deux moteurs.

![Onglet Calculer du planning : ce dont le prochain calcul tiendra compte, les boutons « Calculer le planning » et « Corriger après un changement », et la lecture du score du dernier calcul](/images/planning-equipes/film-calcul.webp "L'onglet Calculer, d'où l'on lance un calcul.")

## Quatre décisions d'architecture

Le dépôt tient un journal de décisions ([`docs/decisions/`](https://github.com/sylvainmetayer/planning-equipes/tree/main/docs/decisions)), une par fichier, plus d'une centaine à ce jour. En voici quatre.

### Cloisonner par édition

Au début, la base ne contenait qu'un seul référentiel : stands, animateurs, paramètres, planning. Préparer l'édition suivante revenait à écraser la précédente, et avec elle le résultat qu'on aurait aimé relire.

La décision ([ADR 0001](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0001-cloisonnement-par-edition.md)) : toutes les tables métier portent un `edition_id`, avec une clé primaire composite `(edition_id, id)`. Les identifiants saisis à la main, le nom d'un stand par exemple, peuvent ainsi rester les mêmes d'une année sur l'autre. L'alternative, préfixer les identifiants, aurait pollué les URL et les fichiers de scénario.

Le client désigne son édition par un en-tête `X-Edition-Id` à chaque requête (lu par [`EditionHeaderFilter`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/main/java/dev/sylvain/planning/api/EditionHeaderFilter.java)). Ce n'est pas un état global : deux onglets peuvent travailler sur deux éditions en même temps.

Ce que je préfère dans cette décision, c'est son garde-fou. Un bug a un jour laissé passer une requête sans prédicat d'édition. Depuis, un test ([`IsolationEditionStructurelleTest`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/test/java/dev/sylvain/planning/service/IsolationEditionStructurelleTest.java)) lit le SQL de tout le backend et échoue sur toute requête qui vise une table métier sans ce prédicat. Je n'ai plus à compter sur ma vigilance en relecture. L'ADR note aussi ses limites : ce que le test ne sait pas lire le fait échouer, plutôt que de passer en silence, et le SQL exécuté par un `Statement` nu n'est pas couvert.

La décision a été révisée deux fois depuis (ADR [0009](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0009-edition-unique-porteur-de-variantes.md) puis [0072](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0072-une-seule-edition-active.md)) : aujourd'hui, une seule édition est active, et elle seule parle à l'extérieur. Les ADR d'origine gardent la trace du raisonnement, ce qui aide à comprendre pourquoi le modèle a cette forme.

### Un diagnostic qui ne dépend pas de l'offre du solveur

Le diagnostic répond à trois questions : quelles règles sont en écart, combien de fois, et pour quelles places. Il reposait sur `SolutionManager.analyze()`, une méthode réservée à l'édition Enterprise de Timefold à partir de la version 2. Chaque écran de diagnostic ajouté rendait la migration plus coûteuse.

L'[ADR 0002](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0002-diagnostic-decouple-du-solveur.md) prévoyait deux implémentations, une détaillée et une dégradée. En regardant la bibliothèque de plus près, il s'est avéré que seule la façade `analyze()` est verrouillée, et non le score director qui fait le travail derrière. L'[ADR 0013](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0013-diagnostic-par-le-score-director.md) retient donc une seule analyse, produite par le score director et exposée par [`ConstraintDiagnosticService`](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/main/java/dev/sylvain/planning/service/diagnostic/ConstraintDiagnosticService.java) sous un type qui appartient au projet. L'ancienne implémentation sert d'oracle : un [test de contrat](https://github.com/sylvainmetayer/planning-equipes/blob/main/src/test/java/dev/sylvain/planning/service/diagnostic/ConstraintDiagnosticServiceContractTest.java) compare les deux, là où `analyze()` est encore disponible.

La contrepartie est écrite noir sur blanc dans l'ADR : une dépendance à `ai.timefold.solver.core.impl`, un paquet qui ne promet aucune compatibilité d'une version à l'autre.

![Écran Diagnostic, onglet Problèmes : la lecture du score, des compteurs par gravité, et pour chaque problème les endroits concernés avec des actions suggérées](/images/planning-equipes/diagnostic.webp "Le diagnostic : ce qui bloque, ce qui manque, ce qui est fragile.")

### Le passé est figé

L'événement est en cours. Un désistement tombe, l'organisateur relance un calcul, et le solveur réécrit une journée déjà travaillée parce qu'il y trouve un meilleur score. Le planning enregistré ne raconte plus ce qui s'est passé, et des gens reçoivent un « votre emploi du temps a changé » pour une journée qui est derrière eux. 🥲

L'[ADR 0044](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0044-le-passe-est-fige.md) part de trois constats : personne ne peut tenir un poste hier, le passé conditionne la suite (repos, heures de la semaine, jours d'affilée), et il ne se corrige pas. Retirer le passé du problème aurait été plus simple, mais le solveur aurait alors autorisé demain ce que la journée d'hier interdit. À la place, chaque calcul reprend du plan enregistré les places des créneaux déjà commencés, et les épingle. Elles comptent dans les règles sans jamais être reprochées.

L'[ADR 0066](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0066-le-passe-est-fige-a-la-minute.md) a ensuite affiné la règle pour le créneau en cours : le passé est figé à la minute, et la place d'un créneau commencé est coupée à « maintenant ».

### Une démo publique qui ne peut pas être à moitié configurée

Ouvrir une [démo](https://planning.sylvain.dev/demo/) à tout le monde, avec des identifiants affichés, pose trois problèmes : un visiteur qui change un mot de passe ferme la porte aux suivants, une saisie peut partir vers l'extérieur (un e-mail, un webhook), et le calcul, qui occupe un cœur, peut être relancé sans fin.

La configuration savait déjà presque tout faire, mais avec huit variables séparées. Une seule oubliée, et la démo envoyait des e-mails. L'[ADR 0130](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/decisions/0130-un-drapeau-pour-l-instance-de-demonstration.md) retient donc un drapeau unique, `DEMO_INSTANCE=true`, qui impose ce qu'il implique, quelles que soient les variables posées à côté : e-mails simulés, webhooks et météo coupés, accès MCP fermé.

Les gestes qui changent un compte (créer un compte, choisir un mot de passe, générer une clé) sont refusés au niveau du service, par une annotation. Et comme pour le cloisonnement, un test structurel refuse toute méthode publique de ces services qui ne porte ni l'annotation ni une exemption argumentée. Un geste ajouté plus tard ne peut donc pas l'oublier.

Les données, elles, viennent d'un dump de référence que l'hôte restaure toutes les trente minutes. Il n'est ni dans le dépôt ni dans l'image : l'application ne charge jamais de données de démonstration d'elle-même. [La documentation](https://planning.sylvain.dev/docs/installer/instance-de-demo/) explique comment héberger la vôtre.

## Construit avec l'IA

Comme le dit le [README](https://github.com/sylvainmetayer/planning-equipes#readme), le projet est développé avec l'assistance d'outils d'IA, sous revue humaine systématique. Les choix d'architecture, le modèle de domaine et l'interprétation du cadre légal, je les assume.

Concrètement, voici comment le dépôt est organisé pour ça :

- **Un seul fichier de consignes.** [`AGENTS.md`](https://github.com/sylvainmetayer/planning-equipes/blob/main/AGENTS.md) est la mémoire du dépôt pour tous les agents, Copilot comme Claude Code. Il interdit de recréer un `CLAUDE.md` ou un fichier d'instructions Copilot à côté : ils y ont été fusionnés.
- **Des garde-fous mécaniques.** Le test de cloisonnement et celui de la démo en sont deux exemples. D'après [la mémoire du projet](https://github.com/sylvainmetayer/planning-equipes/blob/main/docs/memoire-du-projet.md), une bonne moitié de ces garde-fous est née d'un défaut réellement rencontré, et ce document raconte l'incident derrière chacun.
- **Une règle d'écriture.** Cette mémoire s'interdit d'affirmer quoi que ce soit qui ne soit pas reproductible sur un scénario versionné.

<!-- TODO: ton retour d'expérience personnel sur le développement assisté (ce qui a bien marché, ce qui a posé problème, ce que tu referais). Je n'ai que ce que disent le README et les docs. -->

Si vous avez des questions sur un de ces choix, ou si vous n'êtes pas d'accord avec l'un d'eux, les [tickets GitHub](https://github.com/sylvainmetayer/planning-equipes/issues) sont ouverts !

## Pour aller plus loin

- [la démo en ligne](https://planning.sylvain.dev/demo/), pour voir tout ça tourner
- [la présentation du produit](/article/planning-equipes/)
- [la documentation pour les développeurs](https://planning.sylvain.dev/docs/comprendre/)
- [comment marche le calcul](https://planning.sylvain.dev/comment-marche-le-calcul/), version courte pour les organisateurs
