[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# THE THIRD BEAK

The mantis catches the cicada — but the winner stays on the branch.
Dengdeng the lantern fox and Professor Hoot duel over one exposed card:
win a trick and your card does **not** come home. It stays face-up on
the branch, EXPOSED, holding the whole pot, while the oriole's shadow
grows over the table. Your opponent may counter-eat it with any bigger
card and steal the pot entire, growing the chain — pot 1 → 3 → 6 → 10,
shadow small → covering → pressing down on the winner. After every eat
the holder chooses: **BANK** the pot safely, or **STAY EXPOSED** and
dare a bigger beak. If nobody counter-eats, the holder banks pot+1, the
exposure bonus. First to bank 21 takes the branch.

- 32 cards · 3 beaks deep · first to bank 21: values 1–3 are CICADAs,
  4–6 MANTISes, 7–8 ORIOLEs — the creature grows with the number, so
  the food chain (3 eaten by 5, 5 eaten by 7) reads at thumbnail size
- Greed is the engine: leading a cicada while an oriole waits in your
  hand is a trap; leading an 8 is safe and boring; staying exposed on
  a pot of 6 risks all of it for 10
- Hoot hunts like a proud oriole: counter-eats with his smallest
  winning card, baits with cicadas, and stays exposed one link too
  long on a small pot — his greed is your window. The intent pill
  warns when a bigger beak stirs in his hand
- Comedy is mechanism-driven: the shadow's size is the chain length,
  and a chain-3 counter-eat sends the victim's glasses and bow tie
  flying before they sheepishly re-seat themselves
- Chain log, pot meter and score pips keep every point verifiable
  in-frame; fourteen-plus WebAudio-synthesized sounds, no audio files,
  no network
- Keys: **1–5** play a card · **B** bank · **S** stay exposed ·
  **P** let him bank · **M** mute · **R** restart · **Enter** start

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
