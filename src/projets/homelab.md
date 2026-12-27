---
title: homelab
year: 2025
stack:
  - Proxmox
  - OpenTofu
  - Ansible
  - Pangolin
repo: https://github.com/sylvainmetayer/homelab
featured: true
points:
  - "OpenTofu crée les machines et la configuration de Pangolin, Ansible installe les hôtes et les applications"
  - "Chaque application publique passe par Pangolin : aucun port entrant ouvert à la maison"
  - "Les secrets sont chiffrés avec SOPS et age"
  - "Une sauvegarde par application, chaque nuit, avec Borgmatic"
  - "Les choix d'architecture sont écrits dans des ADR"
---

Mon homelab décrit en code : Proxmox, OpenTofu, Ansible et Pangolin, avec une vingtaine de services auto-hébergés, listés dans [/uses](/uses/).
