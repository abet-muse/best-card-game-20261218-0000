[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# SLAM LANTERN

A card duel where cards are physical heavy objects — and nobody takes
turns. Dengdeng the lantern fox and Professor Hoot secretly pick a card
and DOUBLE SLAM at the same instant: the two heavy cards collide head-on
in mid-table, counter suit fighting +4 heavier. The lighter card is
smashed off the table; the winner's shockwave knocks every weaker
face-up enemy card flying in domino order (1→2→3), +1 damage each — and
a full three-card chain is a KNOCKOUT: the victim drops their strongest
hand card while their glasses, bow tie and feathers leave in proportion
to the chain, then sheepishly fly back. Hoot telegraphs his suit, never
his value, so every pick is a bluff read: counter him cheap, or spend
heavy and eat the counter.

- Four suits read by shape and colour — gold ★ STAR, cyan ☾ MOON,
  green 🍃 LEAF, red 🔥 FLAME — in a counter ring worth +4
  (★ beats 🔥 beats 🍃 beats ☾ beats ★), values 1–8, giant corner numbers
- Mid-game opening: you start at 12 life, Hoot at 10, his weak cards
  already on the table — the first slam is a real decision
- Simultaneous bluffing: Hoot telegraphs his suit but hides his value,
  commits blind like you, and showboats with his second-best card while
  healthy — the opening a good read punishes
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
