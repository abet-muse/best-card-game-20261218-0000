// deck.js — 3 DISCARDS RETURN deck: 32 cards, four suits, values 1–8.
// A card is just a card while it lives. Beaten, it goes to its owner's
// graveyard, grows angry little limbs, and waits for two friends.
export const SUITS = {
  star:  { glyph: "★", name: "STAR" },
  flame: { glyph: "❋", name: "FLAME" },
  leaf:  { glyph: "✿", name: "LEAF" },
  moon:  { glyph: "☾", name: "MOON" },
};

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
  return `${SUITS[card.suit].name} ${card.value}`;
}
