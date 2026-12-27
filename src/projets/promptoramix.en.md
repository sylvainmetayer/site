---
title: promptoramix
year: 2026
stack:
  - Rust
repo: https://github.com/sylvainmetayer/promptoramix
points:
  - "Alpha-beta search with iterative deepening and a transposition table"
  - "Board stored in a 128-bit integer"
  - "Evaluation by the distance left to connect, weighted by gravity"
  - "Also thinks during the opponent's turn"
  - "A bench of duels against the official AI of the tournament"
---

An AI that plays the board game Linkx in [Marmelab's tournament](https://marmelab.com/linkx/#/classement): rules rewritten from scratch and alpha-beta search.
