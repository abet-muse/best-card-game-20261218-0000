// opponent-ai.js — Professor Hoot has buried enough cards to know:
// winning a trick feeds the fox's graveyard, so he wins cheap, dumps
// junk to charge his own squad, and — his tell — when his graveyard
// sits at 2/3 he cannot resist losing one more card on purpose, even
// a fat one, to spring the revenge early. Spring it back on him.
import { TRICK_POINTS, SQUAD_SIZE, WIN_SCORE, projectedSteal }
  from "./graveyard.js";

// Value of burying `card` into a graveyard that currently holds `grave`:
// completing the squad is worth the steal swing (you gain it, they lose
// it); otherwise it is progress toward a squad, worth more the bigger
// the card that will rise with it.
function burialValue(grave, card) {
  if (grave.length + 1 >= SQUAD_SIZE)
    return projectedSteal(grave, card) * 2;
  return 1.1 + card.value * 0.22 + grave.length * 0.9;
}

// Score one candidate play. `lead` is the card already on the table, or
// null when choosing a lead (then winning is only probable, by value).
function scorePlay(card, lead, myGrave, foeGrave, myScore) {
  const spend = card.value * 0.32; // big cards are future tricks
  if (!lead) {
    const pWin = (card.value - 0.5) / 8;
    const winValue = TRICK_POINTS - burialValue(foeGrave, { value: 4 }) * 0.55;
    const loseValue = -TRICK_POINTS + burialValue(myGrave, card) * 0.8;
    return pWin * winValue + (1 - pWin) * loseValue - spend * 0.6;
  }
  if (card.value > lead.value) {
    // Win the trick — and bury their card in their graveyard.
    let v = TRICK_POINTS - burialValue(foeGrave, lead) - spend;
    if (myScore + TRICK_POINTS >= WIN_SCORE) v += 40;
    return v;
  }
  if (card.value < lead.value) {
    // Lose on purpose (or not): your discard joins your squad.
    let v = -TRICK_POINTS + burialValue(myGrave, card) - spend * 0.4;
    // Hoot's tell: at 2/3 he springs the squad now, fat card and all.
    if (myGrave.length === SQUAD_SIZE - 1) v += 1.6;
    return v;
  }
  // Tie: both cards are buried. Nobody scores; both squads grow.
  return burialValue(myGrave, card) - burialValue(foeGrave, lead) - spend * 0.4;
}

export function chooseOwlCard(hand, lead, owlGrave, foxGrave, owlScore) {
  let best = hand[0], bestScore = -Infinity;
  for (const card of hand) {
    const s = scorePlay(card, lead, owlGrave, foxGrave, owlScore);
    if (s > bestScore) { bestScore = s; best = card; }
  }
  return best;
}

// The telegraph pill: what is stirring in Hoot's graveyard?
export function graveWarning(owlGrave, foxGrave) {
  if (owlGrave.length === SQUAD_SIZE - 1)
    return "⚠ Hoot's graveyard 2/3 — winning feeds his squad!";
  if (foxGrave.length === SQUAD_SIZE - 1)
    return "your graveyard 2/3 — one more loss springs the trap";
  if (owlGrave.length === 1)
    return "something stirs in Hoot's graveyard… 1/3";
  return "the discards are watching…";
}

export function owlTaunt(steal) {
  if (steal >= 6) return "MY GLASSES! THE DISCARDS—!";
  if (steal >= 5) return "H-HOOT?! They came BACK?!";
  if (steal >= 4) return "Those were MY discards!";
  return "Hoot. Buried is buried.";
}
