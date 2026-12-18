// main.js — 3 DISCARDS RETURN state machine:
// lead → respond → bury the loser → (squad of 3 rises and steals) →
// loser leads the next trick, plotting. Winning scores +3, but the
// card you beat buries itself in its owner's graveyard, grows rage
// every trick, and returns with two friends to surround you. The
// first decision is already the whole dilemma: Hoot leads STAR 6,
// your graveyard sits at 2/3 — win with your 8, or lose your LEAF 1
// on purpose and spring the squad?
import { buildDeck, cardLabel } from "./deck.js";
import { WIN_SCORE, TRICK_POINTS, SQUAD_SIZE, squadPower, stealFor,
         bury, growRage, comedyTier, SHAKE_PX } from "./graveyard.js";
import { chooseOwlCard, graveWarning, owlTaunt } from "./opponent-ai.js";
import { cardElement, renderPlayerHand, renderOwlHand, renderDuel, clearDuel,
         renderGraveyard, risenSquad, renderMeter, renderScore, renderIntent,
         renderLog, showBanner, showCombo, hideCombo } from "./table-ui.js";
import { sfx, unlockAudio, toggleMute } from "./juice.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot"); // cover | mid | win | lose (screenshot scenes)

const state = {
  scene: "title", phase: "respond", busy: false, leader: "owl",
  foxScore: 8, owlScore: 10, deck: [], foxHand: [], owlHand: [],
  foxGrave: [], owlGrave: [], table: { fox: null, owl: null },
  log: [], turn: 0,
};
const graveOf = (who) => (who === "fox" ? state.foxGrave : state.owlGrave);
const nameOf = (who) => (who === "fox" ? "Dengdeng" : "Hoot");

// Mid-game opening: the trap is already set and Hoot just walked into it.
function newGame(seed = 20261218, preset = true) {
  state.deck = buildDeck(seed);
  state.turn = 0; state.busy = false; state.table = { fox: null, owl: null };
  if (preset) {
    state.foxScore = 8; state.owlScore = 10; state.leader = "owl";
    state.foxGrave = [{ card: { suit: "flame", value: 2 }, rage: 4 },
                      { card: { suit: "moon", value: 3 }, rage: 3 }];
    state.owlGrave = [{ card: { suit: "leaf", value: 4 }, rage: 2 }];
    state.table.owl = { suit: "star", value: 6 };
    state.foxHand = [{ suit: "star", value: 8 }, { suit: "flame", value: 7 },
                     { suit: "moon", value: 5 }, { suit: "leaf", value: 2 },
                     { suit: "leaf", value: 1 }];
    state.owlHand = [{ suit: "moon", value: 7 }, { suit: "leaf", value: 6 },
                     { suit: "star", value: 4 }, { suit: "flame", value: 3 },
                     { suit: "moon", value: 2 }];
    state.log = ["Hoot beat FLAME 2 — buried, and furious",
                 "Hoot beat MOON 3 — the pit stirred…",
                 "Hoot leads STAR 6. Your graveyard: 2/3"];
    state.phase = "respond";
  } else {
    state.foxScore = 0; state.owlScore = 0; state.leader = "fox";
    state.foxGrave = []; state.owlGrave = [];
    state.foxHand = state.deck.splice(0, 5);
    state.owlHand = state.deck.splice(0, 5);
    state.log = ["Fresh graves. Nobody is angry yet."];
    state.phase = "lead";
  }
  const used = [...state.foxHand, ...state.owlHand,
    ...state.foxGrave.map((e) => e.card), ...state.owlGrave.map((e) => e.card),
    state.table.fox, state.table.owl].filter(Boolean);
  state.deck = state.deck.filter((c) =>
    !used.some((u) => u.suit === c.suit && u.value === c.value));
}

function setBackdrop(name) { $("backdrop").src = `assets/${name}.webp`; }
function log(line) { state.log.push(line); renderLog(state.log); }

function renderAll(focused = -1) {
  renderPlayerHand(state.foxHand, (i) => playFromHand(i), focused);
  renderOwlHand(state.owlHand.length);
  renderGraveyard("fox", state.foxGrave);
  renderGraveyard("owl", state.owlGrave);
  renderScore(state.foxScore, state.owlScore);
  renderMeter(state.foxGrave, state.owlGrave);
  renderLog(state.log);
  renderIntent(state.scene === "play"
    ? graveWarning(state.owlGrave, state.foxGrave) : null);
  if (state.table.fox || state.table.owl)
    renderDuel(state.table.fox, state.table.owl, state.table.winner || null);
}

function drawUp() {
  if (state.deck.length < 4)
    state.deck = buildDeck(20261218 + state.turn * 7919).filter((c) =>
      ![...state.foxHand, ...state.owlHand,
        ...state.foxGrave.map((e) => e.card),
        ...state.owlGrave.map((e) => e.card)]
        .some((u) => u.suit === c.suit && u.value === c.value));
  while (state.foxHand.length < 5 && state.deck.length)
    state.foxHand.push(state.deck.pop());
  while (state.owlHand.length < 5 && state.deck.length)
    state.owlHand.push(state.deck.pop());
}

/* ---------- juice: dirt, flying props, shake, callouts ---------- */
function burstDirt(count, x, y) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "dirt"; el.textContent = i % 4 === 0 ? "✦" : "●";
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    $("world").appendChild(el);
    const ang = (i / count) * Math.PI * 2, dist = 90 + (i % 5) * 42;
    el.animate([
      { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist * 0.6 + 170}px)` +
                   ` rotate(${260 + i * 40}deg)`, opacity: 0 },
    ], { duration: 1150, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => el.remove();
  }
}
// The comedy props are real objects: a steal of 5+ sends Hoot's brass
// glasses and bow tie flying, landing with a ding, then sheepishly
// re-seating themselves. The discards did it.
const PROP_SVG = {
  glasses: '<svg viewBox="0 0 120 44"><circle cx="30" cy="24" r="17" fill="none" stroke="#e8b64c" stroke-width="5"/><circle cx="90" cy="24" r="17" fill="none" stroke="#e8b64c" stroke-width="5"/><path d="M47 20 Q60 10 73 20 M13 18 L2 8 M107 18 L118 8" stroke="#e8b64c" stroke-width="5" fill="none"/></svg>',
  bowtie: '<svg viewBox="0 0 110 56"><polygon points="55,28 6,6 6,50" fill="#a4231a" stroke="#ffd76a" stroke-width="3"/><polygon points="55,28 104,6 104,50" fill="#a4231a" stroke="#ffd76a" stroke-width="3"/><circle cx="55" cy="28" r="10" fill="#6e130d" stroke="#ffd76a" stroke-width="3"/></svg>',
};
function launchProps() {
  [["glasses", 118, -150, -190, 540], ["bowtie", 96, -110, 120, -720]]
    .forEach(([kind, w, dx, dy, spin], i) => {
      const el = document.createElement("div");
      el.className = `prop ${kind}`; el.innerHTML = PROP_SVG[kind];
      el.style.width = `${w}px`;
      el.style.left = `${1035 - w / 2}px`; el.style.top = `${292 + i * 58}px`;
      $("world").appendChild(el);
      const out = el.animate([
        { transform: "translate(0,0) rotate(0deg)" },
        { transform: `translate(${dx * 0.55}px, ${dy}px) rotate(${spin * 0.55}deg)`, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy + 230}px) rotate(${spin}deg)` },
      ], { duration: 780, delay: i * 90, easing: "cubic-bezier(.25,.6,.4,1)", fill: "forwards" });
      out.onfinish = () => {
        if (kind === "glasses") sfx.glassesDing();
        el.animate([
          { transform: `translate(${dx}px, ${dy + 230}px) rotate(${spin}deg)` },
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
function callout(text, x, y, cls = "") {
  const el = document.createElement("div");
  el.className = `callout ${cls}`; el.textContent = text;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  $("squad-layer").appendChild(el);
  return el;
}

/* ---------- the revenge ---------- */
// The squad climbs out of its pit and lunges at the victim's plaque:
// three discards, limbs out, surrounding the player who beat them.
function stageSquad(grave, spots) {
  const layer = $("squad-layer"); layer.innerHTML = "";
  const els = risenSquad(grave);
  els.forEach((el, i) => {
    const s = spots[i];
    el.classList.add("risen-card");
    el.style.left = `${s.x}px`; el.style.top = `${s.y}px`;
    el.style.transform = `rotate(${s.rot}deg) scale(${s.scale})`;
    el.style.zIndex = 40 + i;
    layer.appendChild(el);
  });
  return els;
}

function revenge(who, done) {
  const grave = graveOf(who);
  const victim = who === "fox" ? "owl" : "fox";
  const power = squadPower(grave);
  const steal = Math.min(stealFor(power),
    victim === "fox" ? state.foxScore : state.owlScore);
  const tier = comedyTier(steal);
  const pitX = who === "fox" ? 90 : 1030;
  const spots = victim === "owl"
    ? [{ x: 700, y: 200, rot: -12, scale: 0.98 },
       { x: 838, y: 158, rot: 4, scale: 1.1 },
       { x: 968, y: 212, rot: 15, scale: 0.98 }]
    : [{ x: 190, y: 200, rot: -15, scale: 0.98 },
       { x: 322, y: 158, rot: -4, scale: 1.1 },
       { x: 452, y: 212, rot: 12, scale: 0.98 }];
  sfx.rise();
  burstDirt(16, pitX + 70, 520);
  const els = stageSquad(grave, spots.map((s) => ({ ...s, x: pitX, y: 430, scale: 0.6 })));
  showBanner(who === "fox" ? "THE DISCARDS RETURN!" : "HOOT'S DISCARDS RETURN!");
  showCombo(`REVENGE SQUAD ×3 · POWER ${power}`, 360, 462);
  els.forEach((el, i) => {
    const s = spots[i];
    el.animate([
      { transform: `rotate(0deg) scale(0.6)`, left: `${pitX}px`, top: "430px" },
      { transform: `rotate(${s.rot}deg) scale(${s.scale})`,
        left: `${s.x}px`, top: `${s.y}px` },
    ], { duration: 720, delay: i * 130, easing: "cubic-bezier(.3,.8,.3,1.15)",
         fill: "forwards" });
  });
  setTimeout(() => {
    if (who === "fox") { state.foxScore += steal; state.owlScore -= steal; }
    else { state.owlScore += steal; state.foxScore -= steal; }
    sfx.steal(steal); shake(tier);
    if (victim === "owl") {
      callout(`-${steal}`, 1110, 160, "bad");
      callout(`+${steal}`, 90, 175, "good");
      if (steal >= 5) { sfx.glassesWhistle(); launchProps(); }
      else sfx.startle();
      log(`Squad stole ${steal} from Hoot · "${owlTaunt(steal)}"`);
    } else {
      callout(`-${steal}`, 90, 175, "bad");
      callout(`+${steal}`, 1110, 160, "good");
      sfx.startle();
      log(`Hoot's squad stole ${steal} from Dengdeng`);
    }
    showCombo(`REVENGE SQUAD ×3 · STEAL ${steal}`, 360, 462);
    grave.length = 0;
    renderScore(state.foxScore, state.owlScore);
    renderGraveyard("fox", state.foxGrave);
    renderGraveyard("owl", state.owlGrave);
    renderMeter(state.foxGrave, state.owlGrave);
    setTimeout(() => {
      $("squad-layer").innerHTML = ""; hideCombo(); done();
    }, 1500);
  }, 1150);
}

/* ---------- tricks ---------- */
function resolveTrick() {
  const { fox, owl } = state.table;
  const winner = fox.value > owl.value ? "fox"
    : owl.value > fox.value ? "owl" : "tie";
  state.table.winner = winner;
  if (winner !== "tie") {
    if (winner === "fox") state.foxScore += TRICK_POINTS;
    else state.owlScore += TRICK_POINTS;
    const loser = winner === "fox" ? "owl" : "fox";
    log(`${nameOf(winner)} wins +${TRICK_POINTS} · ` +
        `${cardLabel(state.table[loser])} is buried`);
    showBanner(winner === "fox" ? "You win the trick +3!"
      : "Hoot wins the trick +3!");
  } else {
    log(`Tie ${fox.value}–${owl.value} · BOTH cards buried`);
    showBanner("TIE — both cards buried!");
  }
  sfx.slam(1); shake(1);
  renderAll();
  setTimeout(() => buryLosers(winner), 1150);
}

function buryLosers(winner) {
  const fresh = { fox: 0, owl: 0 };
  const buryOne = (who) => {
    bury(graveOf(who), state.table[who]); fresh[who]++;
    burstDirt(9, who === "fox" ? 160 : 1120, 520);
  };
  if (winner === "tie") { buryOne("fox"); buryOne("owl"); }
  else buryOne(winner === "fox" ? "owl" : "fox");
  sfx.bury();
  state.table = { fox: null, owl: null };
  clearDuel();
  renderAll();
  const queue = ["fox", "owl"].filter((w) => graveOf(w).length >= SQUAD_SIZE);
  const afterSquads = () => {
    growRage(state.foxGrave, fresh.fox);
    growRage(state.owlGrave, fresh.owl);
    state.turn++;
    if (state.foxScore >= WIN_SCORE) return endGame(true);
    if (state.owlScore >= WIN_SCORE) return endGame(false);
    drawUp();
    // the loser leads the next trick, plotting; a tie keeps the leader
    if (winner !== "tie") state.leader = winner === "fox" ? "owl" : "fox";
    state.busy = false;
    if (state.leader === "owl") setTimeout(owlLead, 700);
    else {
      state.phase = "lead";
      showBanner("Your lead — win it, or feed the graveyard?");
      renderAll(0);
    }
  };
  const runQueue = () => queue.length
    ? revenge(queue.shift(), runQueue) : afterSquads();
  setTimeout(runQueue, queue.length ? 650 : 350);
}

function owlLead() {
  if (state.scene !== "play") return;
  state.busy = true; renderAll();
  const card = chooseOwlCard(state.owlHand, null,
    state.owlGrave, state.foxGrave, state.owlScore);
  state.owlHand.splice(state.owlHand.indexOf(card), 1);
  state.table.owl = card; state.phase = "respond";
  sfx.whoosh();
  log(`Hoot leads ${cardLabel(card)}`);
  showBanner(state.foxGrave.length === SQUAD_SIZE - 1
    ? `Hoot leads ${cardLabel(card)} — lose small and spring the squad?`
    : `Hoot leads ${cardLabel(card)} — beat it or bury yours?`);
  state.busy = false;
  renderAll(suggestedPlay(card));
}

// The telegraphed answer: at 2/3 the cheapest losing card (spring the
// trap); otherwise the cheapest winner, else the cheapest dump.
function suggestedPlay(lead) {
  const hand = state.foxHand;
  const byValue = hand.map((c, i) => [c.value, i]).sort((a, b) => a[0] - b[0]);
  if (state.foxGrave.length === SQUAD_SIZE - 1) {
    const loser = byValue.find(([v]) => v < lead.value);
    if (loser) return loser[1];
  }
  const winner = byValue.find(([v]) => v > lead.value);
  return winner ? winner[1] : byValue[0][1];
}

function playFromHand(i) {
  if (state.busy || state.scene !== "play") return;
  if (state.phase !== "lead" && state.phase !== "respond") return;
  unlockAudio(); sfx.click();
  const card = state.foxHand[i];
  state.foxHand.splice(i, 1);
  state.table.fox = card;
  state.busy = true;
  sfx.whoosh();
  renderAll();
  if (state.phase === "lead") {
    log(`Dengdeng leads ${cardLabel(card)}`);
    showBanner("Hoot is thinking…");
    setTimeout(() => {
      const reply = chooseOwlCard(state.owlHand, card,
        state.owlGrave, state.foxGrave, state.owlScore);
      state.owlHand.splice(state.owlHand.indexOf(reply), 1);
      state.table.owl = reply;
      sfx.whoosh(); renderAll();
      setTimeout(resolveTrick, 650);
    }, 850);
  } else {
    setTimeout(resolveTrick, 650);
  }
}

/* ---------- scenes ---------- */
function showTitle() {
  state.scene = "title"; document.body.dataset.scene = "cover";
  setBackdrop("cover");
  $("game-title").textContent = "3 DISCARDS RETURN";
  $("tagline").textContent =
    "Every card you beat digs in, grows angry, and comes back with two friends.";
  $("start-btn").hidden = SHOT === "cover";
  $("again-btn").hidden = true;
  $("score-plaque").hidden = true;
  coverStaging();
  renderAll(4); // LEAF 1 hovered: the trap card, already telegraphed
  coverStaging(); // renderAll repaints graves; restage the squad on top
}

// Cover freeze: the squad mid-lunge at Hoot — three discards with limbs
// and rage pips climbing out of Dengdeng's empty pit toward the owl who
// beat them, his own graveyard stirring at 1/3, both score plaques,
// your hand, and the LEAF 1 trap card lit. One frame, every proof.
function coverStaging() {
  const squad = [{ card: { suit: "flame", value: 2 }, rage: 4 },
                 { card: { suit: "moon", value: 3 }, rage: 3 },
                 { card: { suit: "leaf", value: 1 }, rage: 1 }];
  stageSquad(squad, [
    { x: 478, y: 292, rot: -13, scale: 1.02 },
    { x: 622, y: 238, rot: 3, scale: 1.16 },
    { x: 772, y: 296, rot: 15, scale: 1.02 },
  ]);
  const tag = document.createElement("div");
  tag.className = "weight-tag squad-tag";
  tag.textContent = "REVENGE SQUAD ×3 · STEAL 4";
  tag.style.left = "640px"; tag.style.top = "486px";
  $("squad-layer").appendChild(tag);
  // the pit they climbed out of: empty, dirt disturbed, label says so
  document.querySelectorAll("#fox-grave .card")
    .forEach((el) => { el.style.display = "none"; });
  const label = document.querySelector("#fox-grave .grave-label");
  if (label) label.textContent = "YOUR GRAVEYARD 0/3 — OUT!";
  $("fox-grave").classList.remove("armed");
  $("squad-meter").textContent = "32 cards · 3 discards rise · first to 21";
  renderLog(["Hoot beat FLAME 2 — buried, and furious",
             "Hoot beat MOON 3 — the pit stirred…",
             "LEAF 1 fell… and the squad rose"]);
  showBanner("");
  hideCombo();
}
function startPlay() {
  unlockAudio(); sfx.click();
  state.scene = "play"; document.body.dataset.scene = "mid";
  setBackdrop("table");
  $("game-title").textContent = "3 DISCARDS RETURN";
  $("tagline").textContent = "Win +3 — but every beaten card comes back angry.";
  $("start-btn").hidden = true; $("again-btn").hidden = true;
  $("score-plaque").hidden = true;
  $("squad-layer").innerHTML = "";
  if (state.table.owl && state.phase === "respond") {
    showBanner("Hoot leads STAR 6 — win with your 8, or lose LEAF 1 and spring the squad?");
    renderAll(4);
  } else if (state.leader === "owl") {
    renderAll(); setTimeout(owlLead, 600);
  } else {
    showBanner("Your lead — win it, or feed the graveyard?");
    renderAll(0);
  }
}
function endGame(won) {
  state.scene = won ? "win" : "lose";
  document.body.dataset.scene = state.scene;
  setBackdrop(won ? "win" : "lose");
  $("game-title").textContent = won ? "VICTORY!" : "DEFEATED";
  $("tagline").textContent = won
    ? `Dengdeng ${state.foxScore} — the discards rest happy tonight.`
    : `Hoot ${state.owlScore} — "Buried is never buried, fox."`;
  $("again-btn").hidden = false; $("start-btn").hidden = true;
  const plaque = $("score-plaque");
  plaque.hidden = false;
  plaque.textContent = `DENGDENG ${state.foxScore} — ${state.owlScore} PROF. HOOT`;
  state.table = { fox: null, owl: null };
  clearDuel(); hideCombo(); showBanner("");
  const squad = won
    ? [{ card: { suit: "flame", value: 2 }, rage: 4 },
       { card: { suit: "moon", value: 3 }, rage: 3 },
       { card: { suit: "leaf", value: 1 }, rage: 1 }]
    : [{ card: { suit: "star", value: 7 }, rage: 3 },
       { card: { suit: "flame", value: 5 }, rage: 2 },
       { card: { suit: "moon", value: 2 }, rage: 1 }];
  renderAll();
  stageSquad(squad, [
    { x: 452, y: 332, rot: -10, scale: 0.92 },
    { x: 581, y: 294, rot: 2, scale: 1.0 },
    { x: 710, y: 332, rot: 11, scale: 0.92 },
  ]);
  const tag = document.createElement("div");
  tag.className = "weight-tag squad-tag";
  tag.textContent = won ? "THE DISCARDS REST HAPPY" : "HOOT'S DISCARDS COLLECT";
  tag.style.left = "640px"; tag.style.top = "502px";
  $("squad-layer").appendChild(tag);
  if (won) { sfx.win(); setTimeout(() => sfx.chime(), 500); } else sfx.lose();
}

/* Screenshot scenes: deterministic poses of the real game. The mid
   scene freezes the revenge impact — the squad around Hoot's plaque,
   glasses leaving his face, the steal already written into the score. */
function shotScene(name) {
  newGame();
  if (name === "cover") { showTitle(); return; }
  if (name === "win") { state.foxScore = 21; state.owlScore = 14; endGame(true); return; }
  if (name === "lose") { state.foxScore = 13; state.owlScore = 21; endGame(false); return; }
  // mid: the trap just sprang. Hoot won the trick (+3 → 13), the third
  // discard completed the squad, and the steal took 4 back (12–9).
  state.scene = "play"; document.body.dataset.scene = "mid";
  setBackdrop("table");
  $("game-title").textContent = "3 DISCARDS RETURN";
  $("tagline").textContent = "Lose the trick. Win the graveyard.";
  $("start-btn").hidden = true;
  state.foxScore = 12; state.owlScore = 9;
  state.foxGrave = [];
  state.owlGrave = [{ card: { suit: "leaf", value: 4 }, rage: 3 }];
  state.table = { fox: null, owl: { suit: "star", value: 6 }, winner: "owl" };
  state.foxHand = [{ suit: "star", value: 8 }, { suit: "flame", value: 7 },
                   { suit: "moon", value: 5 }, { suit: "leaf", value: 2 },
                   { suit: "star", value: 4 }];
  state.log = ["Hoot beat MOON 3 — the pit stirred…",
               "Hoot wins +3 · LEAF 1 is buried — 3/3!",
               "Squad stole 4 from Hoot · \"They came BACK?!\""];
  state.phase = "lead";
  renderAll(0);
  const squad = [{ card: { suit: "flame", value: 2 }, rage: 4 },
                 { card: { suit: "moon", value: 3 }, rage: 3 },
                 { card: { suit: "leaf", value: 1 }, rage: 1 }];
  stageSquad(squad, [
    { x: 700, y: 200, rot: -12, scale: 0.98 },
    { x: 838, y: 158, rot: 4, scale: 1.1 },
    { x: 968, y: 212, rot: 15, scale: 0.98 },
  ]);
  callout("-4", 1110, 160, "bad");
  callout("+4", 90, 175, "good");
  freezeProps();
  burstDirt(9, 160, 520);
  renderIntent(null); // callouts take the pill's corner in this freeze
  const tag = document.createElement("div");
  tag.className = "weight-tag squad-tag";
  tag.textContent = "REVENGE SQUAD ×3 · STEAL 4";
  tag.style.left = "855px"; tag.style.top = "442px";
  $("squad-layer").appendChild(tag);
  showBanner("THE DISCARDS RETURN!");
}

$("start-btn").addEventListener("click", startPlay);
$("again-btn").addEventListener("click", () => {
  newGame(Date.now() % 100000, false); startPlay();
});
$("mute-btn").addEventListener("click", (e) => {
  unlockAudio(); e.target.textContent = toggleMute() ? "🔇" : "🔊";
});
addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "5") playFromHand(Number(e.key) - 1);
  else if (e.key === "m" || e.key === "M") $("mute-btn").click();
  else if (e.key === "Enter" && state.scene === "title") startPlay();
  else if (e.key === "r" || e.key === "R") {
    newGame(Date.now() % 100000, false); startPlay();
  }
});

newGame();
if (SHOT) shotScene(SHOT); else showTitle();
window.__discards = { state, squadPower, stealFor };
