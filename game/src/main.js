// main.js — SLAM LANTERN state machine:
// idle → windup → slam → reaction(tier) → settle → idle / win / lose.
// One deterministic renderAt(t) drives every slam pose (no CSS animation
// chains), so any frame — including the t=814ms freeze — can be held exact:
// second card flipped to 45°, glasses just leaving the owl's face,
// cause still visibly becoming effect.
import { buildDeck, SUITS, cardLabel } from "./deck.js";
import { resolveSlamChain, resolveDuel, comedyTier, SHAKE_PX, REACTION_MS } from "./slam-physics.js";
import { chooseOwlDuelCard, telegraphedSuit, owlTaunt } from "./opponent-ai.js";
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
      // domino order badge: 1→2→3, the chain reads left-to-right
      const b = document.createElement("div");
      b.className = "chain-badge"; b.textContent = String(i + 1);
      f.el.appendChild(b);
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
// The comedy props are real objects now: brass glasses and the bow tie
// leave the victim's face on a tier-2+ chain, arc across the table, land
// with a ding — then fly back and re-seat themselves before the next
// hand (the second gag). SVG, not emoji, so they read at 320px.
const PROP_SVG = {
  glasses: '<svg viewBox="0 0 120 44"><circle cx="30" cy="24" r="17" fill="none" stroke="#e8b64c" stroke-width="5"/><circle cx="90" cy="24" r="17" fill="none" stroke="#e8b64c" stroke-width="5"/><path d="M47 20 Q60 10 73 20 M13 18 L2 8 M107 18 L118 8" stroke="#e8b64c" stroke-width="5" fill="none"/></svg>',
  bowtie: '<svg viewBox="0 0 110 56"><polygon points="55,28 6,6 6,50" fill="#a4231a" stroke="#ffd76a" stroke-width="3"/><polygon points="55,28 104,6 104,50" fill="#a4231a" stroke="#ffd76a" stroke-width="3"/><circle cx="55" cy="28" r="10" fill="#6e130d" stroke="#ffd76a" stroke-width="3"/></svg>',
};
function launchProps(byFox, tier) {
  if (tier < 2) return;
  const faceX = byFox ? 1035 : 215, faceY = 292;
  const dir = byFox ? 1 : -1;
  [["glasses", 118, -150, -190, 540], ["bowtie", 96, -110, 120, -720]]
    .forEach(([kind, w, dx, dy, spin], i) => {
      const el = document.createElement("div");
      el.className = `prop ${kind}`; el.innerHTML = PROP_SVG[kind];
      el.style.width = `${w}px`;
      el.style.left = `${faceX - w / 2}px`; el.style.top = `${faceY + i * 58}px`;
      $("world").appendChild(el);
      const out = el.animate([
        { transform: "translate(0,0) rotate(0deg)" },
        { transform: `translate(${dir * dx * 0.55}px, ${dy}px) rotate(${spin * 0.55}deg)`, offset: 0.55 },
        { transform: `translate(${dir * dx}px, ${dy + 230}px) rotate(${spin}deg)` },
      ], { duration: 780, delay: i * 90, easing: "cubic-bezier(.25,.6,.4,1)", fill: "forwards" });
      out.onfinish = () => {
        if (kind === "glasses") sfx.glassesDing();
        // props sheepishly fly home before the next slam
        el.animate([
          { transform: `translate(${dir * dx}px, ${dy + 230}px) rotate(${spin}deg)` },
          { transform: "translate(0,0) rotate(0deg)" },
        ], { duration: 420, delay: 650, easing: "ease-in-out", fill: "forwards" })
          .onfinish = () => el.remove();
      };
    });
}
// Frozen mid-flight pose for the screenshot scene: glasses just leaving
// the face, bow tie already spinning away — cause becoming effect.
function freezeProps() {
  [["glasses", 118, 952, 196, -38], ["bowtie", 96, 1136, 228, 64]]
    .forEach(([kind, w, x, y, rot]) => {
      const el = document.createElement("div");
      el.className = `prop ${kind}`; el.innerHTML = PROP_SVG[kind];
      el.style.width = `${w}px`; el.style.left = `${x}px`; el.style.top = `${y}px`;
      el.style.transform = `rotate(${rot}deg)`;
      $("world").appendChild(el);
    });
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

function settle(card, byFox, chain) {
  hideCombo(); showBanner("");
  // Knockout drop: a 3-card domino chain bowls the victim over and
  // their strongest hand card hits the floor, out of the game.
  if (chain.knockout) {
    const victimHand = byFox ? state.owlHand : state.foxHand;
    if (victimHand.length) {
      const strongest = victimHand.reduce((a, c) => c.value > a.value ? c : a);
      victimHand.splice(victimHand.indexOf(strongest), 1);
      showBanner(byFox
        ? `KNOCKOUT! Hoot drops ${cardLabel(strongest)}!`
        : `KNOCKOUT! Dengdeng drops ${cardLabel(strongest)}!`);
    }
  }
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

/* ---------- DOUBLE SLAM: both cards fly, collide, one is smashed ---------- */
// Deterministic duel timeline: both cards wind up face-down-ish, launch
// at t=120 from opposite corners, collide head-on at t=340 (VS burst,
// shake, sparks), the lighter card spins off toward its owner while the
// winner's shockwave domino-flips the loser's weaker table cards.
function performDuel(foxCard, owlCard, done) {
  const duel = resolveDuel(foxCard, owlCard);
  const foxWins = duel.winner === "fox";
  const winnerCard = foxWins ? foxCard : owlCard;
  const loserTable = foxWins ? state.owlTable : state.foxTable;
  const chain = duel.winner === "tie"
    ? { flipped: [], survivors: loserTable, damage: 0, knockout: false }
    : resolveSlamChain(winnerCard, loserTable);
  const lifeAfter = (foxWins ? state.owlLife : state.foxLife) - chain.damage;
  const tier = comedyTier(chain.flipped.length, lifeAfter <= 0);
  highlightCounter(winnerCard.suit);
  const foxEl = cardElement(foxCard); foxEl.classList.add("duel-card");
  const owlEl = cardElement(owlCard); owlEl.classList.add("duel-card");
  $("world").append(foxEl, owlEl);
  const vs = document.createElement("div");
  vs.className = "vs-burst"; vs.textContent = "VS!";
  vs.style.left = "565px"; vs.style.top = "300px"; vs.style.opacity = "0";
  $("world").appendChild(vs);
  const side = foxWins ? "owl" : "fox";
  const flipEls = chain.flipped.map((c) => {
    const idx = loserTable.indexOf(c);
    const el = document.querySelector(
      `#table-cards .card[data-side="${side}"][data-index="${idx}"]`);
    return { el, x: parseFloat(el.style.left), y: parseFloat(el.style.top),
             dir: foxWins ? 1 : -1, dmgShown: false };
  });
  const anim = { cardEl: foxWins ? foxEl : owlEl, flipEls, tier,
                 fromX: 581, fromY: 560, slamX: foxWins ? 452 : 640, slamY: 318 };
  sfx.whoosh();
  const t0 = performance.now();
  let impacted = false;
  (function frame(now) {
    const t = now - t0;
    // both cards converge on the collision point (640, 400)
    const p = clamp01((t - 120) / 220), e = easeIn(p);
    const fx = 420 + (452 - 420) * e, fy = 560 + (318 - 560) * e
      - Math.sin(p * Math.PI) * 90;
    const ox = 980 + (640 - 980) * e, oy = 150 + (318 - 150) * e
      - Math.sin(p * Math.PI) * 60;
    if (t < 340) {
      foxEl.style.left = `${fx}px`; foxEl.style.top = `${fy}px`;
      foxEl.style.transform = `rotate(${-14 + 6 * p}deg) scale(${1.15 + 0.35 * p})`;
      owlEl.style.left = `${ox}px`; owlEl.style.top = `${oy}px`;
      owlEl.style.transform = `rotate(${14 - 6 * p}deg) scale(${1.15 + 0.35 * p})`;
    } else {
      // winner holds the centre, loser is smashed back toward its owner
      const q = clamp01((t - 340) / 620), qe = easeOut(q);
      const winEl = foxWins ? foxEl : owlEl, loseEl = foxWins ? owlEl : foxEl;
      winEl.style.left = `${foxWins ? 452 : 640}px`;
      winEl.style.top = "318px";
      winEl.style.transform =
        `rotate(${foxWins ? -8 : 8}deg) scale(1.5, ${1.5 * (1 - 0.1 * Math.sin(clamp01((t - 340) / 260) * Math.PI))})`;
      const lx = (foxWins ? 640 : 452) + (foxWins ? 330 : -330) * qe;
      const ly = 318 - Math.sin(q * Math.PI) * 150 + 190 * qe;
      loseEl.style.left = `${lx}px`; loseEl.style.top = `${ly}px`;
      loseEl.style.transform =
        `rotate(${(foxWins ? 1 : -1) * (8 + 300 * qe)}deg) scale(${1.5 - 0.55 * qe})`;
      loseEl.style.opacity = String(1 - 0.45 * qe);
      vs.style.opacity = String(clamp01((t - 340) / 90) * (1 - clamp01((t - 1050) / 400)));
      vs.style.transform = `rotate(-8deg) scale(${0.6 + 0.55 * easeOut(clamp01((t - 340) / 220))})`;
      // winner shockwave + domino flips reuse the slam renderer poses
      renderAt(Math.max(340, t), anim);
      winEl.style.left = `${foxWins ? 452 : 640}px`; // renderAt moved it; hold centre
      winEl.style.top = "318px";
    }
    if (!impacted && t >= 340) {
      impacted = true;
      sfx.slam(Math.max(tier, 2)); burstSparks(640, 400);
      chain.flipped.forEach((_, i) => setTimeout(() => sfx.flip(i), 60 + i * 160));
      if (tier >= 1) setTimeout(() => sfx.startle(), 420);
      if (tier >= 2) setTimeout(() => {
        sfx.featherBurst(); sfx.glassesWhistle(); sfx.bowtieFlutter();
        burstFeathers(tier === 3 ? 22 : 15, foxWins ? 1080 : 210, 300);
        launchProps(foxWins, tier);
      }, 560);
      if (tier === 3) setTimeout(() => { sfx.spiral(); sfx.seatThud(); }, 980);
      setTimeout(() => {
        if (duel.winner === "tie") showBanner("DEAD TIE — both cards bounce back!");
        else {
          showCombo(chain.damage, chain.flipped.length);
          showBanner(foxWins ? owlTaunt(tier) : "Dengdeng reels!");
        }
      }, 950);
    }
    if (t < 1600 + REACTION_MS[tier] * 0.4) requestAnimationFrame(frame);
    else { foxEl.remove(); owlEl.remove(); vs.remove(); done(duel, chain, tier); }
  })(t0);
}

function slamFromHand(i) {
  if (state.busy || state.scene !== "play") return;
  unlockAudio(); sfx.click();
  state.busy = true;
  const [foxCard] = state.foxHand.splice(i, 1);
  // Hoot committed blind at the same instant — suit telegraphed, value hidden
  const owlCard = chooseOwlDuelCard(state.owlHand, state.foxTable, state.owlLife);
  state.owlHand.splice(state.owlHand.indexOf(owlCard), 1);
  renderAll();
  showBanner(`DOUBLE SLAM! ${cardLabel(foxCard)} vs ${cardLabel(owlCard)}!`);
  performDuel(foxCard, owlCard, (duel, chain) => {
    if (duel.winner === "tie") {
      state.foxLife -= 1; state.owlLife -= 1;
      state.foxTable = [...state.foxTable, foxCard].slice(-4);
      state.owlTable = [...state.owlTable, owlCard].slice(-4);
    } else if (duel.winner === "fox") {
      settle(foxCard, true, chain); // owl's smashed card leaves the game
    } else {
      settle(owlCard, false, chain);
    }
    // both duelists redraw to five; the tavern deck never runs dry
    if (state.deck.length < 4) state.deck = buildDeck(20261218 + state.turn * 7919);
    while (state.foxHand.length < 5 && state.deck.length)
      state.foxHand.push(state.deck.pop());
    while (state.owlHand.length < 5 && state.deck.length)
      state.owlHand.push(state.deck.pop());
    renderAll();
    state.busy = false; state.turn++;
    if (state.owlLife <= 0 && state.foxLife > 0) endGame(true);
    else if (state.foxLife <= 0) endGame(false);
    else if (!state.foxHand.length || !state.owlHand.length)
      endGame(state.foxLife >= state.owlLife);
  });
}

/* ---------- scenes ---------- */
function showTitle() {
  state.scene = "title"; document.body.dataset.scene = "cover";
  setBackdrop("cover");
  $("game-title").textContent = "SLAM LANTERN";
  $("tagline").textContent =
    "DOUBLE SLAM! You both slam at once — counter wins the head-on crash.";
  $("start-btn").hidden = false; $("again-btn").hidden = true;
  $("score-plaque").hidden = true;
  renderAll(0); // STAR 8 hovered: the first decision, already telegraphed
  if (SHOT === "cover") collisionStaging();
}

// Cover restage (v4): the two giant cards mid-collision are the frame's
// event — fox STAR 8 from the left, Hoot FLAME 7 from the right, VS
// burst at the impact point, weight tags proving the counter math.
function collisionStaging() {
  const foxEl = cardElement({ suit: "star", value: 8 });
  const owlEl = cardElement({ suit: "flame", value: 7 });
  foxEl.classList.add("duel-card"); owlEl.classList.add("duel-card");
  foxEl.style.left = "408px"; foxEl.style.top = "286px";
  foxEl.style.transform = "rotate(-9deg) scale(1.62)";
  owlEl.style.left = "664px"; owlEl.style.top = "286px";
  owlEl.style.transform = "rotate(9deg) scale(1.62)";
  const foxTag = document.createElement("div");
  foxTag.className = "weight-tag"; foxTag.textContent = "8+4=12";
  foxEl.appendChild(foxTag);
  const owlTag = document.createElement("div");
  owlTag.className = "weight-tag"; owlTag.textContent = "7";
  owlEl.appendChild(owlTag);
  const vs = document.createElement("div");
  vs.className = "vs-burst"; vs.textContent = "VS!";
  vs.style.left = "565px"; vs.style.top = "318px";
  vs.style.transform = "rotate(-8deg) scale(1.15)";
  $("world").append(foxEl, owlEl, vs);
  burstSparks(640, 400);
}
function startPlay() {
  unlockAudio(); sfx.click();
  state.scene = "play"; document.body.dataset.scene = "mid";
  setBackdrop("table");
  $("game-title").textContent = "SLAM LANTERN";
  $("tagline").textContent = "Pick blind, slam together — counter his hidden suit!";
  $("start-btn").hidden = true; $("again-btn").hidden = true;
  $("score-plaque").hidden = true;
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
  const plaque = $("score-plaque");
  plaque.hidden = false;
  plaque.textContent = won
    ? `DENGDENG ${Math.max(0, state.foxLife)} — 0 PROF. HOOT`
    : `DENGDENG 0 — ${Math.max(0, state.owlLife)} PROF. HOOT`;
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
  $("tagline").textContent = "DOUBLE SLAM — STAR 8 counters FLAME 7 head-on!";
  $("start-btn").hidden = true;
  const card = state.foxHand.shift();
  renderAll(0);
  const chain = resolveSlamChain(card, state.owlTable);
  const cardEl = cardElement(card); cardEl.classList.add("duel-card");
  // Hoot's smashed FLAME 7 spinning away from the collision point
  const owlEl = cardElement({ suit: "flame", value: 7 });
  owlEl.classList.add("duel-card");
  owlEl.style.left = "872px"; owlEl.style.top = "196px";
  owlEl.style.transform = "rotate(132deg) scale(1.02)";
  owlEl.style.opacity = "0.78";
  const vs = document.createElement("div");
  vs.className = "vs-burst"; vs.textContent = "VS!";
  vs.style.left = "548px"; vs.style.top = "282px";
  vs.style.transform = "rotate(-8deg) scale(1.05)";
  $("world").append(cardEl, owlEl, vs);
  const flipEls = chain.flipped.map((c) => {
    const idx = state.owlTable.indexOf(c);
    const el = document.querySelector(
      `#table-cards .card[data-side="owl"][data-index="${idx}"]`);
    return { el, x: parseFloat(el.style.left), y: parseFloat(el.style.top),
             dir: 1, dmgShown: false };
  });
  renderAt(814, { cardEl, flipEls, tier: 3, fromX: 581, fromY: 560,
                  slamX: 420, slamY: 318 });
  cardEl.style.transform = "rotate(-8deg) scale(1.5)";
  freezeProps();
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
  const comboEl = $("combo-badge");
  comboEl.style.left = "396px"; comboEl.style.top = "198px";
  comboEl.style.fontSize = "27px";
  showBanner("KNOCKOUT — Hoot drops a card!");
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
