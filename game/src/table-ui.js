// table-ui.js — everything the eye reads in three seconds: parchment
// suit cards, two graveyard pits where beaten cards sprout eyes and
// rage pips, and the risen squad — discards with arms, legs and a
// grudge — climbing back onto the table to collect.
import { SUITS } from "./deck.js";
import { SQUAD_SIZE, WIN_SCORE, squadPower, stealFor } from "./graveyard.js";

const $ = (id) => document.getElementById(id);

// Suit emblems are inline SVG — bold silhouettes, identical in every
// browser, readable at 320px.
const EMBLEM_SVG = {
  star: '<svg viewBox="0 0 100 100"><polygon points="50,4 61,38 97,38 68,59 79,93 50,72 21,93 32,59 3,38 39,38" fill="currentColor"/></svg>',
  flame: '<svg viewBox="0 0 100 100"><path d="M50 3 C58 24 82 36 82 62 C82 82 68 95 50 95 C32 95 18 82 18 62 C18 44 32 34 38 20 C42 30 47 34 52 36 C48 24 47 13 50 3 Z" fill="currentColor"/></svg>',
  leaf: '<svg viewBox="0 0 100 100"><path d="M86 8 C40 12 14 38 12 84 C58 80 84 54 86 8 Z" fill="currentColor"/><path d="M20 80 C36 54 56 34 80 18" stroke="#f7ead0" stroke-width="6" fill="none"/></svg>',
  moon: '<svg viewBox="0 0 100 100"><path d="M68 6 C40 14 22 34 22 56 C22 80 42 96 66 96 C52 84 44 70 44 52 C44 32 53 16 68 6 Z" fill="currentColor"/></svg>',
};

// The grudge made visible: angry eyes over the emblem, stick arms with
// claws reaching out of the card, little legs kicking below it. Rage
// pips burn along the bottom edge — count them, that is the steal math.
function faceSVG(rage, risen) {
  const brow = risen ? "M22 30 L42 40 M78 30 L58 40" : "M24 34 L42 38 M76 34 L58 38";
  const pips = Array.from({ length: rage }, (_, i) =>
    `<circle cx="${50 + (i - (rage - 1) / 2) * 15}" cy="90" r="5.5" fill="#ff5a3c" stroke="#6e130d" stroke-width="1.6"/>`).join("");
  return `<svg viewBox="0 0 100 100" class="face">
    <path d="${brow}" stroke="#3a2410" stroke-width="6" stroke-linecap="round"/>
    <circle cx="34" cy="50" r="11" fill="#fffdf4" stroke="#3a2410" stroke-width="3"/>
    <circle cx="66" cy="50" r="11" fill="#fffdf4" stroke="#3a2410" stroke-width="3"/>
    <circle cx="37" cy="52" r="5" fill="#241408"/>
    <circle cx="69" cy="52" r="5" fill="#241408"/>
    <path d="M36 74 Q50 ${risen ? 66 : 70} 64 74" stroke="#3a2410" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${pips}</svg>`;
}
const LIMBS_SVG = `<svg viewBox="0 0 220 260" class="limbs">
  <path d="M52 96 C26 84 12 62 8 38 M8 38 L2 22 M8 38 L18 24 M8 38 L24 34" stroke="#4a2f16" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M168 96 C194 84 208 62 212 38 M212 38 L218 22 M212 38 L202 24 M212 38 L196 34" stroke="#4a2f16" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M82 206 C78 228 68 240 54 248 M54 248 L40 246 M54 248 L46 258" stroke="#4a2f16" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M138 206 C142 228 152 240 166 248 M166 248 L180 246 M166 248 L174 258" stroke="#4a2f16" stroke-width="9" fill="none" stroke-linecap="round"/>
</svg>`;

// mode: "" living card · "back" face-down · "grave" buried (eyes, rage,
// dirt) · "risen" the squad member, limbs out, ready to collect.
export function cardElement(card, mode = "", rage = 0) {
  const el = document.createElement("div");
  if (mode === "back") {
    el.className = "card back";
    el.innerHTML = `<div class="glyph">${EMBLEM_SVG.moon}</div>`;
    return el;
  }
  el.className = `card ${card.suit}${card.value >= 7 ? " rare" : ""}` +
    (mode ? ` ${mode}` : "");
  el.innerHTML = `<div class="num">${card.value}</div>` +
    `<div class="suit-pip">${SUITS[card.suit].glyph}</div>` +
    `<div class="glyph">${EMBLEM_SVG[card.suit]}</div>` +
    `<div class="suit-name">${SUITS[card.suit].name}</div>` +
    (mode ? faceSVG(rage, mode === "risen") : "") +
    (mode === "risen" ? LIMBS_SVG : "");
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
    el.title = `Play ${SUITS[card.suit].name} ${card.value}`;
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
    const el = cardElement(null, "back");
    el.style.right = `${36 + i * 44}px`;
    el.style.transform = `rotate(${(i - (count - 1) / 2) * 7}deg)`;
    el.style.zIndex = 15 + i;
    box.appendChild(el);
  }
}

// The duel on the table: fox left, owl right, VS between. The winner
// glows with its +3; the loser greys and is tagged for burial — the
// exact moment the next revenge is born.
export const DUEL_SLOTS = { fox: { x: 452, y: 296 }, owl: { x: 710, y: 296 } };
export function renderDuel(foxCard, owlCard, winner = null) {
  const box = $("table-cards"); box.innerHTML = "";
  const place = (card, who) => {
    if (!card) return;
    const el = cardElement(card);
    const slot = DUEL_SLOTS[who];
    el.style.left = `${slot.x}px`; el.style.top = `${slot.y}px`;
    el.style.transform = `rotate(${who === "fox" ? -6 : 6}deg) scale(1.12)`;
    el.style.zIndex = 12;
    if (winner === "tie") {
      el.classList.add("beaten");
      const tag = document.createElement("div");
      tag.className = "duel-tag bury"; tag.textContent = "BOTH BURIED ↓";
      el.appendChild(tag);
    } else if (winner === who) {
      el.classList.add("winner");
      const tag = document.createElement("div");
      tag.className = "duel-tag win"; tag.textContent = "WINS +3";
      el.appendChild(tag);
    } else if (winner) {
      el.classList.add("beaten");
      const tag = document.createElement("div");
      tag.className = "duel-tag bury"; tag.textContent = "BURIED ↓ +1 RAGE";
      el.appendChild(tag);
    }
    box.appendChild(el);
  };
  place(foxCard, "fox"); place(owlCard, "owl");
  if (foxCard && owlCard) {
    const vs = document.createElement("div");
    vs.className = "vs-burst"; vs.textContent = "VS";
    vs.style.left = "565px"; vs.style.top = "330px";
    box.appendChild(vs);
  }
}
export function clearDuel() { $("table-cards").innerHTML = ""; }

// A graveyard pit: dirt mound, tombstones, and the buried cards tilted
// in the soil with eyes open. The label counts the squad — 2/3 pulses,
// because the next loss is not a loss, it is a detonation.
export function renderGraveyard(who, grave) {
  const box = $(who === "fox" ? "fox-grave" : "owl-grave");
  box.innerHTML = "";
  box.classList.toggle("armed", grave.length === SQUAD_SIZE - 1);
  const stones = document.createElement("div");
  stones.className = "stones";
  stones.innerHTML = "<i>RIP</i><i>RIP</i><i>RIP</i>";
  box.appendChild(stones);
  const mound = document.createElement("div");
  mound.className = "mound";
  box.appendChild(mound);
  grave.forEach((entry, i) => {
    const el = cardElement(entry.card, "grave", entry.rage);
    el.style.left = `${34 + i * 88}px`;
    el.style.bottom = `${30 + entry.rage * 3}px`;
    el.style.transform =
      `rotate(${-11 + i * 10}deg) scale(${0.52 + entry.rage * 0.045})`;
    el.style.zIndex = 3 + i;
    box.appendChild(el);
  });
  const label = document.createElement("div");
  label.className = "grave-label";
  const name = who === "fox" ? "YOUR GRAVEYARD" : "HOOT'S GRAVEYARD";
  label.textContent = grave.length === SQUAD_SIZE - 1
    ? `${name} ${grave.length}/${SQUAD_SIZE} ⚠`
    : `${name} ${grave.length}/${SQUAD_SIZE}`;
  box.appendChild(label);
}

// The risen squad: three discards at full size, limbs out, lunging.
// Positions are the caller's staging; this builds the creatures.
export function risenSquad(grave) {
  return grave.map((entry) => cardElement(entry.card, "risen", entry.rage));
}

export function renderMeter(foxGrave, owlGrave) {
  const el = $("squad-meter");
  const foxSteal = foxGrave.length ? stealFor(squadPower(foxGrave) + 5) : 0;
  el.textContent = foxGrave.length === SQUAD_SIZE - 1
    ? `YOUR SQUAD ${foxGrave.length}/3 · rises next loss · STEAL ~${foxSteal}`
    : owlGrave.length === SQUAD_SIZE - 1
      ? `HOOT'S SQUAD 2/3 · winning feeds it!`
      : `32 cards · 3 discards rise · first to ${WIN_SCORE}`;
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
  $("revenge-log").innerHTML =
    lines.slice(-3).map((l) => `<div>${l}</div>`).join("");
}

export function showBanner(text) { $("banner").textContent = text; }
export function showCombo(text, x = 372, y = 228) {
  const el = $("combo-badge");
  el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  el.style.opacity = text ? "1" : "0";
}
export function hideCombo() { $("combo-badge").style.opacity = "0"; }
