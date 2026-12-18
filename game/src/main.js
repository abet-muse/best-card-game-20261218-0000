// LOAN SHARK DECK — UI, scene staging, synthesized audio.
// The shark is the mechanism: baked scene swaps by fin tier
// (FAR fins -> CIRCLING choice -> JAWS OPEN jaws -> bite flash),
// SVG fins rise in the foreground, IOU chips count down in-frame.
import {
  SUITS, TIER_LABEL, createGame, preview, playCard, debtOf, finTier,
} from './core.js';

const $ = (id) => document.getElementById(id);
const SCENES = {
  fins: 'assets/fins.webp',
  choice: 'assets/choice.webp',
  jaws: 'assets/jaws.webp',
  bite: 'assets/bite.webp',
};
for (const src of Object.values(SCENES)) { const im = new Image(); im.src = src; }

let g = createGame();
let busy = false;
let muted = false;
let ac = null;
let sceneName = '';
let sceneFront = $('scene-a');

// Screenshot staging (?shot=cover|choice|bitten|win|lose) mirrors the
// cover frame: same staging, live UI, one frame proves the whole loop.
const shot = new URLSearchParams(location.search).get('shot');
const seedParam = new URLSearchParams(location.search).get('seed');
if (seedParam != null && !shot) g = createGame(Number(seedParam) || 1);
let shotBanner = null;
let shotLog = null;
let shotStamp = null;
if (shot === 'cover') {
  g.you = 14; g.hoot = 12;
  g.ious = [{ amt: 5, due: 0 }, { amt: 4, due: 1 }];
  g.hand = [{ s: 0, v: 8 }, { s: 1, v: 7 }, { s: 2, v: 5 }, { s: 3, v: 3 }, { s: 0, v: 2 }];
  g.lead = { s: 3, v: 6 }; g.nextSuit = 0;
  shotBanner = 'IOU DUE TODAY — PAY UP OR GET BITTEN';
  shotLog = 'Debt <b>9</b>: jaws open, +1 interest every trick. Win big and borrow deeper, or lose small to repay 3 — the IOU 5 bites after this trick.';
} else if (shot === 'choice') {
  g.you = 8; g.hoot = 9;
  g.ious = [{ amt: 4, due: 2 }];
  g.hand = [{ s: 0, v: 8 }, { s: 2, v: 6 }, { s: 1, v: 5 }, { s: 3, v: 3 }, { s: 2, v: 1 }];
  g.lead = { s: 2, v: 4 }; g.nextSuit = 1;
  shotBanner = 'WIN BIG +5 — OR LOSE SMALL & REPAY 3?';
  shotLog = 'You already owe the shark <b>4</b> (due in 2). Every card previews its loan: win small +2 due 5, win big +5 due 3, lose to repay 3.';
} else if (shot === 'bitten') {
  g.you = 8; g.hoot = 12; g.bites = 1; g.tricks = 5;
  g.ious = [{ amt: 3, due: 2 }];
  g.hand = [{ s: 2, v: 5 }, { s: 1, v: 4 }, { s: 0, v: 2 }, { s: 3, v: 6 }, { s: 2, v: 3 }];
  g.lead = { s: 0, v: 7 }; g.nextSuit = 3;
  shotBanner = 'MISS A PAYMENT. LOSE A CARD.';
  shotLog = '<b>BITTEN!</b> IOU 5 expired: −7 points and your 8 STAR got eaten. Debt drops to 3 — the fin backs off. For now.';
  shotStamp = 'BITTEN −7 POINTS<small>YOUR BEST CARD GOT EATEN</small>';
} else if (shot === 'win') {
  g.you = 21; g.hoot = 15; g.ious = [];
  g.over = true; g.winner = 'you';
  g.tricks = 9; g.borrowed = 18; g.repaid = 12; g.bites = 1;
  g.hand = [{ s: 0, v: 8 }, { s: 1, v: 7 }, { s: 2, v: 5 }, { s: 3, v: 3 }, { s: 0, v: 2 }];
  g.lead = { s: 3, v: 6 }; g.nextSuit = 0;
  shotLog = 'Borrowed big, repaid on time, reached <b>21</b> debt-free. The shark swims off hungry.';
} else if (shot === 'lose') {
  g.you = 9; g.hoot = 21; g.ious = [{ amt: 6, due: 0 }];
  g.over = true; g.winner = 'hoot';
  g.tricks = 8; g.borrowed = 21; g.repaid = 6; g.bites = 2;
}

function setScene(name) {
  if (name === sceneName) return;
  sceneName = name;
  const back = sceneFront === $('scene-a') ? $('scene-b') : $('scene-a');
  back.src = SCENES[name];
  back.style.opacity = '1';
  sceneFront.style.opacity = '0';
  sceneFront = back;
}
function sceneForState() {
  if (g.over) return g.winner === 'you' ? 'choice' : 'bite';
  return ['', 'fins', 'choice', 'jaws'][finTier(debtOf(g))];
}

function tone(f, t, d, type, vol) {
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(); const gn = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, ac.currentTime + t);
    gn.gain.setValueAtTime(vol || 0.12, ac.currentTime + t);
    gn.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + t + d);
    o.connect(gn).connect(ac.destination);
    o.start(ac.currentTime + t); o.stop(ac.currentTime + t + d);
  } catch { /* audio is garnish, never a blocker */ }
}
function sfx(kind) {
  if (kind === 'borrow') { tone(1320, 0, 0.14, 'triangle'); tone(1760, 0.07, 0.18, 'triangle'); tone(196, 0.02, 0.3, 'sawtooth', 0.05); }
  if (kind === 'repay') { tone(660, 0, 0.16, 'triangle'); tone(880, 0.09, 0.2, 'triangle'); }
  if (kind === 'interest') tone(220, 0, 0.22, 'sawtooth', 0.06);
  if (kind === 'bite') { tone(90, 0, 0.45, 'sawtooth', 0.22); tone(55, 0.05, 0.5, 'square', 0.16); tone(1400, 0.02, 0.1, 'square', 0.05); }
  if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.14));
  if (kind === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.14, 0.34, 'triangle', 0.13));
}

function finSVG(size, color) {
  return `<svg width="${size}" height="${size * 0.82}" viewBox="0 0 100 82"><path d="M6 82 Q30 18 88 4 Q58 34 62 82 Z" fill="${color}" stroke="#0a1622" stroke-width="4"/><path d="M6 82 Q50 66 96 82" fill="none" stroke="#bfe6f2" stroke-width="5" stroke-linecap="round"/></svg>`;
}
const SUIT_SVG = [
  '<svg viewBox="0 0 100 100"><path d="M50 4 L62 38 L98 38 L69 59 L80 94 L50 72 L20 94 L31 59 L2 38 L38 38 Z"/></svg>',
  '<svg viewBox="0 0 100 100"><path d="M66 6 A44 44 0 1 0 66 94 A35 35 0 1 1 66 6 Z"/></svg>',
  '<svg viewBox="0 0 100 100"><circle cx="50" cy="30" r="21"/><circle cx="29" cy="56" r="21"/><circle cx="71" cy="56" r="21"/><path d="M46 62 L54 62 L60 96 L40 96 Z"/></svg>',
  '<svg viewBox="0 0 100 100"><path d="M50 2 C66 30 84 44 84 66 A34 30 0 1 1 16 66 C16 44 34 30 50 2 Z"/></svg>',
];
function cardHTML(c, fx, key) {
  const s = SUITS[c.s];
  return `<div class="v">${c.v}</div><div class="s" style="color:${s.fg}">${SUIT_SVG[c.s]}</div>` +
    (key ? `<div class="key">${key}</div>` : '') +
    (fx ? `<div class="fx ${fx.win ? 'win' : 'repay'}">${fx.text}</div>` : '');
}
function burst(xPct, yPct, text, color, n) {
  const layer = $('fx-layer');
  for (let i = 0; i < (n || 8); i++) {
    const el = document.createElement('div');
    el.className = 'coin'; el.textContent = '$';
    el.style.left = `${xPct}%`; el.style.top = `${yPct}%`;
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 260}px`);
    el.style.setProperty('--dy', `${-60 - Math.random() * 150}px`);
    layer.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }
  if (text) {
    const el = document.createElement('div');
    el.className = 'float-num'; el.textContent = text;
    el.style.left = `${xPct - 2}%`; el.style.top = `${yPct - 4}%`;
    el.style.color = color || '#ffd76e';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }
}
function showStamp(html, ms) {
  const st = $('stamp');
  st.innerHTML = html; st.hidden = false;
  st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop');
  if (ms) setTimeout(() => { st.hidden = true; }, ms);
}

function render() {
  const debt = debtOf(g);
  const tier = finTier(debt);
  $('you').textContent = g.you;
  $('hoot').textContent = g.hoot;
  $('debt-n').textContent = `IOU ${debt}`;
  $('debt-label').textContent = `DEBT ${debt} · ${TIER_LABEL[tier]}${tier === 3 ? ' (+1/trick)' : ''}`;
  for (let i = 1; i <= 3; i++) $('seg' + i).className = 'seg' + (i <= tier ? ' on' + tier : '');
  const sizes = [52, 84, 128]; const cols = ['#5a7d94', '#3d6a8c', '#274b66'];
  $('fins').innerHTML = sizes.map((sz, i) =>
    `<div class="fin${i < tier ? ' on' : ''}" style="transform:translateY(${i < tier ? 0 : 30}px) scale(${i < tier ? 1 : 0.75})">${finSVG(sz, cols[i])}</div>`).join('');
  $('ious').innerHTML = g.ious.length
    ? g.ious.map((x) =>
      `<div class="iou${x.due <= 1 ? ' urgent' : ''}">IOU ${x.amt} · due ${x.due}${x.due <= 0 ? ' ! BITES NEXT' : x.due === 1 ? ' !' : ''}</div>`).join('')
    : '<div class="iou free">DEBT-FREE</div>';
  const lead = document.createElement('div');
  lead.className = 'card lead';
  lead.style.background = SUITS[g.lead.s].bg;
  lead.innerHTML = cardHTML(g.lead, null, null);
  $('lead').replaceChildren(lead);
  $('intent').textContent = g.over || g.nextSuit == null
    ? 'NEXT LEAD: —'
    : `NEXT LEAD: ${SUITS[g.nextSuit].n} ?`;
  $('hand').innerHTML = '';
  g.hand.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'card';
    b.style.background = SUITS[c.s].bg;
    b.innerHTML = cardHTML(c, g.over ? null : preview(g, i), i + 1);
    b.disabled = busy || g.over;
    b.setAttribute('aria-label', `Play ${c.v} ${SUITS[c.s].n}`);
    b.onclick = () => play(i);
    $('hand').appendChild(b);
  });
  const banner = $('banner');
  banner.className = 'tier' + tier;
  banner.style.visibility = g.over ? 'hidden' : 'visible';
  if (shotBanner) banner.textContent = shotBanner;
  else if (g.over) {
    banner.textContent = g.winner === 'you'
      ? `YOU ${g.you} — THE SHARK SWIMS OFF HUNGRY`
      : `HOOT ${g.hoot} — THE SHARK COLLECTS`;
  } else if (tier === 3) banner.textContent = `JAWS OPEN — DEBT ${debt}, INTEREST +1/TRICK. REPAY NOW.`;
  else if (tier === 2) banner.textContent = `DEBT ${debt} — THE FIN IS CIRCLING. BORROW MORE, OR REPAY?`;
  else banner.textContent = `DEBT ${debt} — FIN IS FAR. BORROW WHILE IT'S CHEAP.`;
  if (g.over) {
    $('end-title').textContent = g.winner === 'you'
      ? '21 — PAID IN FULL'
      : 'COLLECTED BY THE SHARK';
    $('end-stats').innerHTML =
      (g.winner === 'you'
        ? `You reached 21 owing ${debt}. The shark swims off hungry.<br>`
        : `Hoot reached 21. You end owing ${debt}.<br>`) +
      `${g.tricks} tricks · borrowed ${g.borrowed} · repaid ${g.repaid} · bitten ${g.bites}×`;
    $('end-plaque').hidden = false;
  } else {
    $('end-plaque').hidden = true;
  }
  setScene(sceneForState());
}

function play(i) {
  if (busy || g.over) return;
  busy = true;
  shotBanner = null;
  const ev = playCard(g, i);
  const lines = [];
  let bitten = false;
  for (const e of ev) {
    if (e.t === 'borrow') {
      lines.push(`Borrowed <b>+${e.amt}</b> — IOU due in ${e.due} tricks. The fin slides closer…`);
      sfx('borrow'); burst(46, 58, `+${e.amt}`, '#ffd76e', 9);
    }
    if (e.t === 'repay') {
      lines.push(e.amt > 0
        ? `You lose small on purpose: repaid <b>${e.amt}</b>. Hoot +3, fin backs off.`
        : 'You lose with no debt to repay. Hoot +3 — that one just hurt.');
      sfx('repay'); burst(46, 58, e.amt > 0 ? `−${e.amt} IOU` : '', '#9df0b4', 4);
    }
    if (e.t === 'interest') { lines.push('JAWS OPEN: <b>+1 interest</b> on your oldest IOU.'); sfx('interest'); }
    if (e.t === 'bite') {
      bitten = true;
      lines.push(`<b>BITTEN!</b> IOU ${e.amt} expired: −${e.penalty} points${e.eaten ? ` and your ${e.eaten.v} ${SUITS[e.eaten.s].n} got eaten` : ''}.`);
      sfx('bite');
      showStamp(`BITTEN −${e.penalty} POINTS<small>${e.eaten ? `YOUR ${e.eaten.v} ${SUITS[e.eaten.s].n} GOT EATEN` : 'MISS A PAYMENT. LOSE A CARD.'}</small>`, 1600);
    }
  }
  if (g.over) sfx(g.winner === 'you' ? 'win' : 'lose');
  $('log').innerHTML = lines.join(' ');
  render();
  if (bitten) {
    setScene('bite');
    $('vignette').classList.add('bite-flash');
    const stage = $('stage');
    stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
    setTimeout(() => {
      $('vignette').classList.remove('bite-flash');
      sceneName = ''; render();
    }, 1100);
  }
  setTimeout(() => { busy = false; render(); }, bitten ? 1150 : 420);
}

function restart() {
  g = createGame();
  busy = false;
  shotBanner = null;
  $('stamp').hidden = true;
  $('log').innerHTML = 'New game. You already owe the shark <b>4</b> (due in 3). Borrow smart, repay on time, never let an IOU expire.';
  render();
}
$('again-btn').onclick = restart;
$('mute-btn').onclick = () => {
  muted = !muted;
  $('mute-btn').textContent = muted ? 'SOUND OFF' : 'SOUND ON';
};
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '5') play(Number(e.key) - 1);
  else if (e.key === 'm' || e.key === 'M') $('mute-btn').click();
  else if (e.key === 'r' || e.key === 'R' || (e.key === 'Enter' && g.over)) restart();
});

if (shotLog) $('log').innerHTML = shotLog;
render();
if (shotStamp) showStamp(shotStamp, 0);
