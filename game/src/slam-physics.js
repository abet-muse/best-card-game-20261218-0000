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
  // Domino order: the lightest card flies first, each landing card's
  // shockwave knocks the next-heavier one — a visible 1→2→3 chain,
  // not three simultaneous flips.
  const flipped = tableCards.filter((c) => c.value < slammed.value)
    .sort((a, b) => a.value - b.value);
  const survivors = tableCards.filter((c) => c.value >= slammed.value);
  const flipDamage = Math.min(MAX_FLIP_DAMAGE, flipped.length);
  const damage = (winsTrick ? WIN_DAMAGE : 0) + flipDamage;
  // Knockout: a full 3-card domino chain bowls the victim over and they
  // drop their strongest hand card — the gag has a mechanical price,
  // so hunting the third flip is a real decision, not just +1 damage.
  const knockout = flipped.length >= 3;
  return { champion, winsTrick, flipped, survivors, flipDamage, damage, knockout };
}

// DOUBLE SLAM (v4 core-loop change): nobody takes turns. Both duelists
// secretly pick a card and slam at the SAME instant — the two heavy
// cards collide head-on in mid-table. Counter suit fights +4 heavier;
// the lighter card is smashed off the table and the winner's shockwave
// then flips the loser's weaker table cards (resolveSlamChain). A dead
// tie bounces both cards back and both duelists take 1. The decision is
// no longer "which card beats the champion" but "what is he hiding" —
// Hoot telegraphs his suit, never his value, so every pick is a bluff
// read: counter his suit cheap, or spend heavy and eat the counter.
export function resolveDuel(foxCard, owlCard) {
  const foxWeight = effectiveValue(foxCard, owlCard);
  const owlWeight = effectiveValue(owlCard, foxCard);
  const winner = foxWeight > owlWeight ? "fox"
    : owlWeight > foxWeight ? "owl" : "tie";
  return { winner, foxWeight, owlWeight,
           margin: Math.abs(foxWeight - owlWeight) };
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
