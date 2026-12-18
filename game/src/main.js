// main.js — SLAM LANTERN state machine:
// idle → windup → slam → reaction(tier) → settle → idle / win / lose.
// One deterministic renderAt(t) drives every slam pose (no CSS animation
// chains), so any frame — including the t=814ms freeze — can be held exact:
// second card flipped to 45°, glasses just leaving the owl's face,
// cause still visibly becoming effect.
import { buildDeck, SUITS, cardLabel } from "./deck.js";
import { resolveSlamChain, comedyTier, SHAKE_PX, REACTION_MS } from "./slam-physics.js";
import { chooseOwlCard, telegraphedSuit, owlTaunt } from "./opponent-ai.js";
import { cardElement, renderPlayerHand, renderOwlHand, renderTableCards,
         renderLife, renderIntent, showBanner, showCombo, hideCombo } from "./table-ui.js";
import { sfx, unlockAudio, toggleMute } from "./juice.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot"); // cover | mid | win | lose (screenshot scenes)

const state = {
  scene: "title", foxLife: 12, owlLife: 10, busy: false,
  deck: [], foxHand: [], owlHand: [], foxTable: [], owlTable: [], turn: 0,
};

// Mid-game opening (first turn is already a decision, never a warm-up):
// the owl has three face-up cards on the table and 10 life; you hold the
// STAR 8 that flips two of them. The 8 across the table shudders, survives.
function newGame(seed = 20261218) {
  state.deck = buildDeck(seed);
  state.foxLife = 12; state.owlLife = 10; state.turn = 0; state.busy = false;
  state.owlTable = [{ suit: "moon", value: 3 }, { suit: "leaf", value: 4 },
                    { suit: "flame", value: 2 }, { suit: "flame", value: 8 }];
  state.foxTable = [{ suit: "moon", value: 5 }];
  state.foxHand = [{ suit: "star", value: 8 }, { suit: "moon", value: 6 },
                   { suit: "leaf", value: 5 }, { suit: "flame", value: 7 },
                   { suit: "star", value: 3 }];
  state.owlHand = state.deck.splice(0, 5);
  state.deck = state.deck.filter((c) =>
    ![...state.owlTable, ...state.foxTable, ...state.foxHand]
      .some((u) => u.suit === c.suit && u.value === c.value));
}

function setBackdrop(name) { $("backdrop").src = `assets/${name}.webp`; }

// Light the two ring nodes in play (attacker suit + the suit it counters)
// so the +4 is verifiable in-frame, not inferred from the outline.
function highlightCounter(attackerSuit) {
  const beaten = SUITS[attackerSuit]?.beats;
  document.querySelectorAll("#counter-ring .ring-node").forEach((n) =>
    n.classList.toggle("active",
      n.dataset.suit === attackerSuit || n.dataset.suit === beaten));
}

function renderAll(focused = -1) {
  $("table-cards").innerHTML = "";
  renderTableCards(state.foxTable, "fox");
  renderTableCards(state.owlTable, "owl");
  renderPlayerHand(state.foxHand, (i) => slamFromHand(i), focused);
  renderOwlHand(state.owlHand.length);
  renderLife(state.foxLife, state.owlLife);
  renderIntent(state.scene === "play"
    ? telegraphedSuit(state.owlHand, state.foxTable, state.owlLife) : null);
}

/* ---------- deterministic slam timeline ---------- */
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const easeIn = (p) => p * p * p;
const easeInOut = (p) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const clamp01 = (p) => Math.max(0, Math.min(1, p));

// anim: {cardEl, fromX, fromY, flipEls:[{el,x,y,dir}], tier, byFox}
function renderAt(t, anim) {
  const { cardEl, flipEls, tier } = anim;
  // windup 0–120ms, flight 120–340ms, impact at 340ms
  if (t < 120) {
    const p = easeOut(t / 120);
    cardEl.style.transform =
      `translateY(${-52 - 34 * p}px) rotate(${-9 * p}deg) scale(${1.14 + 0.08 * p})`;
  } else if (t < 340) {
    const p = (t - 120) / 220;
    const x = anim.fromX + (anim.slamX - anim.fromX) * easeInOut(p);
    const y = anim.fromY + (anim.slamY - anim.fromY) * easeIn(p)
      - Math.sin(p * Math.PI) * 120;
    cardEl.style.left = `${x}px`; cardEl.style.top = `${y}px`;
    cardEl.style.transform =
      `rotate(${-9 + 5 * p}deg) scale(${1.22 + 0.2 * easeOut(p)})`;
  } else {
    const squash = 1 - 0.13 * Math.sin(clamp01((t - 340) / 260) * Math.PI);
    cardEl.style.left = `${anim.slamX}px`; cardEl.style.top = `${anim.slamY}px`;
    cardEl.style.transform = `rotate(-4deg) scale(1.42, ${1.42 * squash})`;
  }
  // shockwave ring + screen shake from the impact frame
  const wave = $("shockwave");
  if (t >= 340 && t < 1030) {
    const p = easeOut((t - 340) / 600), r = 52 + 356 * p;
    wave.style.opacity = String(Math.pow(1 - p, 1.6));
    wave.style.width = `${r * 2}px`; wave.style.height = `${r * 2 * 0.62}px`;
    wave.style.left = `${anim.slamX + 59 - r}px`;
    wave.style.top = `${anim.slamY + 83 - r * 0.62}px`;
  } else wave.style.opacity = "0";
  if (t >= 340 && t < 340 + 200 + tier * 40) {
    const amp = SHAKE_PX[tier] * (1 - (t - 340) / (200 + tier * 40));
    $("world").style.transform =
      `translate(${Math.sin(t * 0.9) * amp}px, ${Math.cos(t * 1.1) * amp * 0.7}px)` +
      ` rotate(${Math.sin(t * 0.7) * amp * 0.045}deg)`;
  } else $("world").style.transform = "";
  // flips stagger 160ms apart, each a 640ms parabolic rotateY flight;
  // at t=814 the second card sits at exactly rotateY 45°.
  flipEls.forEach((f, i) => {
    const start = 400 + i * 160, p = clamp01((t - start) / 640);
    if (p <= 0) return;
    const e = easeInOut(p);
    const x = f.x + f.dir * 190 * e;
    const y = f.y - Math.sin(p * Math.PI) * 104 - 60 * e;
    f.el.style.left = `${x}px`; f.el.style.top = `${y}px`;
    f.el.style.transform =
      `rotate(${f.dir * 200 * e}deg) rotateY(${180 * e}deg) scale(${0.94 + 0.1 * Math.sin(p * Math.PI)})`;
    if (p > 0.55) f.el.classList.add("flipped");
    if (!f.dmgShown && t > start + 90) {
      f.dmgShown = true;
      const d = document.createElement("div");
      d.className = "dmg"; d.textContent = "−1"; f.el.appendChild(d);
    }
  });
}

function burstFeathers(count, x, y) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "feather"; el.textContent = "🪶";
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    $("world").appendChild(el);
    const ang = (i / count) * Math.PI * 2, dist = 130 + (i % 5) * 46;
    el.animate([
      { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist * 0.6 + 150}px)` +
                   ` rotate(${260 + i * 40}deg)`, opacity: 0 },
    ], { duration: 1150, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => el.remove();
  }
}
function burstSparks(x, y) {
  for (let i = 0; i < 14; i++) {
    const el = document.createElement("div");
    el.className = "spark"; el.textContent = "★";
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    $("world").appendChild(el);
    const ang = (i / 14) * Math.PI * 2, dist = 150 + (i % 4) * 70;
    el.animate([
      { transform: "translate(0,0) scale(1.4)", opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist * 0.62}px)` +
                   " rotate(240deg) scale(.4)", opacity: 0 },
    ], { duration: 620, easing: "ease-out" }).onfinish = () => el.remove();
  }
}

/* ---------- one slam, performed then settled ---------- */
function performSlam(card, byFox, done) {
  highlightCounter(card.suit);
  const enemyTable = byFox ? state.owlTable : state.foxTable;
  const chain = resolveSlamChain(card, enemyTable);
  const lifeAfter = (byFox ? state.owlLife : state.foxLife) - chain.damage;
  const tier = comedyTier(chain.flipped.length, lifeAfter <= 0);
  // flying card element
  const cardEl = cardElement(card);
  cardEl.style.zIndex = 40;
  const fromX = byFox ? 581 : 1010, fromY = byFox ? 560 : 170;
  cardEl.style.left = `${fromX}px`; cardEl.style.top = `${fromY}px`;
  $("world").appendChild(cardEl);
  // map flipped cards to their table elements
  const side = byFox ? "owl" : "fox";
  const flipEls = chain.flipped.map((c) => {
    const idx = enemyTable.indexOf(c);
    const el = document.querySelector(
      `#table-cards .card[data-side="${side}"][data-index="${idx}"]`);
    return { el, x: parseFloat(el.style.left), y: parseFloat(el.style.top),
             dir: byFox ? 1 : -1, dmgShown: false };
  });
  const anim = { cardEl, flipEls, tier, fromX, fromY,
                 slamX: byFox ? 492 : 560, slamY: 330 };
  sfx.whoosh();
  const t0 = performance.now();
  let impacted = false;
  (function frame(now) {
    const t = now - t0;
    renderAt(t, anim);
    if (!impacted && t >= 340) {
      impacted = true;
      sfx.slam(tier); burstSparks(anim.slamX + 59, anim.slamY + 83);
      chain.flipped.forEach((_, i) => setTimeout(() => sfx.flip(i), 60 + i * 160));
      if (tier >= 1) setTimeout(() => sfx.startle(), 420);
      if (tier >= 2) setTimeout(() => {
        sfx.featherBurst(); sfx.glassesWhistle(); sfx.bowtieFlutter();
        burstFeathers(tier === 3 ? 22 : 15, byFox ? 1080 : 210, 300);
      }, 560);
      if (tier === 3) setTimeout(() => sfx.spiral(), 980);
      setTimeout(() => { showCombo(chain.damage, chain.flipped.length);
                         showBanner(byFox ? owlTaunt(tier) : "Dengdeng reels!"); }, 950);
    }
    if (t < 1500 + REACTION_MS[tier] * 0.4) requestAnimationFrame(frame);
    else { cardEl.remove(); done(chain, tier); }
  })(t0);
}

function settle(card, byFox, chain) {
  hideCombo(); showBanner("");
  if (byFox) {
    state.owlLife -= chain.damage;
    state.owlTable = chain.survivors;
    state.foxTable.push(card);
    if (state.foxHand.length < 5 && state.deck.length)
      state.foxHand.push(state.deck.pop());
  } else {
    state.foxLife -= chain.damage;
    state.foxTable = chain.survivors;
    state.owlTable.push(card);
    if (state.owlHand.length < 5 && state.deck.length)
      state.owlHand.push(state.deck.pop());
  }
  // table never grows past four face-up cards per side
  state.foxTable = state.foxTable.slice(-4);
  state.owlTable = state.owlTable.slice(-4);
}

function slamFromHand(i) {
  if (state.busy || state.scene !== "play") return;
  unlockAudio(); sfx.click();
  state.busy = true;
  const [card] = state.foxHand.splice(i, 1);
  renderAll();
  performSlam(card, true, (chain) => {
    settle(card, true, chain); renderAll();
    if (state.owlLife <= 0) return endGame(true);
    setTimeout(owlTurn, 650);
  });
}

function owlTurn() {
  const card = chooseOwlCard(state.owlHand, state.foxTable, state.owlLife);
  state.owlHand.splice(state.owlHand.indexOf(card), 1);
  renderAll();
  showBanner(`Prof. Hoot slams ${cardLabel(card)}!`);
  performSlam(card, false, (chain) => {
    settle(card, false, chain); renderAll();
    state.busy = false; state.turn++;
    if (state.foxLife <= 0) endGame(false);
    else if (!state.foxHand.length && !state.deck.length)
      endGame(state.foxLife >= state.owlLife);
  });
}

/* ---------- scenes ---------- */
function showTitle() {
  state.scene = "title"; document.body.dataset.scene = "cover";
  setBackdrop("cover");
  $("game-title").textContent = "SLAM LANTERN";
  $("tagline").textContent =
    "Cards are heavy here. Slam one down — the shockwave flips the owl's weaker cards.";
  $("start-btn").hidden = false; $("again-btn").hidden = true;
  renderAll(0); // STAR 8 hovered: the first decision, already telegraphed
}
function startPlay() {
  unlockAudio(); sfx.click();
  state.scene = "play"; document.body.dataset.scene = "mid";
  setBackdrop("table");
  $("game-title").textContent = "SLAM LANTERN";
  $("tagline").textContent = "Your slam — flip his weak cards, beat his champion.";
  $("start-btn").hidden = true; $("again-btn").hidden = true;
  renderAll(0);
}
function endGame(won) {
  state.scene = won ? "win" : "lose";
  document.body.dataset.scene = state.scene;
  setBackdrop(won ? "win" : "lose");
  $("game-title").textContent = won ? "VICTORY!" : "DEFEATED";
  $("tagline").textContent = won
    ? `Dengdeng ${Math.max(0, state.foxLife)} — 0 Prof. Hoot · glasses: lost, bow tie: on the table`
    : `Dengdeng 0 — ${Math.max(0, state.owlLife)} Prof. Hoot · "Hoot. Rematch?"`;
  $("again-btn").hidden = false; $("start-btn").hidden = true;
  renderAll(); renderIntent(null);
  if (won) { sfx.win(); setTimeout(() => sfx.chime(), 500); } else sfx.lose();
}

/* Screenshot scenes: deterministic poses of the real game. The mid scene
   freezes the opening STAR 8 slam at t=814ms — second flip at 45°,
   feathers out, COMBO not yet landed: cause becoming effect. */
function shotScene(name) {
  newGame();
  if (name === "cover") { showTitle(); return; }
  if (name === "win") { state.foxLife = 7; state.owlLife = 0; endGame(true); return; }
  if (name === "lose") { state.foxLife = 0; state.owlLife = 6; endGame(false); return; }
  // mid
  state.scene = "play"; document.body.dataset.scene = "mid";
  setBackdrop("table");
  $("game-title").textContent = "SLAM LANTERN";
  $("tagline").textContent = "STAR 8 slams — the shockwave flips every weaker card!";
  $("start-btn").hidden = true;
  const card = state.foxHand.shift();
  renderAll(0);
  const chain = resolveSlamChain(card, state.owlTable);
  const cardEl = cardElement(card); cardEl.style.zIndex = 40;
  $("world").appendChild(cardEl);
  const flipEls = chain.flipped.map((c) => {
    const idx = state.owlTable.indexOf(c);
    const el = document.querySelector(
      `#table-cards .card[data-side="owl"][data-index="${idx}"]`);
    return { el, x: parseFloat(el.style.left), y: parseFloat(el.style.top),
             dir: 1, dmgShown: false };
  });
  renderAt(814, { cardEl, flipEls, tier: 2, fromX: 581, fromY: 560,
                  slamX: 492, slamY: 330 });
  // per-source damage callouts: counter +4 on the slammed card,
  // champion −2 on the surviving FLAME 8, −1 on each flipped card
  highlightCounter(card.suit);
  const counterTag = document.createElement("div");
  counterTag.className = "dmg counter"; counterTag.textContent = "COUNTER +4";
  cardEl.appendChild(counterTag);
  const champEl = document.querySelector(
    `#table-cards .card[data-side="owl"][data-index="${state.owlTable.length - 1}"]`);
  const champTag = document.createElement("div");
  champTag.className = "dmg"; champTag.textContent = "−2";
  champEl.appendChild(champTag);
  burstFeathers(9, 1080, 300);
  showCombo(chain.damage, chain.flipped.length);
  showBanner("H-HOOT?! My glasses!");
}

$("start-btn").addEventListener("click", startPlay);
$("again-btn").addEventListener("click", () => { newGame(Date.now() % 100000); startPlay(); });
$("mute-btn").addEventListener("click", (e) => {
  unlockAudio(); e.target.textContent = toggleMute() ? "🔇" : "🔊";
});
addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "5") slamFromHand(Number(e.key) - 1);
  else if (e.key === "m" || e.key === "M") $("mute-btn").click();
  else if (e.key === "Enter" && state.scene === "title") startPlay();
  else if (e.key === "r" || e.key === "R") { newGame(Date.now() % 100000); startPlay(); }
});

newGame();
if (SHOT) shotScene(SHOT); else showTitle();
window.__slamLantern = { state, resolveSlamChain, SUITS };
