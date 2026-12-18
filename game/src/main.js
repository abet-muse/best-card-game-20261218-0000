// THE LIE GROWS LEGS — bluff, and it makes the front page.
// One rule: the leader plays face-down and claims a number, true or
// +3. Believe and the higher number takes the trick; call the lie
// and the card flips. A lie that survives does not disappear — it
// grows legs, climbs the front page, and raises the headline tier.
// A caught lie is stomped by its own headline: the liar loses the
// tier bite (2 / 4 / 7). Winning by lying manufactures the weapon
// that bites the next liar. First to 21.
"use strict";
const SUITS = [
  { name: "STAR", glyph: "★", color: "#b8860b" },
  { name: "FLAME", glyph: "▲", color: "#c23b22" },
  { name: "LEAF", glyph: "●", color: "#2e7d32" },
  { name: "MOON", glyph: "☾", color: "#1565c0" },
];
const BITE = [0, 2, 4, 7];
const $ = (id) => document.getElementById(id);
let seed = 20261218;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const S = {
  deck: [], you: [], hoot: [], scoreYou: 0, scoreHoot: 0, tier: 1,
  trick: 1, leader: "hoot", phase: "follow", leadCard: null, claim: 0,
  sel: -1, busy: false, over: false, muted: false,
  liesYou: 0, liesHoot: 0, caughtYou: 0, caughtHoot: 0, log: [],
};
let audio = null;
function beep(freq, dur, type) {
  if (S.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* silent */ }
}
function snd(name) {
  if (name === "play") beep(320, 0.12);
  if (name === "lie") { beep(520, 0.14, "sawtooth"); setTimeout(() => beep(660, 0.16, "sawtooth"), 110); }
  if (name === "caught") { beep(140, 0.3, "square"); setTimeout(() => beep(90, 0.4, "square"), 160); }
  if (name === "win") [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.22), i * 130));
  if (name === "lose") [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.25), i * 150));
}
function newDeck() {
  const d = [];
  for (let s = 0; s < 4; s++) for (let v = 1; v <= 8; v++) d.push({ suit: s, val: v });
  return shuffle(d);
}
function draw(hand) { while (hand.length < 5) { if (!S.deck.length) S.deck = newDeck(); hand.push(S.deck.pop()); } }
function cardHTML(c, facedown, claim) {
  if (!c) return '<div class="card facedown"><div class="num">?</div></div>';
  if (facedown) return '<div class="card facedown"><div class="num">?</div>' +
    (claim ? '<div class="claim">"' + claim + '!"</div>' : "") + "</div>";
  const s = SUITS[c.suit];
  return '<div class="card"><div class="num" style="color:' + s.color + '">' + c.val + '</div>' +
    '<div class="suit" style="color:' + s.color + '">' + s.glyph + '</div>' +
    '<div class="sname">' + s.name + "</div></div>";
}
function headline() {
  const who = S.lastLiar === "hoot" ? "LOCAL OWL" : "LOCAL FOX";
  const lines = { 1: who + "<br>MAY HAVE LIED", 2: who + "<br>LIED AGAIN!", 3: "EXTRA! " + who + "<br>LIES GROW LEGS!" };
  $("headline").innerHTML = lines[S.tier];
  $("paper").className = "tier" + S.tier;
  $("tier-n").textContent = S.tier;
  $("bite-n").textContent = BITE[S.tier];
  const legs = $("legs"); legs.innerHTML = "";
  const n = [0, 2, 4, 6][S.tier];
  for (let i = 0; i < n; i++) {
    const leg = document.createElement("div");
    leg.className = "leg" + (S.tier >= 2 ? " kick" : "");
    leg.style.left = (12 + i * (76 / Math.max(1, n - 1))) + "%";
    leg.style.height = (20 + S.tier * 5) + "px";
    leg.style.animationDelay = (i * 0.09) + "s";
    legs.appendChild(leg);
  }
  document.querySelectorAll(".rung").forEach((r, i) => r.classList.toggle("on", i + 1 === S.tier));
}
function render() {
  $("score-you").textContent = S.scoreYou;
  $("score-hoot").textContent = S.scoreHoot;
  $("trick-n").textContent = S.trick;
  $("hoot-hand").innerHTML = S.hoot.map(() => '<div class="back"></div>').join("");
  $("ledger").innerHTML =
    "Your lies <b>" + S.liesYou + "</b> · caught <b>" + S.caughtYou + "</b><br>" +
    "Hoot lies <b>" + S.liesHoot + "</b> · caught <b>" + S.caughtHoot + "</b><br>" +
    "Tier <b>" + S.tier + "</b> · bite <b>−" + BITE[S.tier] + "</b>";
  $("log").innerHTML = S.log.slice(-3).join("<br>");
  headline();
  const hand = $("hand"); hand.innerHTML = "";
  S.you.forEach((c, i) => {
    const wrap = document.createElement("div");
    wrap.className = "hand-card" + (i === S.sel ? " sel" : "");
    let prev = "";
    if (S.phase === "lead") prev = "truth " + c.val + " · lie " + (c.val + 3);
    else if (S.phase === "follow") prev = c.val >= S.claim ? "beats claim " + S.claim : "loses to claim " + S.claim;
    wrap.innerHTML = cardHTML(c) + '<span class="prev">' + prev + "</span>";
    wrap.onclick = () => { if (!S.busy && !S.over) { S.sel = i; beep(440, 0.07); render(); } };
    hand.appendChild(wrap);
  });
  renderActions();
}
function renderActions() {
  const box = $("actions"); box.innerHTML = "";
  if (S.over || S.busy) return;
  const mk = (label, cls, fn) => {
    const b = document.createElement("button");
    b.className = "act " + cls; b.textContent = label; b.onclick = fn; box.appendChild(b);
  };
  if (S.phase === "follow") {
    mk("BELIEVE HIM", "believe", () => resolveFollow(false));
    mk("CALL THE LIE!", "call", () => resolveFollow(true));
  } else if (S.phase === "lead") {
    mk("TELL TRUTH", "truth", () => playerLead(false));
    mk("LIE +3", "lie", () => playerLead(true));
  }
}
function say(msg) { $("banner").textContent = msg; }
function note(msg) { S.log.push(msg); }
function showLead(facedown) {
  $("lead-slot").innerHTML = cardHTML(S.leadCard, facedown, facedown ? S.claim : 0);
  $("lead-label").textContent = (S.leader === "hoot" ? "HOOT" : "YOU") + " CLAIM" + (S.leader === "hoot" ? "S " : " ") + S.claim + "!";
}
function clearTable() {
  $("resp-slot").innerHTML = '<div class="card facedown"><div class="num">·</div></div>';
  $("verdict").textContent = "";
}
function hootLead() {
  S.leader = "hoot"; S.phase = "follow"; S.sel = -1;
  // Hoot lies with weak cards, tells truth with strong ones.
  S.hoot.sort((a, b) => a.val - b.val);
  const lie = S.hoot[0].val <= 5 && rnd() < 0.5;
  S.leadCard = lie ? S.hoot.shift() : S.hoot.pop();
  S.claim = S.leadCard.val + (lie ? 3 : 0);
  if (lie) { S.liesHoot++; S.lastLiar = "hoot"; }
  clearTable(); showLead(true);
  say('Hoot claims "' + S.claim + '!" Believe him?');
  note("Hoot claims " + S.claim + ".");
  render();
}
function playerLead(lie) {
  if (S.sel < 0) { say("Pick a card first — then lie about it."); return; }
  S.leader = "you";
  S.leadCard = S.you.splice(S.sel, 1)[0]; S.sel = -1;
  S.claim = S.leadCard.val + (lie ? 3 : 0);
  if (lie) { S.liesYou++; S.lastLiar = "you"; snd("lie"); } else snd("play");
  clearTable(); showLead(true);
  say('You claim "' + S.claim + '!" Hoot is squinting…');
  note("You claim " + S.claim + (lie ? " (lie)" : "") + ".");
  S.busy = true; render();
  setTimeout(hootRespond, 950);
}
function hootRespond() {
  // Hoot calls when the claim smells impossible or the bite is cheap.
  const best = Math.max.apply(null, S.hoot.map((c) => c.val));
  const suspicion = S.claim >= 10 ? 0.65 : S.claim >= 8 ? 0.4 : S.claim >= 7 ? 0.25 : 0.12;
  const call = rnd() < suspicion - (S.tier - 1) * 0.08;
  const idx = call ? 0 : S.hoot.findIndex((c) => c.val >= S.claim);
  const card = S.hoot.splice(idx >= 0 ? idx : S.hoot.length - 1, 1)[0];
  $("resp-slot").innerHTML = cardHTML(card);
  settle(call, card, "hoot");
}
function resolveFollow(call) {
  if (S.sel < 0) { say("Pick your card, then believe or call."); return; }
  const card = S.you.splice(S.sel, 1)[0]; S.sel = -1;
  $("resp-slot").innerHTML = cardHTML(card);
  S.busy = true; render();
  setTimeout(() => settle(call, card, "you"), 420);
}
function settle(call, respCard, follower) {
  const leaderIsYou = S.leader === "you";
  const lied = S.claim > S.leadCard.val;
  showLead(false);
  let msg = "";
  if (call && lied) {
    const bite = BITE[S.tier];
    if (leaderIsYou) { S.scoreYou -= bite; S.scoreHoot += 2; S.caughtYou++; }
    else { S.scoreHoot -= bite; S.scoreYou += 2; S.caughtHoot++; }
    $("verdict").textContent = "CAUGHT! −" + bite;
    msg = "It was a " + S.leadCard.val + "! The headline stomps " + (leaderIsYou ? "you" : "Hoot") + " −" + bite + ".";
    note("Lie caught, bite −" + bite + ".");
    S.tier = 1; snd("caught");
    const el = $("lead-slot").firstChild; if (el) el.classList.add("stomp");
  } else if (call && !lied) {
    if (leaderIsYou) { S.scoreYou += 4; S.scoreHoot -= 3; } else { S.scoreHoot += 4; S.scoreYou -= 3; }
    $("verdict").textContent = "IT WAS TRUE!";
    msg = "Honest " + S.leadCard.val + "! False accuser pays −3, truth +4.";
    note("False call. Truth pays.");
    snd("lose");
  } else {
    const leaderWins = S.claim > respCard.val;
    if (leaderWins === leaderIsYou) S.scoreYou += 3; else S.scoreHoot += 3;
    $("verdict").textContent = leaderWins ? "CLAIM WINS +3" : "BEATEN +3";
    if (lied) {
      S.tier = Math.min(3, S.tier + 1);
      msg = "Believed! The lie survives — headline tier " + S.tier + ", legs grow.";
      note("Lie survived → tier " + S.tier + ".");
      snd("lie");
    } else {
      msg = (leaderWins ? "Claim " + S.claim + " holds." : respCard.val + " beats the claim.") + " Trick +3.";
      note("Trick settled +3.");
      snd("play");
    }
  }
  say(msg);
  draw(S.you); draw(S.hoot);
  render();
  if (S.scoreYou >= 21 || S.scoreHoot >= 21) { setTimeout(endGame, 1100); return; }
  S.trick++;
  setTimeout(() => {
    S.busy = false;
    if (leaderIsYou) hootLead(); else { S.phase = "lead"; S.sel = -1; clearTable(); $("lead-slot").innerHTML = '<div class="card facedown"><div class="num">?</div></div>'; $("lead-label").textContent = "YOUR CLAIM"; say("Your lead. Pick a card — truth, or lie +3?"); render(); }
  }, 1500);
}
function endGame() {
  S.over = true;
  const win = S.scoreYou >= 21;
  $("scene").src = win ? "assets/win.webp" : "assets/lose.webp";
  $("overlay-title").textContent = win ? "EXTRA! YOU WIN" : "HOOT MAKES HEADLINES";
  $("overlay-sub").textContent = "Final " + S.scoreYou + " — " + S.scoreHoot +
    " · your lies " + S.liesYou + " (caught " + S.caughtYou + ") · Hoot lies " + S.liesHoot + " (caught " + S.caughtHoot + ")";
  $("overlay").classList.remove("hidden");
  snd(win ? "win" : "lose");
  render();
}
function reset(preset) {
  seed = preset ? preset.seed : Math.floor(Math.random() * 1e9);
  S.deck = newDeck(); S.you = []; S.hoot = [];
  draw(S.you); draw(S.hoot);
  S.scoreYou = 0; S.scoreHoot = 0; S.tier = 1; S.trick = 1;
  S.liesYou = S.liesHoot = S.caughtYou = S.caughtHoot = 0;
  S.log = []; S.over = false; S.busy = false; S.lastLiar = "you";
  $("overlay").classList.add("hidden");
  $("scene").src = "assets/table.webp";
  if (preset) preset.apply();
  else hootLead();
  render();
}
// Shot scenes: deterministic staged frames for the entry screenshots.
const q = new URLSearchParams(location.search).get("shot");
function staged(base) {
  S.scoreYou = base.you; S.scoreHoot = base.hoot; S.tier = base.tier; S.trick = base.trick;
  S.liesYou = base.ly; S.liesHoot = base.lh; S.caughtYou = base.cy; S.caughtHoot = base.ch;
  S.lastLiar = base.liar; S.log = base.log;
  S.you = base.hand; S.hoot = base.hootHand;
}
if (q === "cover") {
  reset({ seed: 7, apply() {
    staged({ you: 11, hoot: 9, tier: 2, trick: 6, ly: 3, lh: 2, cy: 1, ch: 0, liar: "you",
      log: ["You claim 9 (lie).", "Lie survived → tier 2.", "Hoot claims 8."],
      hand: [{ suit: 0, val: 8 }, { suit: 1, val: 5 }, { suit: 2, val: 7 }, { suit: 3, val: 2 }, { suit: 1, val: 6 }],
      hootHand: [{ suit: 0, val: 3 }, { suit: 1, val: 4 }, { suit: 2, val: 6 }, { suit: 3, val: 7 }] });
    S.leader = "hoot"; S.phase = "follow"; S.leadCard = { suit: 0, val: 5 }; S.claim = 8; S.sel = 0;
    clearTable(); showLead(true);
    say('Hoot claims "8!" Believe him?');
  } });
} else if (q === "choice") {
  reset({ seed: 11, apply() {
    staged({ you: 14, hoot: 12, tier: 2, trick: 8, ly: 4, lh: 3, cy: 1, ch: 1, liar: "hoot",
      log: ["Hoot lie caught −4.", "You claim 7.", "Your lead."],
      hand: [{ suit: 2, val: 4 }, { suit: 0, val: 8 }, { suit: 1, val: 6 }, { suit: 3, val: 3 }, { suit: 2, val: 7 }],
      hootHand: [{ suit: 0, val: 5 }, { suit: 1, val: 7 }, { suit: 2, val: 2 }, { suit: 3, val: 6 }, { suit: 0, val: 4 }] });
    S.phase = "lead"; S.sel = 0;
    clearTable(); $("lead-slot").innerHTML = '<div class="card facedown"><div class="num">?</div></div>';
    $("lead-label").textContent = "YOUR CLAIM";
    say("Your lead: LEAF 4 — truth, or lie and claim 7?");
  } });
} else if (q === "caught") {
  reset({ seed: 13, apply() {
    staged({ you: 16, hoot: 10, tier: 3, trick: 10, ly: 5, lh: 4, cy: 1, ch: 2, liar: "hoot",
      log: ["Lie survived → tier 3.", "Hoot claims 10.", "You call the lie!"],
      hand: [{ suit: 0, val: 6 }, { suit: 1, val: 8 }, { suit: 2, val: 3 }, { suit: 3, val: 7 }],
      hootHand: [{ suit: 0, val: 4 }, { suit: 1, val: 5 }, { suit: 2, val: 6 }, { suit: 3, val: 2 }] });
    S.leader = "hoot"; S.phase = "follow"; S.leadCard = { suit: 1, val: 7 }; S.claim = 10;
    showLead(false);
    $("resp-slot").innerHTML = cardHTML({ suit: 3, val: 2 });
    $("verdict").textContent = "CAUGHT! −7";
    say("It was a 7! The headline stomps Hoot −7.");
    S.busy = true;
  } });
} else if (q === "win") {
  reset({ seed: 17, apply() {
    staged({ you: 21, hoot: 14, tier: 3, trick: 12, ly: 6, lh: 5, cy: 2, ch: 3, liar: "hoot",
      log: ["Lie caught, bite −7.", "EXTRA! EXTRA!"],
      hand: [{ suit: 0, val: 8 }, { suit: 1, val: 6 }, { suit: 2, val: 7 }],
      hootHand: [{ suit: 0, val: 3 }, { suit: 1, val: 4 }] });
    S.leader = "hoot"; S.leadCard = { suit: 1, val: 7 }; S.claim = 10;
    showLead(false);
    $("resp-slot").innerHTML = cardHTML({ suit: 3, val: 2 });
    $("verdict").textContent = "CAUGHT! −7";
    say("The headline stomps Hoot. You win 21 — 14.");
    S.over = true;
    $("scene").src = "assets/win.webp";
    $("overlay-title").textContent = "EXTRA! YOU WIN";
    $("overlay-sub").textContent = "Final 21 — 14 · your lies 6 (caught 2) · Hoot lies 5 (caught 3)";
    $("overlay").classList.remove("hidden");
  } });
} else {
  reset();
}
$("again").onclick = () => reset();
document.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "5") { const i = Number(k) - 1; if (i < S.you.length && !S.busy) { S.sel = i; render(); } }
  else if (k === "b" && S.phase === "follow" && !S.busy) resolveFollow(false);
  else if (k === "c" && S.phase === "follow" && !S.busy) resolveFollow(true);
  else if (k === "l" && S.phase === "lead" && !S.busy) playerLead(true);
  else if (k === "t" && S.phase === "lead" && !S.busy) playerLead(false);
  else if (k === "m") S.muted = !S.muted;
  else if (k === "r") reset();
});
