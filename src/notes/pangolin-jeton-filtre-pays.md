---
title: "Pangolin : le jeton d'accès ne passe pas le filtre par pays"
date: 2026-12-01
draft: true
---

<!-- TODO Sylvain : note pré-rédigée à partir de la mise en ligne de /voyages/. Elle décrit ton filtre par pays : à toi de dire si tu la publies. -->

Je voulais que le build de ce site, qui tourne chez Cloudflare, lise quelques chiffres dans un service que j'héberge. Ce service est derrière [Pangolin](https://github.com/fosrl/pangolin), qui exige une authentification. J'avais donc créé un jeton d'accès pour le build, comme je l'avais déjà fait pour un lecteur de flux.

Le jeton était bon, les en-têtes aussi, et la requête était pourtant refusée.

## La cause

Sur cette ressource, j'ai aussi des règles par pays : seuls quelques pays passent, tous les autres sont rejetés. Or les machines de build de Cloudflare ne sont pas dans ces pays.

J'imaginais que le jeton servait de laissez-passer. Ce n'est pas le cas, parce que Pangolin traite les choses dans cet ordre :

1. les **règles** de la ressource, de haut en bas, par priorité ;
2. puis seulement l'**authentification** (SSO, mot de passe, code ou jeton d'accès).

Une requête rejetée par une règle n'arrive donc jamais à l'étape où le jeton est lu. Peu importe qu'il soit valide.

## La correction

Les règles ont trois actions possibles : laisser entrer sans authentification, rejeter, ou **passer à l'authentification**. C'est la troisième qu'il faut ici.

J'ai ajouté une règle de ce type, sur le **chemin exact** que le build appelle, avec une priorité plus haute que les règles par pays. Pour ce chemin, le pays ne compte plus, mais le jeton reste obligatoire. Tous les autres chemins gardent le filtre.

Côté build, rien ne change : les deux en-têtes du jeton, `P-Access-Token-Id` et `P-Access-Token`, en plus de la clé d'API du service.

À retenir :

- un jeton d'accès prouve qui l'on est, il n'exempte d'aucune règle ;
- pour un client hors des pays autorisés, il faut une règle « passer à l'authentification », et le jeton ;
- la règle se met sur un chemin exact, pas sur `/api/*` : sinon c'est toute l'API qui sort du filtre.

Sources :
- [Rules](https://docs.pangolin.net/manage/access-control/rules) (documentation de Pangolin : actions, priorités, règles par chemin et par pays)
