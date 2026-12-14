# Contexte SEO : www.sylvain.dev

Construit le 2026-12-14 depuis le dépôt et le site en production. Chaque fait cite sa source.

## Ce qu'est le site

Site personnel et blog de Sylvain Métayer, développeur backend et DevOps (source : `src/_data/site.json`, `role`). Bilingue FR (par défaut) et EN sous `/en/` (`src/en/`). Eleventy 3, déployé sur Cloudflare Pages (`package.json`, `eleventy.config.js`).

Il n'y a rien à vendre. Les « conversions » retenues par Sylvain le 2026-12-14 :

1. **Contacts pro** : visite de `/cv/` (ou `/en/cv/`), téléchargement du CV PDF (`src/uploads/CV-METAYER-Sylvain.pdf`), prise de contact (`/carte/`, `site.authorEmail`).
2. **Audience des articles** : lecteurs sur `/article/*`, et citations par les assistants IA (ChatGPT, Perplexity, AI Overviews).

## Qui cherche

- Recruteurs, clients et collègues : requête sur le nom, « Sylvain Métayer DevOps », « Sylvain Métayer onepoint ».
- Organisateurs de conférences : talks, replays, sujets (`src/_data/talks.json`).
- Développeurs et ops : requêtes techniques couvertes par les articles et projets (kDrive, SOPS, asdf, Terraform, Ansible).

## Faits (ne pas contredire)

- Employeur et lieu : onepoint, Bordeaux (`src/index.md`, `metaDesc`) ; ville déclarée Talence (`src/_data/site.json`).
- Talks (`src/_data/talks.json`) : 5 sujets, 19 sessions de 2022 à 2025.
  - SOPS, passez un savon à vos secrets en clair ! : Devoxx France, BreizhCamp, Sunny Tech, DevFest Toulouse 2024 ; SnowCamp, Touraine Tech, BDX I/O 2025.
  - Automatisez l'installation de votre poste de travail ! : Sunny Tech et BDX I/O 2023 ; SnowCamp, Devoxx France, Devoxx UK 2024 ; Touraine Tech 2025.
  - asdf, un outil pour toutes vos versions : DevFest Nantes 2023 ; Devoxx France, BreizhCamp 2024.
  - Un cluster Kubernetes sur deux sites : Cloud Toulouse, France DevOps 2025 (avec Nicolas Trauwaen).
  - Terraform, REX d'un développeur : meetup onepoint 2022.
- Projets (`src/projets/`) : ansible-deployment, cartographie-gdpr, email-alias-manager, homelab, jekyll-fontawesome-svg, kdrive-version-cleaner, latex-starterkit, planning-equipes, tbm-interruption-tracker.
- Site annexe ref.sylvain.dev (liens de parrainage), voir `seo/roast-roadmap.md`.

## Mécanique SEO du dépôt

- `<title>` : `src/_includes/partials/meta.njk`, `title · site.name`, ou `metaTitle` en front matter (le nom du site est retiré au-delà de 60 caractères).
- Description : `metaDesc`, sinon `excerpt`.
- Canonique : `canonical` en front matter, sinon l'URL de la page. Certains retours de conférence pointent vers dev.to ou LinkedIn.
- JSON-LD : `src/_includes/partials/json-ld.njk` (Person, Event par session sur /talks/).
- Sitemap : `src/sitemap.njk` ; robots : `src/robots.njk` ; `llms.txt` et `llms-full.txt` : `src/llms*.njk`.
- Pages de tag minces (moins de 3 articles) : `noindex, follow`, hors sitemap (PR #476).
- Graphe de liens internes : `node scripts/internal-link-graph.mjs` (après build).
- Contrôles : `npm test`, `npm run validate`, `npm run check:links`, `npm run check:spelling`.

## Contraintes éditoriales (choix de Sylvain)

- Les vieux articles restent tels quels : titre et texte compris. Une erreur se signale, sans être corrigée.
- Aucun nouvel article publié sans relecture de Sylvain.
- Pas de page « en bref » ni de FAQ (écartée).
- Les nouveaux articles ont un champ `tldr` et un titre ou premier H2 formulé en question.

## Concurrents

Pour un site personnel, ce sont les pages qui occupent les résultats visés :

- Sur le nom (Google FR, 2026-12-14) : LinkedIn en 1, l'accueil du site en 2, puis DevFest Toulouse, l'**ancien CV PDF** (`sylvain.dev/uploads/CV.pdf`, extrait périmé), Touraine Tech, l'annuaire LinkedIn, Opquast, et un homonyme sur societe.com.
- « kdrive supprimer anciennes versions » : la FAQ Infomaniak occupe la page (recherche web du 2026-12-14).
- « talk SOPS » : pages de CfgMgmtCamp, EmacsConf, korben.info (recherche web du 2026-12-14). Le site n'apparaît pas.

## Sources de données

- Search Console : **connectée** (propriété domaine `sylvain.dev`, qui couvre aussi ref., planning. et *.talks.). Lue dans le navigateur de Sylvain, en lecture seule. Relevé du 2026-12-14 (période du 2026-10-14 au 2026-12-12) : 22 clics, 3 450 impressions, CTR 0,6 %, position moyenne 25,3. Sitemap www : 108 URL indexées sur 109 (`/pays/` « détectée, non indexée »).
- Ahrefs, DataForSEO : **non connectés**. Ils donneraient les volumes, la difficulté et les domaines référents.
- Analytics : beacon Cloudflare (`cfBeaconToken` dans `site.json`), pas de lecture possible depuis l'agent.
- Assistants IA : pas encore vérifiés, `ai-prompts.md` n'est donc pas encore rempli.
