// table-ui.js — everything the eye reads in three seconds: parchment cards
// with one huge suit glyph and a giant corner number, enamel life plaques,
// the owl's fanned hand, and the telegraphed-intent pill.
import { SUITS } from "./deck.js";

const $ = (id) => document.getElementById(id);

// Suit glyphs are inline SVG silhouettes — shape + colour, identical in
// every browser, readable at 320px (emoji fonts render leaf/flame unevenly).
const GLYPH_SVG = {
  star: '<svg viewBox="0 0 100 100"><polygon points="50,4 62,38 98,38 69,59 80,94 50,72 20,94 31,59 2,38 38,38" fill="currentColor"/></svg>',
  moon: '<svg viewBox="0 0 100 100"><path d="M68 6 A46 46 0 1 0 68 94 A36 36 0 1 1 68 6 Z" fill="currentColor"/></svg>',
  leaf: '<svg viewBox="0 0 100 100"><path d="M88 10 C40 14 14 40 12 88 C60 86 86 58 88 10 Z" fill="currentColor"/><path d="M18 82 C36 58 58 36 82 18" stroke="rgba(0,0,0,.35)" stroke-width="5" fill="none"/></svg>',
  flame: '<svg viewBox="0 0 100 100"><path d="M50 2 C58 26 84 38 84 66 A34 34 0 1 1 16 66 C16 46 30 38 36 22 C42 34 48 38 52 38 C48 26 48 12 50 2 Z" fill="currentColor"/></svg>',
};

export function cardElement(card, faceDown = false) {
  const el = document.createElement("div");
  if (faceDown) {
    el.className = "card back";
    el.innerHTML = `<div class="glyph">${GLYPH_SVG.star}</div>`;
    return el;
  }
  el.className = `card ${card.suit}${card.value >= 7 ? " rare" : ""}`;
  el.innerHTML = `<div class="num">${card.value}</div>` +
    `<div class="glyph">${GLYPH_SVG[card.suit]}</div>` +
    `<div class="suit-name">${SUITS[card.suit].name}</div>`;
  el.dataset.suit = card.suit; el.dataset.value = card.value;
  return el;
}

// Fan a hand along the bottom edge; hover lift + tilt lives in CSS/main.
export function renderPlayerHand(hand, onSlam, focused = -1) {
  const box = $("player-hand"); box.innerHTML = "";
  const n = hand.length, mid = (n - 1) / 2;
  hand.forEach((card, i) => {
    const el = cardElement(card);
    const x = 640 + (i - mid) * 128 - 59;
    const lift = i === focused ? 52 : 0;
    el.style.left = `${x}px`;
    el.style.transform =
      `translateY(${-lift + Math.abs(i - mid) * 10}px) rotate(${(i - mid) * 5}deg)` +
      (i === focused ? " scale(1.14)" : "");
    el.style.zIndex = 20 + i;
    el.title = `Slam ${SUITS[card.suit].name} ${card.value}`;
    el.addEventListener("click", () => onSlam(i));
    el.addEventListener("mouseenter", () => {
      el.style.transform =
        `translateY(-52px) rotate(${(i - mid) * 2}deg) scale(1.14)`;
    });
    el.addEventListener("mouseleave", () => renderPlayerHand(hand, onSlam, focused));
    box.appendChild(el);
  });
}

// The owl's hand: face-down fan, half-open intent — you see how many cards
// and which suit comes next, never the exact values.
export function renderOwlHand(count) {
  const box = $("owl-hand"); box.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const el = cardElement(null, true);
    el.style.right = `${36 + i * 44}px`;
    el.style.transform = `rotate(${(i - (count - 1) / 2) * 7}deg)`;
    el.style.zIndex = 15 + i;
    box.appendChild(el);
  }
}

// Face-up cards already slammed onto the table, champion nearest centre.
export function renderTableCards(cards, side) {
  const box = $("table-cards");
  cards.forEach((card, i) => {
    const el = cardElement(card);
    const baseX = side === "owl" ? 726 : 300;
    el.style.left = `${baseX + i * 118}px`;
    el.style.top = `${392 - (i === cards.length - 1 ? 26 : 0)}px`;
    el.style.transform = `rotate(${(i - 1) * 4}deg) scale(${i === cards.length - 1 ? 1.06 : 0.94})`;
    el.style.zIndex = 12 + i;
    el.dataset.side = side; el.dataset.index = i;
    box.appendChild(el);
  });
}

export function renderLife(foxLife, owlLife) {
  $("fox-hp").textContent = Math.max(0, foxLife);
  $("owl-hp").textContent = Math.max(0, owlLife);
  const pips = (id, life, max) => {
    $(id).innerHTML = Array.from({ length: max },
      (_, i) => `<i class="${i < life ? "" : "off"}"></i>`).join("");
  };
  pips("fox-pips", foxLife, 12); pips("owl-pips", owlLife, 10);
}

export function renderIntent(suit) {
  const el = $("intent");
  el.textContent = suit ? `next: ${suit.glyph} ${suit.name}` : "";
  el.style.display = suit ? "" : "none";
}

export function showBanner(text) { $("banner").textContent = text; }

export function showCombo(damage, flips) {
  const el = $("combo-badge");
  el.textContent = flips >= 3
    ? `COMBO ×${damage} · KNOCKOUT!`
    : flips > 0 ? `COMBO ×${damage} DAMAGE!` : `${damage} DAMAGE`;
  // left of the owl's face — the gag stays unoccluded (v2 lesson)
  el.style.left = "512px"; el.style.top = "234px";
  el.style.opacity = "1";
}
export function hideCombo() { $("combo-badge").style.opacity = "0"; }
