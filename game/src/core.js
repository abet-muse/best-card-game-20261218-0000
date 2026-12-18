// LOAN SHARK DECK — pure logic core, no DOM.
// Every point you win is borrowed: winning a trick takes a loan from the
// shark (bigger winning card = bigger loan, sooner due). Losing a trick
// repays 3 but feeds Hoot +3. An IOU that expires is collected by bite:
// -(IOU+2) points and your best card eaten. Debt sets the fin tier:
// 0-3 FAR, 4-7 CIRCLING, 8+ JAWS OPEN (+1 interest every trick).
// First to 21 wins — if the shark lets you keep it.

export const SUITS = [
  { n: 'STAR', i: '★', bg: '#5a3708', fg: '#ffbe28' },
  { n: 'MOON', i: '☾', bg: '#1c2254', fg: '#96dcff' },
  { n: 'LEAF', i: '♣', bg: '#124622', fg: '#6edc6e' },
  { n: 'FLAME', i: '♦', bg: '#60160e', fg: '#ff6e32' },
];
// STAR > FLAME > LEAF > MOON > STAR, counter-suit counts +4.
export const BEATS = { 0: 3, 3: 2, 2: 1, 1: 0 };
export const TARGET = 21;
export const REPAY = 3;
export const HOOT_WIN = 3;
export const JAWS_AT = 8;
export const TIER_LABEL = ['', 'FAR', 'CIRCLING', 'JAWS OPEN'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Borrow terms by the winning card's printed value.
export function loanTerms(v) {
  if (v <= 3) return { amt: 2, due: 5 };
  if (v <= 6) return { amt: 3, due: 4 };
  return { amt: 5, due: 3 };
}
export function effValue(card, vsCard) {
  return card.v + (BEATS[card.s] === vsCard.s ? 4 : 0);
}
export function debtOf(g) { return g.ious.reduce((a, x) => a + x.amt, 0); }
export function finTier(debt) { return debt <= 3 ? 1 : debt < JAWS_AT ? 2 : 3; }

function freshDeck(rng) {
  const d = [];
  for (let s = 0; s < 4; s++) for (let v = 1; v <= 8; v++) d.push({ s, v });
  for (let i = d.length - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
function draw(g, hand) {
  if (g.deck.length < 6) g.deck = freshDeck(g.rng);
  while (hand.length < 5) hand.push(g.deck.pop());
}

// Hoot leads with intent: when your debt is heavy or an IOU is about to
// expire he leads high, forcing an expensive win or a painful repay.
// Otherwise he leads cheap and lets you hang yourself. His next lead's
// suit is always peekable (intent chip), so the pressure is countable.
function chooseLead(g) {
  const debt = debtOf(g);
  const urgent = g.ious.some((x) => x.due <= 1);
  const sorted = [...g.hootHand].sort((a, b) => a.v - b.v);
  let pick;
  if ((debt >= JAWS_AT || urgent) && g.rng() < 0.55) {
    pick = sorted[sorted.length - 1 - ((g.rng() * 2) | 0)]; // top-2 card
  } else if (g.you >= 17 && g.rng() < 0.5) {
    pick = sorted[sorted.length - 1]; // defend the finish line
  } else {
    pick = sorted[(g.rng() * Math.min(3, sorted.length)) | 0]; // cheap lead
  }
  g.hootHand.splice(g.hootHand.indexOf(pick), 1);
  return pick;
}
function nextLead(g) {
  g.lead = chooseLead(g);
  draw(g, g.hootHand);
  g.nextSuit = g.hootHand[0] ? g.hootHand[0].s : null;
}

// Mid-game start: you already owe the shark. First card is a decision.
export function createGame(seed) {
  const g = {
    rng: mulberry32(seed == null ? (Math.random() * 1e9) | 0 : seed),
    you: 8, hoot: 9,
    ious: [{ amt: 4, due: 3 }],
    deck: [], hand: [], hootHand: [], lead: null, nextSuit: null,
    over: false, winner: null,
    tricks: 0, bites: 0, borrowed: 0, repaid: 0,
  };
  g.deck = freshDeck(g.rng);
  draw(g, g.hand);
  draw(g, g.hootHand);
  nextLead(g);
  return g;
}

// What happens if you play hand[idx] against the lead — shown on the card.
export function preview(g, idx) {
  const c = g.hand[idx];
  if (effValue(c, g.lead) > g.lead.v) {
    const t = loanTerms(c.v);
    return { win: true, amt: t.amt, due: t.due, text: `WIN +${t.amt} · IOU due ${t.due}` };
  }
  const repay = Math.min(REPAY, debtOf(g));
  return { win: false, repay, text: repay > 0 ? `LOSE · repay ${repay}` : 'LOSE · no debt' };
}

// Play one trick. Returns an event list for UI narration/animation.
export function playCard(g, idx) {
  if (g.over || idx < 0 || idx >= g.hand.length) return [];
  const ev = [];
  const card = g.hand.splice(idx, 1)[0];
  const p = preview({ hand: [card], lead: g.lead, ious: g.ious }, 0);
  g.tricks++;
  if (p.win) {
    g.you += p.amt;
    g.borrowed += p.amt;
    g.ious.push({ amt: p.amt, due: p.due });
    ev.push({ t: 'borrow', amt: p.amt, due: p.due, card });
  } else {
    let r = p.repay;
    while (r > 0 && g.ious.length) {
      const take = Math.min(r, g.ious[0].amt);
      g.ious[0].amt -= take; r -= take;
      if (g.ious[0].amt === 0) g.ious.shift();
    }
    g.repaid += p.repay;
    g.hoot += HOOT_WIN;
    ev.push({ t: 'repay', amt: p.repay, card });
  }
  // Interest: at JAWS tier the shark adds +1 to your oldest IOU every trick.
  if (debtOf(g) >= JAWS_AT && g.ious.length) {
    g.ious[0].amt += 1;
    ev.push({ t: 'interest', amt: 1 });
  }
  // IOUs tick down; an expired IOU is collected by bite.
  const kept = [];
  for (const iou of g.ious) {
    iou.due -= 1;
    if (iou.due < 0) {
      g.bites++;
      const penalty = iou.amt + 2;
      g.you -= penalty;
      let eaten = null;
      if (g.hand.length) {
        let bi = 0;
        g.hand.forEach((c, i) => { if (c.v > g.hand[bi].v) bi = i; });
        eaten = g.hand.splice(bi, 1)[0];
      }
      ev.push({ t: 'bite', amt: iou.amt, penalty, eaten });
    } else kept.push(iou);
  }
  g.ious = kept;
  draw(g, g.hand);
  if (g.you >= TARGET && g.hoot < TARGET) { g.over = true; g.winner = 'you'; }
  else if (g.hoot >= TARGET) { g.over = true; g.winner = 'hoot'; }
  else nextLead(g);
  ev.push({ t: 'state', you: g.you, hoot: g.hoot, debt: debtOf(g), tier: finTier(debtOf(g)) });
  return ev;
}
