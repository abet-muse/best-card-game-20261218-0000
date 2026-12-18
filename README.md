[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# SLAM LANTERN

A card duel where cards are physical heavy objects. Dengdeng the lantern
fox faces Professor Hoot across a tavern table: slam a card down and its
shockwave knocks every weaker face-up enemy card flying in domino order
(1→2→3). Beat his champion for 2 damage, flip up to three more cards for
+1 each — and a full three-card chain is a KNOCKOUT: the victim drops
their strongest hand card while their glasses, bow tie and feathers leave
in proportion to the chain, then sheepishly fly back.

- Four suits read by shape and colour — gold ★ STAR, cyan ☾ MOON,
  green 🍃 LEAF, red 🔥 FLAME — in a counter ring worth +4
  (★ beats 🔥 beats 🍃 beats ☾ beats ★), values 1–8, giant corner numbers
- Mid-game opening: you start at 12 life, Hoot at 10, his weak cards
  already on the table — the first slam is a real decision
- Readable opponent: Hoot telegraphs his next suit, counters your
  champion, and spends heavy cards when they flip two or more
- Comedy is mechanism-driven: flips 1/2/3+ startle him, burst his
  feathers and glasses, then spiral-eye him flat under the lantern
- Deterministic slam timeline (windup, flight, impact, 160ms flip
  stagger), screen shake, shockwave ring, combo badge, life pips
- Fourteen WebAudio-synthesized sounds, no audio files, no network
- Keys: **1–5** slam a card · **M** mute · **R** restart · **Enter** start

## Play locally

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `vendor/makefun-game.ts`
library, byte-deterministic across runs.
