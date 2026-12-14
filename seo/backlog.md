# Backlog SEO

Trié par gain attendu (contacts pro, puis lecteurs) par heure de travail. Chiffres Search Console : période du 2026-10-14 au 2026-12-12, relevés le 2026-12-14.

1. **Extrait périmé de l'ancien CV sur la requête du nom.** Sur Google FR, `sylvain.dev/uploads/CV.pdf` sort juste après DevFest Toulouse, avec un extrait de l'ancien CV (âge affiché). L'URL redirige bien (apex 308 → www 301 → `CV-METAYER-Sylvain.pdf`, deux sauts). À faire par Sylvain : dans Search Console, « Inspection de l'URL » sur la nouvelle URL du PDF et demande d'indexation ; au besoin, l'outil « Supprimer du contenu obsolète » pour l'ancien extrait. La redirection apex → www est côté Cloudflare (homelab), hors dépôt.
2. **asdf : 1 139 impressions sur `asdf.talks.sylvain.dev`, en position 21.** C'est la plus grosse source d'impressions du domaine (requête « asdf » : 575 impressions, position 23). Les slides sont hors dépôt. Ici, l'article « De asdf à mise » (prévu) peut viser « asdf vs mise » (position 18,7) et « mise vs asdf » (11,0), avec un lien vers les slides et depuis elles.
3. **Liens entrants vers /talks/ depuis les pages des conférences.** DevFest Toulouse et Touraine Tech sortent sur le nom : vérifier que leurs fiches speaker pointent vers www.sylvain.dev/talks/ et non vers l'apex. Textes prêts à coller à rédiger dans `seo/outreach/`, envoi par Sylvain.
4. **Article homelab** (cible `/projets/#homelab`, seul projet sans lien entrant).
5. **/en/article/recuperer-donnees-mysql/ : 210 impressions, position 54, et aucun lien interne.** Requêtes : mariadb dump, mysqldump, dump sql. Vieil article : signalé seulement. Un lien depuis une page récente pourrait la remonter, à arbitrer par Sylvain.
6. **Notes qui marchent** : `/notes/proxmox-root-pam-acme/` (2 clics, position 5,6), `/notes/adb-sans-fil-dumpsys/` (1 clic, 25 impressions, position 8,1). Les notes courtes et pratiques rapportent plus de clics par page que les articles.
7. **Descriptions trop longues** : `/article/memoire/` (313 caractères), `/article/cartographie-gdpr/` (186, EN 185), `/en/article/snowcamp-2025/` (177). Vieux articles : signalé seulement.
8. **Descriptions courtes** : `/where/`, `/languages/`, `/pays/`, `/en/sitemap/`. Faible enjeu.

Bruit à ignorer : « kdvc » (35 impressions, position 3,2, sans clic), probablement un autre sens du sigle. Requêtes du genre « asdf asdf » (frappe au hasard).
