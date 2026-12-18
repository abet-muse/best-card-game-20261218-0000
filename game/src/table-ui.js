// table-ui.js — everything the eye reads in three seconds: parchment
// creature cards (cicada / mantis / oriole silhouettes, giant numbers),
// the exposed chain climbing the branch, the growing oriole shadow,
// enamel score plaques, the pot meter and the chain log.
import { SUITS, tierOf } from "./deck.js";
import { potFor, shadowTier, WIN_SCORE } from "./beak-chain.js";

const $ = (id) => document.getElementById(id);

// Creature silhouettes are inline SVG — shape + size, identical in every
// browser, readable at 320px. The creature IS the value tier.
const CREATURE_SVG = {
  CICADA: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="58" rx="17" ry="30" fill="currentColor"/><path d="M38 34 C14 22 8 44 16 72 C24 60 32 52 40 48 Z" fill="currentColor" opacity=".55"/><path d="M62 34 C86 22 92 44 84 72 C76 60 68 52 60 48 Z" fill="currentColor" opacity=".55"/><circle cx="42" cy="30" r="6" fill="currentColor"/><circle cx="58" cy="30" r="6" fill="currentColor"/></svg>',
  MANTIS: '<svg viewBox="0 0 100 100"><polygon points="50,8 66,34 34,34" fill="currentColor"/><circle cx="42" cy="24" r="6" fill="currentColor"/><circle cx="58" cy="24" r="6" fill="currentColor"/><path d="M44 36 L40 92 L52 92 L54 40 Z" fill="currentColor"/><path d="M42 40 C22 34 12 18 16 4 C28 16 38 24 46 28 Z" fill="currentColor"/><path d="M56 40 C76 34 86 18 82 4 C70 16 60 24 52 28 Z" fill="currentColor"/><path d="M42 66 L18 88 L24 94 L44 78 Z M54 66 L78 88 L72 94 L52 78 Z" fill="currentColor" opacity=".7"/></svg>',
  ORIOLE: '<svg viewBox="0 0 100 100"><path d="M14 66 C10 40 30 16 56 12 L92 22 L62 34 C74 48 70 68 54 78 L66 96 L40 84 C24 84 16 78 14 66 Z" fill="currentColor"/><circle cx="56" cy="26" r="5" fill="#f7ead0"/><path d="M30 44 C44 36 58 40 62 54 C50 62 34 58 30 44 Z" fill="currentColor" opacity=".45"/></svg>',
};

export function cardElement(card, faceDown = false) {
  const el = document.createElement("div");
  if (faceDown) {
    el.className = "card back";
    el.innerHTML = `<div class="glyph">${CREATURE_SVG.ORIOLE}</div>`;
    return el;
  }
  const tier = tierOf(card.value);
  el.className = `card ${card.suit} tier-${tier.toLowerCase()}${card.value >= 7 ? " rare" : ""}`;
  el.innerHTML = `<div class="num">${card.value}</div>` +
    `<div class="suit-pip">${SUITS[card.suit].glyph}</div>` +
    `<div class="glyph">${CREATURE_SVG[tier]}</div>` +
    `<div class="suit-name">${tier}</div>`;
  el.dataset.suit = card.suit; el.dataset.value = card.value;
  return el;
}

// Fan a hand along the bottom edge; hover lift + tilt lives in CSS/main.
export function renderPlayerHand(hand, onPlay, focused = -1) {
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
    el.title = `Play ${tierOf(card.value)} ${card.value}`;
    el.addEventListener("click", () => onPlay(i));
    el.addEventListener("mouseenter", () => {
      el.style.transform =
        `translateY(-52px) rotate(${(i - mid) * 2}deg) scale(1.14)`;
    });
    el.addEventListener("mouseleave", () => renderPlayerHand(hand, onPlay, focused));
    box.appendChild(el);
  });
}

// The owl's hand: face-down fan — you see how many cards, never values.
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

// The exposed chain climbing the branch: eaten cards grey and tilt under
// their eater, each link numbered, the top card glowing EXPOSED with its
// holder's name. Bigger and higher with every link — greed made visible.
export function chainSlot(i, total) {
  const startX = 640 - ((total - 1) * 118) / 2 - 59;
  return { x: startX + i * 118, y: 356 - i * 44, scale: 0.92 + i * 0.17 };
}
export function renderChain(chain) {
  const box = $("table-cards"); box.innerHTML = "";
  chain.forEach((link, i) => {
    const el = cardElement(link.card);
    const slot = chainSlot(i, chain.length);
    const top = i === chain.length - 1;
    el.style.left = `${slot.x}px`;
    el.style.top = `${slot.y}px`;
    el.style.transform = `rotate(${-7 + i * 5}deg) scale(${slot.scale})`;
    el.style.zIndex = 12 + i;
    el.dataset.index = i;
    if (!top) el.classList.add("eaten");
    const badge = document.createElement("div");
    badge.className = "chain-badge"; badge.textContent = String(i + 1);
    el.appendChild(badge);
    if (top) {
      el.classList.add("exposed");
      const tag = document.createElement("div");
      tag.className = "exposed-tag";
      tag.textContent = link.by === "fox" ? "EXPOSED · DENGDENG" : "EXPOSED · HOOT";
      el.appendChild(tag);
    }
    box.appendChild(el);
  });
  renderShadow(chain.length);
  renderPot(chain.length);
}

// The oriole shadow: one silhouette, three countable sizes. It is the
// price of staying — chain 1 a hint, chain 3 pressing on the winner.
export function renderShadow(chainLength) {
  const el = $("beak-shadow");
  const tier = shadowTier(chainLength);
  el.dataset.tier = String(tier);
  el.style.opacity = chainLength ? String(0.52 + tier * 0.14) : "0";
  const w = [0, 330, 540, 780][tier];
  el.style.width = `${w}px`;
  el.style.left = `${640 - w / 2 + 60}px`;
  el.style.top = `${150 - tier * 34}px`;
}

export function renderPot(chainLength) {
  const el = $("pot-meter");
  if (!chainLength) {
    el.textContent = `POT 0 · first to bank ${WIN_SCORE}`;
    return;
  }
  el.textContent = `POT ${potFor(chainLength)} · CHAIN ×${chainLength}`;
}

export function renderScore(foxScore, owlScore) {
  $("fox-hp").textContent = foxScore;
  $("owl-hp").textContent = owlScore;
  const pips = (id, score) => {
    $(id).innerHTML = Array.from({ length: WIN_SCORE },
      (_, i) => `<i class="${i < score ? "" : "off"}"></i>`).join("");
  };
  pips("fox-pips", foxScore); pips("owl-pips", owlScore);
}

export function renderIntent(text) {
  const el = $("intent");
  el.textContent = text || "";
  el.style.display = text ? "" : "none";
}

export function renderLog(lines) {
  $("chain-log").innerHTML =
    lines.slice(-3).map((l) => `<div>${l}</div>`).join("");
}

export function showBanner(text) { $("banner").textContent = text; }
export function showCombo(text) {
  const el = $("combo-badge");
  el.textContent = text;
  el.style.left = "372px"; el.style.top = "228px";
  el.style.opacity = text ? "1" : "0";
}
export function hideCombo() { $("combo-badge").style.opacity = "0"; }
