// opponent-ai.js — Professor Hoot plays readable, counterable cards:
// he telegraphs his next suit (the intent pill), prefers countering your
// champion, and spends a heavy card when it flips two or more of yours.
import { SUITS, effectiveValue } from "./deck.js";
import { resolveSlamChain } from "./slam-physics.js";

export function chooseOwlCard(hand, playerTable, owlLife) {
  let best = hand[0], bestScore = -Infinity;
  for (const card of hand) {
    const chain = resolveSlamChain(card, playerTable);
    let score = chain.damage * 10 + card.value * 0.4;
    // Save the 7s and 8s while healthy; spend them when behind.
    if (card.value >= 7 && owlLife > 5 && chain.flipped.length < 2) score -= 6;
    if (chain.damage >= owlLife) score += 40; // never miss lethal pace
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}

// The suit Hoot will slam next, shown half-open so the player can hold a
// counter in reserve — readable opponent, real decision every hand.
export function telegraphedSuit(hand, playerTable, owlLife) {
  const next = chooseOwlCard(hand, playerTable, owlLife);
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
