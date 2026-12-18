// beak-chain.js — the twist, resolved in pure functions:
// THE WINNER STAYS ON THE BRANCH. Winning a trick does not bank the pot;
// the winning card stays face-up and EXPOSED. The opponent may counter-eat
// it with any bigger card and steal the whole pot, growing the chain —
// and the oriole's shadow over the table grows with every link. After
// every eat the holder chooses: BANK the pot now, or STAY EXPOSED and
// dare a bigger beak. If nobody counter-eats, the holder banks pot+1:
// the exposure bonus. Greed feeds the pot and the shadow alike.

export const WIN_SCORE = 21; // first to bank 21 points takes the branch

// Pot by chain length: 1, 3, 6, 10, 15… each link adds its own number,
// so the third beak is worth triple the first — and risks all of it.
export function potFor(chainLength) {
  return (chainLength * (chainLength + 1)) / 2;
}

// A card counter-eats the exposed top card only if strictly bigger.
// Equal numbers stare at each other; the beak ignores them.
export function canEat(card, topCard) {
  return !topCard || card.value > topCard.value;
}

// Shadow tier = chain length, capped: 1 a hint, 2 covering the table,
// 3+ the giant oriole silhouette pressing down on the winner.
export function shadowTier(chainLength) {
  return Math.min(3, chainLength);
}

// Comedy tier for the victim's face, locked at the counter-eat:
// chain 2 startles, chain 3+ sends the glasses flying.
export function comedyTier(chainLength, lethal) {
  if (lethal || chainLength >= 3) return 3;
  return Math.max(0, chainLength - 1);
}

export const SHAKE_PX = [2, 4, 7, 10];
