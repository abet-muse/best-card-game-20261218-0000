// TRAITOR ACE — play your ace, it wakes up his.
// Every ace (the 8 of each suit) defects after it is played: it wakes
// in the other hand one heart poorer. ♥♥♥ loyal, ♥♥ wavering (-1),
// ♥ traitor: played a third time it flips mid-trick and the trick
// belongs to the other side. Sheathe an ace face-down for a safe +2,
// or crown a 6/7 as a fake ace and let Hoot recruit a secret 2.

const SUITS = {
  STAR: { glyph: '★', color: '#b8860b' },
  MOON: { glyph: '☾', color: '#274b9f' },
  LEAF: { glyph: '❦', color: '#1e7a3c' },
  FLAME: { glyph: '♨', color: '#c33228' },
};
const BEATS = { STAR: 'FLAME', FLAME: 'LEAF', LEAF: 'MOON', MOON: 'STAR' };
const TARGET = 18;
const $ = (id) => document.getElementById(id);
const shot = new URLSearchParams(location.search).get('shot');

let state = null;
let muted = false;
let audioCtx = null;

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* sound is decoration; never break a trick */ }
}
const sfx = {
  play: () => tone(520, 0.12, 'triangle'),
  win: () => { tone(660, 0.14, 'triangle'); tone(880, 0.2, 'triangle', 0.08, 0.1); },
  lose: () => tone(220, 0.25, 'sawtooth', 0.05),
  defect: () => { tone(980, 0.16, 'sine'); tone(620, 0.22, 'sine', 0.08, 0.12); tone(390, 0.3, 'sine', 0.08, 0.26); },
  flip: () => { tone(140, 0.4, 'sawtooth', 0.11); tone(1180, 0.3, 'square', 0.05, 0.05); },
  sheathe: () => tone(440, 0.18, 'sine'),
  crown: () => { tone(780, 0.12, 'triangle'); tone(1040, 0.18, 'triangle', 0.07, 0.09); },
};

function card(suit, val) {
  return { suit, val, ace: val === 8, hearts: val === 8 ? 3 : 0, fake: false, poison: false };
}

// Deterministic shuffle so screenshots and replays are stable.
function shuffledDeck(cards, seed) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function reset(seed = 20261218) {
  const used = new Set();
  const take = (c) => { used.add(c.suit + c.val); return c; };
  state = {
    you: 9, hoot: 12, crowns: 1, trick: 1,
    phase: 'respond', crownMode: false, over: false,
    stats: { revealed: 0, defected: 0, flips: 0, sheathed: 0, fakes: 0 },
    hand: [take(card('STAR', 8)), take(card('FLAME', 7)), take(card('MOON', 5)),
           take(card('LEAF', 3)), take(card('STAR', 2))],
    hootHand: [take(card('MOON', 8)), take(card('FLAME', 4)), take(card('STAR', 5)), take(card('LEAF', 2))],
    deck: [],
    lead: { card: card('LEAF', 6), by: 'hoot' },
    resp: null,
  };
  used.add('LEAF6');
  for (const suit of Object.keys(SUITS)) {
    for (let v = 1; v <= 8; v++) {
      if (!used.has(suit + v)) state.deck.push(card(suit, v));
    }
  }
  shuffledDeck(state.deck, seed);
  $('end-plaque').hidden = true;
  $('stamp').hidden = true;
  $('speech').hidden = true;
  $('log').innerHTML = '';
  log('Mid-duel: Hoot 12, you 9. He leads LEAF 6 — your STAR ace is watching you back.');
  banner('Hoot leads LEAF 6. Reveal the ace?');
  render();
}

function log(msg) {
  const div = document.createElement('div');
  div.textContent = msg;
  $('log').prepend(div);
  while ($('log').children.length > 6) $('log').lastChild.remove();
}

function banner(msg, red = false) {
  $('banner').textContent = msg;
  $('banner').className = red ? 'red' : '';
}

function effective(c, opp) {
  let e = c.val + (BEATS[c.suit] === opp.suit ? 3 : 0);
  if (c.ace && c.hearts === 2) e -= 1;
  return e;
}

function heartsLabel(c) {
  return '♥'.repeat(c.hearts) + '♡'.repeat(3 - c.hearts);
}

function cardHTML(c, extraClass = '') {
  if (!c) return '<div class="card empty"></div>';
  const suit = SUITS[c.suit];
  let cls = '';
  if (c.ace) cls = c.hearts === 3 ? 'ace' : c.hearts === 2 ? 'waver' : 'traitor';
  else if (c.fake) cls = 'fake';
  const hearts = c.ace ? `<div class="hearts">${heartsLabel(c)}</div>` : '';
  const crown = c.fake ? '<div class="hearts">♛?</div>' : '';
  return `<div class="card ${cls} ${extraClass}"><div class="num" style="color:${suit.color}">${c.val}</div>${hearts}${crown}` +
    `<div class="glyph" style="color:${suit.color}">${suit.glyph}</div>` +
    `<div class="suit" style="color:${suit.color}">${c.suit}${c.ace ? ' ACE' : ''}</div></div>`;
}

// One-line consequence preview under every hand card: the decision is
// readable before the click, never a surprise after it.
function preview(c) {
  if (state.phase === 'respond' && state.lead) {
    const lead = state.lead.card;
    if (c.ace && c.hearts === 1) return ['danger', '♥ FLIPS! HIS TRICK +3'];
    const mine = effective(c, lead);
    const his = effective(lead, c);
    if (c.ace) {
      return mine > his
        ? ['win', `WIN +3 → HIS ${'♥'.repeat(c.hearts - 1)}`]
        : ['danger', `LOSE · DEFECTS ${'♥'.repeat(c.hearts - 1)}`];
    }
    if (mine > his) return ['win', `WIN TRICK +3 (${mine}–${his})`];
    if (mine === his) return ['', `TIE ${mine}–${his} · NO SCORE`];
    return ['', `LOSE TRICK (${mine}–${his})`];
  }
  if (c.ace && c.hearts === 1) return ['danger', '♥ FLIPS! HIS TRICK +3'];
  if (c.ace) return ['', `LEAD ACE → DEFECTS ${'♥'.repeat(c.hearts - 1)}`];
  return ['', `LEAD ${c.suit} ${c.val}`];
}

function render() {
  $('score-you').textContent = state.you;
  $('score-hoot').textContent = state.hoot;
  $('trick-n').textContent = state.trick;
  $('deck-n').textContent = state.deck.length;
  $('crowns-n').textContent = state.crowns;
  $('hoot-hand').innerHTML = state.hootHand.map(() => '<div class="card back"></div>').join('');
  $('lead-slot').innerHTML = cardHTML(state.lead?.card);
  $('resp-slot').innerHTML = cardHTML(state.resp?.card);
  $('lead-label').textContent = state.lead ? (state.lead.by === 'hoot' ? 'HOOT LEADS' : 'YOU LEAD') : 'LEAD';
  $('defect-arrow').style.visibility =
    state.hand.some((c) => c.ace) && state.phase === 'respond' ? 'visible' : 'hidden';

  const inPlay = [
    ...state.hand.map((c) => [c, 'YOU']),
    ...state.hootHand.map((c) => [c, 'HOOT']),
    ...(state.lead ? [[state.lead.card, 'TABLE']] : []),
    ...(state.resp ? [[state.resp.card, 'TABLE']] : []),
  ].filter(([c]) => c.ace || c.fake);
  $('ledger').innerHTML = inPlay.length
    ? inPlay.map(([c, who]) => c.fake
        ? `♛ fake ${c.suit} (secret 2) — with ${who}`
        : `${SUITS[c.suit].glyph} ${c.suit} ACE ${heartsLabel(c)} ` +
          `${c.hearts === 3 ? 'LOYAL' : c.hearts === 2 ? 'WAVERING −1' : 'TRAITOR — flips!'} — with ${who}`
      ).join('<br>')
    : 'No aces in play.';

  $('hand').innerHTML = state.hand.map((c, i) => {
    const [cls, text] = preview(c);
    const sheatheBtn = c.ace
      ? `<button class="alt sheathe" data-sheathe="${i}">SHEATHE +2</button>` : '';
    return `<div class="hwrap"><div data-play="${i}">${cardHTML(c)}</div>` +
      `<div class="preview ${cls}">${state.crownMode && !c.ace && c.val >= 6 ? '♛ CROWN THIS FAKE?' : text}</div>${sheatheBtn}</div>`;
  }).join('');
  document.querySelectorAll('[data-play]').forEach((el) => {
    el.addEventListener('click', () => play(Number(el.dataset.play)));
  });
  document.querySelectorAll('[data-sheathe]').forEach((el) => {
    el.addEventListener('click', () => sheathe(Number(el.dataset.sheathe)));
  });
  $('crown-btn').className = state.crownMode ? 'on' : 'alt';
  $('crown-btn').textContent = state.crownMode ? 'PICK A 6/7 TO CROWN…' : 'CROWN A FAKE (F)';
}

function draw(who) {
  const hand = who === 'you' ? state.hand : state.hootHand;
  while (hand.length < 5 && state.deck.length) hand.push(state.deck.pop());
}

function checkEnd() {
  if (state.you < TARGET && state.hoot < TARGET) return false;
  state.over = true;
  const win = state.you >= TARGET;
  $('end-img').src = win ? 'assets/win.webp' : 'assets/lose.webp';
  $('end-title').textContent = win ? 'VICTORY!' : 'DEFEATED';
  $('end-stats').innerHTML =
    `${state.you} — ${state.hoot}. ${win
      ? 'You revealed it at exactly the right trick.'
      : 'Your own ace did this to you.'}<br>` +
    `Aces revealed ${state.stats.revealed} · defections ${state.stats.defected} · ` +
    `mid-trick flips ${state.stats.flips} · sheathed ${state.stats.sheathed} · fake aces ${state.stats.fakes}`;
  $('end-plaque').hidden = false;
  if (win) sfx.win(); else sfx.lose();
  return true;
}

function sheathe(i) {
  if (state.over || state.phase === 'anim') return;
  const c = state.hand[i];
  if (!c?.ace) return;
  state.hand.splice(i, 1);
  state.you += 2;
  state.stats.sheathed++;
  sfx.sheathe();
  log(`You sheathe the ${c.suit} ace face-down. +2, and Hoot gets nothing.`);
  banner(`Sheathed. Safe +2 — now ${state.you}–${state.hoot}.`);
  draw('you');
  render();
  checkEnd();
}

function play(i) {
  if (state.over || state.phase === 'anim') return;
  let c = state.hand[i];
  if (!c) return;
  if (state.crownMode) {
    if (c.ace || c.val < 6) { banner('A fake ace must be a 6 or 7. He has standards.', true); return; }
    if (state.crowns <= 0) { banner('No crowns left.', true); return; }
    state.crowns--;
    state.crownMode = false;
    state.stats.fakes++;
    state.hand.splice(i, 1);
    c = { ...c, fake: true };
    sfx.crown();
    log(`You crown the ${c.suit} ${c.val} and play it like an ace…`);
  } else {
    state.hand.splice(i, 1);
  }
  if (c.ace) state.stats.revealed++;
  sfx.play();
  if (c.ace && c.hearts === 1) return traitorFlip(c, 'you');
  if (state.phase === 'respond') {
    state.resp = { card: c, by: 'you' };
    state.phase = 'anim';
    render();
    setTimeout(resolveTrick, 700);
  } else {
    state.lead = { card: c, by: 'you' };
    state.resp = null;
    state.phase = 'anim';
    banner(`You lead ${c.suit} ${c.val}${c.ace ? ' ACE ' + heartsLabel(c) : ''}. Hoot is thinking…`);
    render();
    setTimeout(hootRespond, 800);
  }
}

function traitorFlip(c, by) {
  state.phase = 'anim';
  state.stats.flips++;
  const other = by === 'you' ? 'hoot' : 'you';
  if (by === 'you') { state.resp = { card: c, by }; state.hoot += 3; }
  else { state.lead = { card: c, by }; state.you += 3; }
  banner(`♥ THE ${c.suit} ACE FLIPS MID-TRICK!`, true);
  log(`Traitor! The ${c.suit} ace switches sides mid-trick. +3 to ${other === 'hoot' ? 'Hoot' : 'you'}, ace burns.`);
  $('stamp').innerHTML = by === 'you'
    ? 'TRAITOR!<small>HIS TRICK · +3 HOOT</small>'
    : 'TRAITOR!<small>YOUR TRICK · +3 YOU</small>';
  $('stamp').hidden = false;
  $('speech').textContent = by === 'you' ? '“I WORK FOR HIM NOW.”' : '“I WORK FOR YOU NOW.”';
  $('speech').hidden = false;
  sfx.flip();
  render();
  setTimeout(() => {
    $('stamp').hidden = true;
    $('speech').hidden = true;
    nextTrick(other);
  }, 1600);
}

function hootSheatheCheck() {
  const i = state.hootHand.findIndex((c) => c.ace && c.hearts === 1);
  if (i < 0) return false;
  const c = state.hootHand.splice(i, 1)[0];
  state.hoot += 2;
  draw('hoot');
  log(`Hoot sheathes his ♥ ${c.suit} ace. +2. He is not stupid.`);
  return true;
}

function hootLead() {
  if (state.over) return;
  hootSheatheCheck();
  let i = state.hootHand.findIndex((c) => c.fake); // he believes his recruited "ace"
  if (i < 0 && state.hoot >= 12) i = state.hootHand.findIndex((c) => c.ace && c.hearts >= 2);
  if (i < 0) {
    const mid = state.hootHand.map((c, j) => [c, j])
      .filter(([c]) => !c.ace && c.val >= 4 && c.val <= 6)
      .sort((a, b) => a[0].val - b[0].val);
    i = mid.length ? mid[0][1] : state.hootHand.findIndex((c) => !c.ace);
  }
  if (i < 0) i = 0;
  const c = state.hootHand.splice(i, 1)[0];
  if (c.ace && c.hearts === 1) return traitorFlip(c, 'hoot');
  state.lead = { card: c, by: 'hoot' };
  state.resp = null;
  state.phase = 'respond';
  if (c.fake) {
    banner('Hoot proudly leads his “ace”… it is a secret 2.', true);
    log('The fake ace is revealed: a secret 2. He recruited a fraud.');
  } else {
    banner(`Hoot leads ${c.suit} ${c.val}${c.ace ? ' ACE ' + heartsLabel(c) : ''}. Your move.`);
  }
  render();
}

function hootRespond() {
  hootSheatheCheck();
  const lead = state.lead.card;
  const wins = state.hootHand.map((c, j) => [c, j])
    .filter(([c]) => !c.ace && effective(c, lead) > effective(lead, c))
    .sort((a, b) => effective(a[0], lead) - effective(b[0], lead));
  let i;
  if (wins.length) i = wins[0][1];
  else {
    const ai = state.hootHand.findIndex((c) => c.ace && c.hearts >= 2);
    if (ai >= 0 && (state.hoot >= 9 || lead.val >= 7 || lead.fake)) i = ai;
    else {
      i = state.hootHand.map((c, j) => [c, j])
        .filter(([c]) => !c.ace)
        .sort((a, b) => a[0].val - b[0].val)[0]?.[1] ?? 0;
    }
  }
  const c = state.hootHand.splice(i, 1)[0];
  if (c.ace && c.hearts === 1) return traitorFlip(c, 'hoot');
  state.resp = { card: c, by: 'hoot' };
  banner(`Hoot answers ${c.suit} ${c.val}${c.ace ? ' ACE ' + heartsLabel(c) : ''}.`);
  render();
  setTimeout(resolveTrick, 750);
}

function resolveTrick() {
  const lead = state.lead;
  const resp = state.resp;
  let leadEff = effective(lead.card, resp.card);
  let respEff = effective(resp.card, lead.card);
  // Hoot exposes a fake when he holds that suit's real ace: count the
  // aces you have seen before you crown one.
  if (resp.card.fake && !resp.card.poison &&
      state.hootHand.some((c) => c.ace && c.suit === resp.card.suit)) {
    respEff = -1;
    log(`Hoot slaps down the REAL ${resp.card.suit} ace. “Nice try.” Your fake is exposed.`);
  }
  let winner = null;
  if (leadEff > respEff) winner = lead.by;
  else if (respEff > leadEff) winner = resp.by;
  const loser = winner ? (winner === 'you' ? 'hoot' : 'you') : resp.by;
  if (winner) {
    if (winner === 'you') state.you += 3; else state.hoot += 3;
    banner(`${winner === 'you' ? 'You win' : 'Hoot wins'} the trick ${leadEff}–${respEff}. +3 → ${state.you}–${state.hoot}.`,
      winner === 'hoot');
    log(`${winner === 'you' ? 'You take' : 'Hoot takes'} the trick (${leadEff} vs ${respEff}). +3.`);
    if (winner === 'you') sfx.win(); else sfx.lose();
  } else {
    banner(`Tie ${leadEff}–${respEff}. Nobody scores.`, true);
    log(`Tie ${leadEff}–${respEff}. Both cards bury.`);
  }
  // The afterlife is the whole game: aces defect, fakes get recruited.
  for (const played of [lead, resp]) {
    const c = played.card;
    const other = played.by === 'you' ? 'hoot' : 'you';
    if (c.ace) {
      c.hearts--;
      state.stats.defected++;
      (other === 'hoot' ? state.hootHand : state.hand).push(c);
      log(`The ${c.suit} ace wakes up in ${other === 'hoot' ? "Hoot's" : 'your'} hand — ${heartsLabel(c)}` +
        `${c.hearts === 1 ? ' TRAITOR next time it is played!' : ' WAVERING (−1).'}`);
      sfx.defect();
    } else if (c.fake && !c.poison) {
      if (winner === played.by) {
        const poison = { suit: c.suit, val: 2, ace: false, hearts: 0, fake: true, poison: true };
        (other === 'hoot' ? state.hootHand : state.hand).push(poison);
        log(`${other === 'hoot' ? 'Hoot recruits' : 'You recruit'} the “ace”. It is secretly a 2.`);
      } else {
        if (played.by === 'you') state.you = Math.max(0, state.you - 2);
        else state.hoot = Math.max(0, state.hoot - 2);
        log(`Exposed! The fake ace loses — ${played.by === 'you' ? 'you pay' : 'Hoot pays'} −2.`);
      }
    }
  }
  state.phase = 'anim';
  render();
  setTimeout(() => nextTrick(loser), 1500);
}

function nextTrick(leader) {
  if (checkEnd()) { render(); return; }
  state.trick++;
  state.lead = null;
  state.resp = null;
  draw('you');
  draw('hoot');
  if (!state.hand.length && !state.hootHand.length) {
    if (state.you >= state.hoot) state.you = TARGET; else state.hoot = TARGET;
    checkEnd();
    render();
    return;
  }
  if (leader === 'hoot') {
    state.phase = 'respond';
    render();
    setTimeout(hootLead, 550);
  } else {
    state.phase = 'lead';
    banner('You lead. Reveal, sheathe, fake — or wait?');
    render();
  }
}

// Screenshot scenes: frozen, honest game states (no poster art).
function applyShot() {
  if (shot === 'cover') {
    banner('Hoot leads LEAF 6. Reveal the ace?');
    render();
  } else if (shot === 'choice') {
    // Mid-game: your ace came back wavering, Hoot leads his own ace.
    state.you = 12;
    state.hoot = 12;
    state.trick = 4;
    state.hand[0] = { ...card('STAR', 8), hearts: 2 };
    state.hootHand[0] = { ...card('FLAME', 8), hearts: 2 };
    state.lead = { card: { ...card('MOON', 8), hearts: 3 }, by: 'hoot' };
    banner('Hoot reveals his MOON ace. Yours came back ♥♥ — answer it?');
    log('Your STAR ace defected, won for Hoot, and came back WAVERING.');
    log('Win this and it wakes his again at ♥ TRAITOR.');
    render();
  } else if (shot === 'traitor') {
    state.you = 15;
    state.hoot = 12;
    state.trick = 7;
    state.hand[0] = { ...card('STAR', 8), hearts: 1 };
    state.lead = { card: card('MOON', 6), by: 'hoot' };
    state.resp = { card: { ...card('STAR', 8), hearts: 1 }, by: 'you' };
    state.hand = state.hand.slice(1);
    state.hoot = 15;
    state.phase = 'anim';
    banner('♥ THE STAR ACE FLIPS MID-TRICK!', true);
    $('stamp').hidden = false;
    $('speech').hidden = false;
    log('15–15. You played the ♥ ace. It works for him now.');
    log('Sheathe the ♥ ace. Always.');
    render();
  } else if (shot === 'win') {
    state.you = 18;
    state.hoot = 15;
    state.stats = { revealed: 3, defected: 4, flips: 1, sheathed: 2, fakes: 1 };
    render();
    checkEnd();
  } else if (shot === 'lose') {
    state.you = 12;
    state.hoot = 18;
    state.stats = { revealed: 4, defected: 5, flips: 2, sheathed: 0, fakes: 1 };
    render();
    checkEnd();
  }
}

$('crown-btn').addEventListener('click', () => { state.crownMode = !state.crownMode; render(); });
$('restart-btn').addEventListener('click', () => reset());
$('again-btn').addEventListener('click', () => reset());
$('mute-btn').addEventListener('click', () => {
  muted = !muted;
  $('mute-btn').textContent = muted ? 'SOUND OFF' : 'SOUND ON';
});
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '5') play(Number(e.key) - 1);
  else if (e.key === 'f' || e.key === 'F') $('crown-btn').click();
  else if (e.key === 'r' || e.key === 'R') reset();
  else if (e.key === 'm' || e.key === 'M') $('mute-btn').click();
});

reset();
applyShot();
