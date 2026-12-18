// opponent-ai.js — Professor Hoot plays readable, counterable cards:
// he telegraphs his next suit (the intent pill), prefers countering your
// champion, and spends a heavy card when it flips two or more of yours.
import { SUITS, effectiveValue } from "./deck.js";
import { resolveSlamChain, resolveDuel } from "./slam-physics.js";

export function chooseOwlCard(hand, playerTable, owlLife) {
  let best = hand[0], bestScore = -Infinity;
  for (const card of hand) {
    const chain = resolveSlamChain(card, playerTable);
    let score = chain.damage * 10 + card.value * 0.4;
    if (chain.knockout) score += 25; // strip the fox's best card too
    // Save the 7s and 8s while healthy; spend them when behind.
    if (card.value >= 7 && owlLife > 5 && chain.flipped.length < 2) score -= 6;
    if (chain.damage >= owlLife) score += 40; // never miss lethal pace
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}

// DOUBLE SLAM pick: Hoot must commit blind, like you. He scores each
// card by how often it wins a head-on collision against a typical hand
// (values 3–8, all suits), plus the shockwave it would unleash on your
// table if it wins — and he loves a cheap counter-suit ambush.
export function chooseOwlDuelCard(hand, playerTable, owlLife) {
  const scored = [];
  for (const card of hand) {
    let wins = 0, trials = 0;
    for (const suit of Object.keys(SUITS))
      for (let value = 3; value <= 8; value++) {
        trials++;
        if (resolveDuel({ suit, value }, card).winner === "owl") wins++;
      }
    const chain = resolveSlamChain(card, playerTable);
    let score = (wins / trials) * 30 + chain.damage * 4 + card.value * 0.3;
    if (chain.knockout) score += 10;
    if (card.value >= 7 && owlLife > 5 && wins / trials < 0.75) score -= 5;
    scored.push({ card, score });
  }
  scored.sort((a, b) => b.score - a.score);
  // Hoot is proud, not perfect: while healthy he showboats with his
  // second-best card about a third of the time (deterministic by hand),
  // which is the opening a bluff-reading player punishes.
  const showboat = owlLife > 4 && scored.length > 1 &&
    hand.reduce((s, c) => s + c.value, 0) % 10 < 4;
  return (showboat ? scored[1] : scored[0]).card;
}

// The suit Hoot will slam next, shown half-open so the player can hold a
// counter in reserve — readable opponent, real decision every hand.
export function telegraphedSuit(hand, playerTable, owlLife) {
  const next = chooseOwlDuelCard(hand, playerTable, owlLife);
  return next ? SUITS[next.suit] : null;
}

export function owlTaunt(tier) {
  return [
    "Hoot. Is that all?",
    "H-HOOT?! My glasses!",
    "FEATHERS! EVERYWHERE!",
    "…the room is spinning…",
  ][tier];
}

export { effectiveValue };
