[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/abet-muse/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# LOAN SHARK DECK

Every point you win is borrowed. Dengdeng the lantern fox duels
Professor Hoot trick by trick — but winning a trick does not score,
it takes a **loan from the shark**: win with a small card and borrow
+2 (IOU due in 5 tricks), win mid +3 due 4, win big +5 due 3. The
bigger the win, the bigger the debt and the sooner it comes due.
Losing a trick repays 3 — but feeds Hoot +3. Let an IOU expire and
the shark collects by **bite**: −(IOU+2) points and your best card
eaten. First to 21 takes the table, if the shark lets you keep it.

- 32 cards · 3 fin tiers · first to 21. You start mid-game already
  owing IOU 4 (due 3), YOU 8 · HOOT 9 — the first card is already
  the whole dilemma: borrow deeper, or lose small and repay?
- Debt drives the fin: 0–3 FAR, 4–7 CIRCLING, 8+ JAWS OPEN, where
  the shark adds +1 interest to your oldest IOU every trick. The
  baked scene itself escalates with the tier — distant fin, circling
  fin, then the shark bursts through the table, jaws open. IOU chips
  count down in-frame; due 0 pulses red: BITES NEXT
- Every hand card previews its exact consequence (WIN +5 · IOU due 3
  / LOSE · repay 3), and Hoot's next lead suit is always peekable —
  but Hoot smells blood: when your debt is heavy or an IOU is about
  to expire he leads high, forcing an expensive win or a painful
  repay. STAR>FLAME>LEAF>MOON>STAR counts +4, so a cheap counter-suit
  card is the cheapest loan on the table
- Balance simulated over 8,000 games per line against Hoot's intent
  AI: rhythm play (borrow cheap, repay when debt ≥6 or an IOU hits
  due ≤1) wins 53.5% in ~7.6 tricks; always borrow big wins 39% and
  gets bitten 6.6× a game; never repay wins 3%. Borrowing is power,
  repayment is survival, and the sprint to 21 on a big loan you never
  intend to repay is always on the table
- Synthesized WebAudio (coin borrow, repay chime, bite crunch), no
  audio files, no network. Keys: **1–5** play a card · **M** mute ·
  **R** restart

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
