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
  - "OpenTofu creates the machines and the Pangolin configuration, Ansible installs the hosts and the applications"
  - "Every public application goes through Pangolin: no inbound port open at home"
  - "Secrets are encrypted with SOPS and age"
  - "One backup per application, every night, with Borgmatic"
  - "Architecture choices are written down in ADRs"
---

My homelab as code: Proxmox, OpenTofu, Ansible and Pangolin, with about twenty self-hosted services, listed on [/uses](/en/uses/).
