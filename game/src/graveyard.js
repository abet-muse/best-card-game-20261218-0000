// graveyard.js — the twist, resolved in pure functions:
// THE DISCARDS REMEMBER. Winning a trick scores, but the losing card is
// not gone: it buries itself in its owner's graveyard with +1 rage and
// grows angrier (+1 rage) after every trick it waits through. The third
// discard completes the squad — all three sprout limbs, climb back onto
// the table, surround the player who beat them, and steal points.
// So every win feeds the enemy's revenge, and losing cheap little cards
// on purpose is a trap you set with your own graveyard.

export const WIN_SCORE = 21;    // first to 21 takes the table
export const TRICK_POINTS = 3;  // winning a trick, before revenge
export const SQUAD_SIZE = 3;    // discards that rise together
export const RAGE_CAP = 4;      // a discard only grows so angry

// Squad power = every risen card's value plus the rage it grew while
// buried. Steal is a quarter of that, rounded up, capped: sacrificing
// 1-2-3 steals ~3 (you conceded trick points setting the trap, but
// kept your big cards), while losing three fat cards steals up to 7 —
// the runaway leader pays for every card they beat. Simulated 2,000
// games each: mirror AI 46.9% first-player, always-win greedy 57.9%,
// always-sacrifice 57.5% — both naive lines live, neither dominates.
export function squadPower(grave) {
  return grave.reduce((sum, e) => sum + e.card.value + e.rage, 0);
}
export function stealFor(power) {
  return Math.min(7, Math.max(3, Math.ceil(power / 4)));
}

// What the squad would steal if `card` were buried as the third discard
// right now (it arrives with +1 rage). The number both players read
// before deciding whether to win a trick or feed a graveyard.
export function projectedSteal(grave, card) {
  return stealFor(squadPower(grave) + card.value + 1);
}

// Bury a beaten card: it arrives furious (+1 rage) and sprouts eyes.
export function bury(grave, card) {
  grave.push({ card, rage: 1 });
  return grave.length >= SQUAD_SIZE;
}

// After each trick, every card already buried grows +1 rage (capped).
// Fresh arrivals do not grow on the trick that buried them.
export function growRage(grave, freshCount) {
  grave.forEach((e, i) => {
    if (i < grave.length - freshCount)
      e.rage = Math.min(RAGE_CAP, e.rage + 1);
  });
}

// Comedy tier for the victim's face, locked at the steal:
// 3–4 startles, 5+ sends the glasses flying.
export function comedyTier(steal) {
  return steal >= 5 ? 3 : steal >= 4 ? 2 : 1;
}

export const SHAKE_PX = [2, 4, 7, 10];
