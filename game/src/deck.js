// deck.js — the 32-card tavern deck: four suits, values 1–8, one counter ring.
// Suits read by shape + colour at thumbnail size, never by text alone:
// gold star, cyan moon, green leaf, red flame.
export const SUITS = {
  star:  { glyph: "★", name: "STAR",  beats: "flame" },
  flame: { glyph: "❋", name: "FLAME", beats: "leaf" },
  leaf:  { glyph: "✿", name: "LEAF",  beats: "moon" },
  moon:  { glyph: "☾", name: "MOON",  beats: "star" },
};
export const COUNTER_BONUS = 4; // a countering suit fights four points heavier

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

// Effective fighting weight of `card` against the champion it challenges.
export function effectiveValue(card, champion) {
  const counter = champion && SUITS[card.suit].beats === champion.suit;
  return card.value + (counter ? COUNTER_BONUS : 0);
}

export function cardLabel(card) {
  return `${SUITS[card.suit].name} ${card.value}`;
}
