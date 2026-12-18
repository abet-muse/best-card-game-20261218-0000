// opponent-ai.js — Professor Hoot hunts the branch like a proud oriole:
// he counter-eats with the smallest card that wins (saving his beaks),
// leads low cicadas as bait while a big card waits in his hand, and —
// his tell — stays exposed one link too long when the pot is still
// small. That greed is the window a patient fox counter-eats through.
import { potFor, WIN_SCORE } from "./beak-chain.js";

// Smallest card that counter-eats the exposed top, or null if he must
// let the holder bank. Against a 6+ top he spends his biggest beak:
// no sense saving it while a fat pot walks away.
export function chooseOwlEat(hand, topCard) {
  const winners = hand.filter((c) => c.value > topCard.value)
    .sort((a, b) => a.value - b.value);
  if (!winners.length) return null;
  return topCard.value >= 6 && winners.length > 1
    ? winners[winners.length - 1]
    : winners[0];
}

// Lead: bait with a cicada if a 7–8 waits behind it (the trap), else
// lead his middle card and keep the beaks for counter-eating.
export function chooseOwlLead(hand) {
  const sorted = [...hand].sort((a, b) => a.value - b.value);
  const hasBeak = sorted.some((c) => c.value >= 7);
  if (hasBeak) return sorted[0];
  return sorted[Math.floor(sorted.length / 2)];
}

// Bank or stay? Hoot banks a pot of 6+ (or any pot that wins the game),
// unless his top card is an 8 nobody can counter-eat — then he stays
// for the free exposure point. On a pot of 3 he stays only behind a
// 6+ top or when desperate (behind by 4+): his greed has a tell, but
// it is not suicide. A lone cicada (pot 1) he always dares you with.
export function owlBanks(chainLength, topCard, owlScore, foxScore) {
  const pot = potFor(chainLength);
  if (owlScore + pot >= WIN_SCORE) return true;
  if (pot >= 6) return topCard.value < 8;
  if (pot === 1) return false;
  if (pot === 3) return topCard.value < 6 && foxScore - owlScore < 4;
  return topCard.value < 7;
}

// The telegraph pill: does a bigger beak stir in Hoot's hand?
export function biggerBeakStirs(hand, topCard) {
  return !!topCard && hand.some((c) => c.value > topCard.value);
}

export function owlTaunt(tier) {
  return [
    "Hoot. The branch is mine.",
    "H-HOOT?! Counter-eaten?!",
    "MY GLASSES! THE SHADOW—!",
    "…the third beak… always…",
  ][tier];
}
