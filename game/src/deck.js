// deck.js — THE THIRD BEAK deck: 32 cards, four suits, values 1–8.
// Every card is a creature on the branch, by value tier:
//   1–3 CICADA (small, edible) · 4–6 MANTIS (hunter) · 7–8 ORIOLE (the beak)
// The tier is the rule: a bigger number eats the exposed winner, and the
// creature grows with the number, so the food chain reads at 320px.
export const SUITS = {
  star:  { glyph: "★", name: "STAR" },
  flame: { glyph: "❋", name: "FLAME" },
  leaf:  { glyph: "✿", name: "LEAF" },
  moon:  { glyph: "☾", name: "MOON" },
};

export function tierOf(value) {
  return value <= 3 ? "CICADA" : value <= 6 ? "MANTIS" : "ORIOLE";
}

// Deterministic shuffle so screenshot scenes and replays agree byte for byte.
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function buildDeck(seed) {
  const cards = [];
  for (const suit of Object.keys(SUITS))
    for (let value = 1; value <= 8; value++) cards.push({ suit, value });
  const rand = seededRandom(seed);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function cardLabel(card) {
  return `${tierOf(card.value)} ${card.value}`;
}
