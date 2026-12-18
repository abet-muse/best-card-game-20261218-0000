// main.js — THE THIRD BEAK state machine:
// lead → decide(bank | stay exposed) → counter-eat / pass → decide …
// The winner of every trick stays face-up on the branch, EXPOSED: the
// opponent may counter-eat it with a bigger card and steal the whole
// pot, growing the chain and the oriole shadow over the table. Banking
// is the only safe move, and it is always one greedy link too early.
import { buildDeck, cardLabel } from "./deck.js";
import { potFor, canEat, comedyTier, WIN_SCORE, SHAKE_PX } from "./beak-chain.js";
import { chooseOwlEat, chooseOwlLead, owlBanks, biggerBeakStirs, owlTaunt }
  from "./opponent-ai.js";
import { cardElement, chainSlot, renderPlayerHand, renderOwlHand, renderChain,
         renderScore, renderIntent, renderLog, showBanner, showCombo, hideCombo }
  from "./table-ui.js";
import { sfx, unlockAudio, toggleMute } from "./juice.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot"); // cover | mid | win | lose (screenshot scenes)

const state = {
  scene: "title", phase: "decide", busy: false,
  foxScore: 6, owlScore: 5, deck: [], foxHand: [], owlHand: [],
  chain: [], log: [], turn: 0,
};
const top = () => state.chain[state.chain.length - 1] || null;
const pot = () => potFor(state.chain.length);

// Mid-game opening (first move is already the whole dilemma): Hoot led a
// CICADA 3, your MANTIS 5 ate it, pot 3, chain ×2, shadow growing.
// BANK +3 now — or STAY EXPOSED and dare his bigger beak?
function newGame(seed = 20261218) {
  state.deck = buildDeck(seed);
  state.foxScore = 6; state.owlScore = 5; state.turn = 0; state.busy = false;
  state.chain = [{ card: { suit: "leaf", value: 3 }, by: "owl" },
                 { card: { suit: "star", value: 5 }, by: "fox" }];
  state.foxHand = [{ suit: "star", value: 8 }, { suit: "moon", value: 6 },
                   { suit: "leaf", value: 4 }, { suit: "flame", value: 2 },
                   { suit: "flame", value: 7 }];
  state.owlHand = [{ suit: "moon", value: 7 }, { suit: "leaf", value: 6 },
                   { suit: "star", value: 4 }, { suit: "flame", value: 3 },
                   { suit: "moon", value: 2 }];
  const used = [...state.chain.map((l) => l.card), ...state.foxHand, ...state.owlHand];
  state.deck = state.deck.filter((c) =>
    !used.some((u) => u.suit === c.suit && u.value === c.value));
  state.log = ["Hoot led CICADA 3 — bait?",
               "Dengdeng ate it: MANTIS 5 · POT 3"];
  state.phase = "decide";
}

function setBackdrop(name) { $("backdrop").src = `assets/${name}.webp`; }
function log(line) { state.log.push(line); renderLog(state.log); }

function renderAll(focused = -1) {
  renderChain(state.chain);
  renderPlayerHand(state.foxHand, (i) => playFromHand(i), focused);
  renderOwlHand(state.owlHand.length);
  renderScore(state.foxScore, state.owlScore);
  renderLog(state.log);
  const t = top();
  if (state.scene !== "play" || !t) renderIntent(null);
  else if (t.by === "fox")
    renderIntent(biggerBeakStirs(state.owlHand, t.card)
      ? "⚠ a bigger beak stirs in Hoot's hand…"
      : "the branch is quiet — no bigger beak");
  else renderIntent(`counter-eat his ${cardLabel(t.card)} — or let him bank`);
  // decision buttons follow the phase exactly
  const decide = state.scene === "play" && state.phase === "decide" && !state.busy;
  $("bank-btn").hidden = !decide;
  $("stay-btn").hidden = !decide;
  if (decide) $("bank-btn").textContent = `BANK +${pot()}`;
  $("pass-btn").hidden =
    !(state.scene === "play" && state.phase === "respond" && !state.busy);
  if (!$("pass-btn").hidden)
    $("pass-btn").textContent = `LET HIM BANK +${pot() + 1}`;
}

function drawUp() {
  if (state.deck.length < 4)
    state.deck = buildDeck(20261218 + state.turn * 7919).filter((c) =>
      ![...state.foxHand, ...state.owlHand, ...state.chain.map((l) => l.card)]
        .some((u) => u.suit === c.suit && u.value === c.value));
  while (state.foxHand.length < 5 && state.deck.length)
    state.foxHand.push(state.deck.pop());
  while (state.owlHand.length < 5 && state.deck.length)
    state.owlHand.push(state.deck.pop());
}

/* ---------- juice: feathers, flying props, shake ---------- */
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
// The comedy props are real objects: on a chain-3+ counter-eat the
// victim's brass glasses and bow tie leave their face, arc, land with a
// ding — then fly back and re-seat themselves. The shadow did it.
const PROP_SVG = {
  glasses: '<svg viewBox="0 0 120 44"><circle cx="30" cy="24" r="17" fill="none" stroke="#e8b64c" stroke-width="5"/><circle cx="90" cy="24" r="17" fill="none" stroke="#e8b64c" stroke-width="5"/><path d="M47 20 Q60 10 73 20 M13 18 L2 8 M107 18 L118 8" stroke="#e8b64c" stroke-width="5" fill="none"/></svg>',
  bowtie: '<svg viewBox="0 0 110 56"><polygon points="55,28 6,6 6,50" fill="#a4231a" stroke="#ffd76a" stroke-width="3"/><polygon points="55,28 104,6 104,50" fill="#a4231a" stroke="#ffd76a" stroke-width="3"/><circle cx="55" cy="28" r="10" fill="#6e130d" stroke="#ffd76a" stroke-width="3"/></svg>',
};
function launchProps(byFox) {
  const faceX = byFox ? 1035 : 215, faceY = 292, dir = byFox ? 1 : -1;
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
        el.animate([
          { transform: `translate(${dir * dx}px, ${dy + 230}px) rotate(${spin}deg)` },
          { transform: "translate(0,0) rotate(0deg)" },
        ], { duration: 420, delay: 650, easing: "ease-in-out", fill: "forwards" })
          .onfinish = () => el.remove();
      };
    });
}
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
function shake(tier) {
  const amp = SHAKE_PX[tier], t0 = performance.now();
  (function frame(now) {
    const p = (now - t0) / 260;
    if (p >= 1) { $("world").style.transform = ""; return; }
    const a = amp * (1 - p);
    $("world").style.transform =
      `translate(${Math.sin(now * 0.9) * a}px, ${Math.cos(now * 1.1) * a * 0.7}px)`;
    requestAnimationFrame(frame);
  })(t0);
}

/* ---------- the hunt ---------- */
// A card flies to its chain slot and lands with a snap: the eat is a
// physical fact before the state admits it.
function flyToChain(card, byFox, done) {
  const el = cardElement(card);
  el.classList.add("duel-card");
  const slot = chainSlot(state.chain.length, state.chain.length + 1);
  const fromX = byFox ? 581 : 980, fromY = byFox ? 560 : 150;
  el.style.left = `${fromX}px`; el.style.top = `${fromY}px`;
  $("world").appendChild(el);
  sfx.whoosh();
  const anim = el.animate([
    { transform: `rotate(${byFox ? -14 : 14}deg) scale(1.15)` },
    { transform: `translate(${slot.x - fromX}px, ${slot.y - fromY - 90}px) rotate(0deg) scale(${slot.scale + 0.25})`, offset: 0.65 },
    { transform: `translate(${slot.x - fromX}px, ${slot.y - fromY}px) rotate(${-7 + state.chain.length * 5}deg) scale(${slot.scale})` },
  ], { duration: 520, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" });
  anim.onfinish = () => { el.remove(); done(); };
}

function landCard(card, by) {
  const prev = top();
  state.chain.push({ card, by });
  drawUp();
  const tier = comedyTier(state.chain.length, false);
  sfx.snap(tier);
  if (prev) {
    shake(tier);
    showCombo(`CHAIN ×${state.chain.length} · POT ${pot()}`);
    log(`${by === "fox" ? "Dengdeng" : "Hoot"} counter-ate ` +
        `${cardLabel(prev.card)} with ${cardLabel(card)} · POT ${pot()}`);
    showBanner(by === "fox"
      ? `COUNTER-EATEN! ${owlTaunt(tier)}`
      : "COUNTER-EATEN! The third beak strikes!");
    if (state.chain.length >= 3) {
      sfx.featherBurst(); sfx.glassesWhistle();
      burstFeathers(15, by === "fox" ? 1080 : 210, 300);
      launchProps(by === "fox");
    } else if (state.chain.length === 2) sfx.startle();
  } else {
    log(`${by === "fox" ? "Dengdeng" : "Hoot"} led ${cardLabel(card)} · POT 1`);
    showBanner(by === "fox" ? "Your card sits exposed…" : "Hoot's card sits exposed…");
    hideCombo();
  }
  setTimeout(hideCombo, 1400);
}

function bank(by, bonus) {
  const amount = pot() + bonus;
  if (by === "fox") state.foxScore += amount; else state.owlScore += amount;
  log(`${by === "fox" ? "Dengdeng" : "Hoot"} banked +${amount}` +
      (bonus ? " (unchallenged)" : "") +
      ` · ${state.foxScore}–${state.owlScore}`);
  showBanner(by === "fox" ? `BANKED +${amount}!` : `Hoot banks +${amount}.`);
  sfx.bank();
  state.chain = [];
  state.turn++;
  if (state.foxScore >= WIN_SCORE) return endGame(true);
  if (state.owlScore >= WIN_SCORE) return endGame(false);
  // the player who did not bank leads the next hunt
  if (by === "fox") setTimeout(owlLead, 950);
  else { state.phase = "lead"; state.busy = false; renderAll(0); }
}

function decideFox(stay) {
  if (state.busy || state.scene !== "play" || state.phase !== "decide") return;
  unlockAudio(); sfx.click();
  if (!stay) { state.busy = true; renderAll(); return bank("fox", 0); }
  log(`Dengdeng stays exposed · POT ${pot()} at risk`);
  showBanner("Staying exposed — dare the beak…");
  state.busy = true; renderAll();
  setTimeout(owlRespond, 950);
}

function owlRespond() {
  const t = top();
  const card = chooseOwlEat(state.owlHand, t.card);
  if (!card) {
    log("No bigger beak — the shadow passes");
    return bank("fox", 1); // unchallenged: exposure bonus
  }
  state.owlHand.splice(state.owlHand.indexOf(card), 1);
  renderAll();
  flyToChain(card, false, () => {
    landCard(card, "owl");
    setTimeout(() => owlDecide(), 800);
  });
}

function owlDecide() {
  const t = top();
  if (owlBanks(state.chain.length, t.card, state.owlScore, state.foxScore)) {
    log(`Hoot takes the pot and runs · POT ${pot()}`);
    return bank("owl", 0);
  }
  log(`Hoot stays exposed · POT ${pot()} at risk`);
  showBanner("Hoot stays exposed — counter-eat him!");
  state.phase = "respond"; state.busy = false;
  renderAll(state.foxHand.findIndex((c) => canEat(c, t.card)));
}

function owlLead() {
  if (state.scene !== "play") return;
  state.busy = true; renderAll();
  const card = chooseOwlLead(state.owlHand);
  state.owlHand.splice(state.owlHand.indexOf(card), 1);
  flyToChain(card, false, () => {
    landCard(card, "owl");
    setTimeout(() => owlDecide(), 800);
  });
}

function playFromHand(i) {
  if (state.busy || state.scene !== "play") return;
  const card = state.foxHand[i];
  if (state.phase === "decide") {
    showBanner("Bank it, or stay exposed? The shadow waits.");
    return;
  }
  if (state.phase === "respond" && !canEat(card, top().card)) {
    sfx.startle();
    showBanner(`Too small — ${cardLabel(card)} can't eat ${cardLabel(top().card)}.`);
    return;
  }
  unlockAudio(); sfx.click();
  state.busy = true;
  state.foxHand.splice(i, 1);
  renderAll();
  flyToChain(card, true, () => {
    landCard(card, "fox");
    state.phase = "decide"; state.busy = false;
    renderAll();
  });
}

function passToOwl() {
  if (state.busy || state.scene !== "play" || state.phase !== "respond") return;
  unlockAudio(); sfx.click();
  state.busy = true; renderAll();
  log("Dengdeng lets the pot go");
  bank("owl", 1);
}

/* ---------- scenes ---------- */
function showTitle() {
  state.scene = "title"; document.body.dataset.scene = "cover";
  setBackdrop("cover");
  $("game-title").textContent = "THE THIRD BEAK";
  $("tagline").textContent =
    "The winner stays exposed. A bigger beak is always watching.";
  $("start-btn").hidden = SHOT === "cover";
  $("again-btn").hidden = true;
  $("score-plaque").hidden = true;
  renderAll(0);
  if (SHOT === "cover") coverStaging();
}

// Cover freeze: the three-layer food chain mid-strike — CICADA 3 eaten by
// MANTIS 5 on the branch, ORIOLE 7 diving in to counter-eat, the giant
// shadow over all of it, POT 6 badge, BANK/STAY decision live, both
// score plaques and your hand in frame. One frame, every proof.
function coverStaging() {
  renderChain(state.chain);
  const diver = cardElement({ suit: "flame", value: 7 });
  diver.classList.add("duel-card", "diver");
  diver.style.left = "806px"; diver.style.top = "214px";
  diver.style.transform = "rotate(24deg) scale(1.26)";
  const tag = document.createElement("div");
  tag.className = "weight-tag"; tag.textContent = "7 eats 5 · POT 6";
  diver.appendChild(tag);
  $("world").appendChild(diver);
  // shadow at full third-beak size even though the chain is still ×2:
  // the diver is already casting it
  const shadow = $("beak-shadow");
  shadow.style.opacity = "0.94";
  shadow.style.width = "780px";
  shadow.style.left = "310px"; shadow.style.top = "48px";
  hideCombo();
  $("bank-btn").hidden = false; $("bank-btn").textContent = "BANK +3";
  $("stay-btn").hidden = false;
  showBanner("");
}
function startPlay() {
  unlockAudio(); sfx.click();
  state.scene = "play"; document.body.dataset.scene = "mid";
  setBackdrop("table");
  $("game-title").textContent = "THE THIRD BEAK";
  $("tagline").textContent = "Bank the pot — or stay exposed and dare the shadow.";
  $("start-btn").hidden = true; $("again-btn").hidden = true;
  $("score-plaque").hidden = true;
  showBanner("Your MANTIS 5 ate his CICADA 3. Bank +3, or stay?");
  renderAll(0);
}
function endGame(won) {
  state.scene = won ? "win" : "lose";
  document.body.dataset.scene = state.scene;
  setBackdrop(won ? "win" : "lose");
  $("game-title").textContent = won ? "VICTORY!" : "DEFEATED";
  $("tagline").textContent = won
    ? `Dengdeng banked ${state.foxScore} — the third beak starves tonight.`
    : `Hoot banked ${state.owlScore} — "The branch remembers, fox."`;
  $("again-btn").hidden = false; $("start-btn").hidden = true;
  const plaque = $("score-plaque");
  plaque.hidden = false;
  plaque.textContent = `DENGDENG ${state.foxScore} — ${state.owlScore} PROF. HOOT`;
  state.chain = [];
  renderAll(); renderIntent(null);
  if (won) { sfx.win(); setTimeout(() => sfx.chime(), 500); } else sfx.lose();
}

/* Screenshot scenes: deterministic poses of the real game. The mid scene
   freezes the counter-eat at chain ×3 — Hoot's ORIOLE 7 has just stolen
   the pot, glasses leaving his face, your 8 lit as the answer. */
function shotScene(name) {
  newGame();
  if (name === "cover") { showTitle(); return; }
  if (name === "win") { state.foxScore = 21; state.owlScore = 14; endGame(true); return; }
  if (name === "lose") { state.foxScore = 13; state.owlScore = 21; endGame(false); return; }
  // mid
  state.scene = "play"; document.body.dataset.scene = "mid";
  setBackdrop("table");
  $("game-title").textContent = "THE THIRD BEAK";
  $("tagline").textContent = "Counter-eaten! The third beak steals the pot.";
  $("start-btn").hidden = true;
  state.chain.push({ card: { suit: "flame", value: 7 }, by: "owl" });
  state.log = ["Hoot led CICADA 3 — bait?",
               "Dengdeng ate it: MANTIS 5 · POT 3",
               "Hoot counter-ate it: ORIOLE 7 · POT 6"];
  state.phase = "respond";
  renderAll(0); // STAR 8 hovered: the counter-counter-eat, already telegraphed
  freezeProps();
  burstFeathers(9, 1080, 300);
  showCombo("CHAIN ×3 · POT 6");
  showBanner("COUNTER-EATEN! The third beak strikes!");
}

$("start-btn").addEventListener("click", startPlay);
$("again-btn").addEventListener("click", () => { newGame(Date.now() % 100000); startPlay(); });
$("bank-btn").addEventListener("click", () => decideFox(false));
$("stay-btn").addEventListener("click", () => decideFox(true));
$("pass-btn").addEventListener("click", passToOwl);
$("mute-btn").addEventListener("click", (e) => {
  unlockAudio(); e.target.textContent = toggleMute() ? "🔇" : "🔊";
});
addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "5") playFromHand(Number(e.key) - 1);
  else if (e.key === "b" || e.key === "B") decideFox(false);
  else if (e.key === "s" || e.key === "S") decideFox(true);
  else if (e.key === "p" || e.key === "P") passToOwl();
  else if (e.key === "m" || e.key === "M") $("mute-btn").click();
  else if (e.key === "Enter" && state.scene === "title") startPlay();
  else if (e.key === "r" || e.key === "R") { newGame(Date.now() % 100000); startPlay(); }
});

newGame();
if (SHOT) shotScene(SHOT); else showTitle();
window.__thirdBeak = { state, potFor, canEat };
