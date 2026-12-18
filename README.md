[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# 3 DISCARDS RETURN

Every card you beat digs in, grows angry, and comes back with two
friends. Dengdeng the lantern fox and Professor Hoot duel trick by
trick: win a trick for +3 — but the beaten card does **not** disappear.
It buries itself in its owner's graveyard with +1 rage, sprouts eyes,
and grows angrier (+1 rage) after every trick it waits through. The
third discard completes the squad: all three grow arms and legs, climb
back onto the table, surround the player who beat them, and **steal**
points (squad power = values + rage; steal = power/4, up to 7). First
to 21 takes the table — if the discards let them keep it.

- 32 cards · 3 discards rise · first to 21. The opening is already the
  whole dilemma: Hoot leads STAR 6, your graveyard sits at 2/3 — win
  with your 8, or lose your LEAF 1 on purpose and spring the squad?
- Losing is a weapon: sacrifice little cards to charge your graveyard
  while keeping your big cards; winning is a liability: every trick you
  take feeds the enemy squad. At 2/3 the graveyard label pulses red —
  the next loss is a detonation, and both players know it
- Ties bury both cards. The trick loser leads the next trick, plotting.
  Rage pips on every buried card make the coming steal countable
  in-frame; the revenge log keeps the accounting honest
- Hoot knows the graveyard math too: he wins cheap, dumps junk to
  charge his own squad, and his tell is springing his squad one trick
  too eagerly at 2/3 — fat card and all. A steal of 5+ sends his
  glasses and bow tie flying before they sheepishly re-seat themselves
- Balance simulated over 2,000 games per line: mirror AI 46.9%
  first-player, always-win greedy 57.9%, always-sacrifice 57.5% —
  both naive lines live, neither dominates; reading the graveyards
  is the skill. Synthesized WebAudio sounds, no audio files, no network
- Keys: **1–5** play a card · **M** mute · **R** restart · **Enter** start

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
