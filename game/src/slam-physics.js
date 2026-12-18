// slam-physics.js — the weird twist, resolved in one pure function:
// cards are physical heavy objects. Slamming one sends a shockwave across
// the table that knocks every weaker face-up enemy card flying (flipped,
// out of the fight). Comedy tier is locked here, at impact, from the flip
// count — animation only performs the verdict, never re-judges it.
import { effectiveValue } from "./deck.js";

export const WIN_DAMAGE = 2;   // beating the champion costs them 2 life
export const MAX_FLIP_DAMAGE = 3;

// tableCards: enemy cards already face-up on the table (champion last).
// Returns everything the renderer and the owl's face need to perform.
export function resolveSlamChain(slammed, tableCards) {
  const champion = tableCards[tableCards.length - 1] || null;
  const winsTrick = !champion ||
    effectiveValue(slammed, champion) > effectiveValue(champion, slammed);
  // The shockwave flips every enemy table card strictly lighter than the
  // slammed card's raw value; an equal-weight card shudders and survives —
  // that survivor is how the rule reads in a screenshot.
  const flipped = tableCards.filter((c) => c.value < slammed.value);
  const survivors = tableCards.filter((c) => c.value >= slammed.value);
  const flipDamage = Math.min(MAX_FLIP_DAMAGE, flipped.length);
  const damage = (winsTrick ? WIN_DAMAGE : 0) + flipDamage;
  return { champion, winsTrick, flipped, survivors, flipDamage, damage };
}

// 0 = smug hum, 1 = startled (glasses tilt), 2 = feathers + glasses fly,
// 3 = spiral-eyed collapse. Lethal always plays the full collapse.
export function comedyTier(flips, lethal) {
  if (lethal || flips >= 3) return 3;
  return flips; // 0, 1 or 2
}

// Screen-shake amplitude per tier (px) — tier 3 ends in a 120ms stillness
// so the laugh lands.
export const SHAKE_PX = [2, 4, 7, 10];
export const REACTION_MS = [450, 700, 1100, 1600];
