[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# TRAITOR ACE

Play your ace. It wakes up his. Dengdeng the lantern fox duels
Professor Hoot trick by trick, but every ace — the 8 of each suit —
**defects after it is played**: it wakes in the other hand one heart
poorer. ♥♥♥ LOYAL wins for you, ♥♥ WAVERING wakes up his at −1, and
♥ TRAITOR flips mid-trick on its third play: the trick belongs to
the other side, whatever was played, and the ace burns. The strongest
card on the table is a hot potato with a countdown you can count.

- 4 aces · 3 hearts · 0 loyalty · first to 18, win a trick +3. You
  start mid-duel, YOU 9 — HOOT 12, Hoot leads LEAF 6 and your STAR
  ace is already in hand: the first click is the whole game
- Three answers to an ace, all priced on screen before you click:
  **REVEAL** (+3 now, but it defects), **SHEATHE** (bury it face-down
  for a safe +2, he gets nothing), or **FAKE ACE** — crown a 6/7 with
  your one crown; win and Hoot recruits a secret 2 he will proudly
  lead later, but if he holds that suit's real ace he exposes you
  for −2, so count the aces you have seen first
- The loyalty ledger tracks every ace in play (owner, hearts, tier),
  every hand card previews its exact consequence (WIN +3 → WAKES HIS
  ♥♥ / ♥ FLIPS! HIS TRICK +3), and Hoot plays the same rules back:
  he sheathes his own ♥ ace, recruits your fake, and only reveals
  aces late to close. Loser leads the next trick — which is exactly
  when your defected ace comes back at you
- Balance simulated over 2,000 games per line: always reveal the ace
  wins 9.7% (you arm him), patient cheap tricks 43%, sheathe-first
  49%, opening fake 39% — no dominant line, and the greedy line is
  punished by the mechanic itself
- Synthesized WebAudio (defection slide, mid-trick flip sting), no
  audio files, no network. Keys: **1–5** play · **F** crown a fake ·
  **M** mute · **R** restart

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
