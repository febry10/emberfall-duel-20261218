// Emberfall Duel — the Tide Warden's mind.
// A readable opponent: you can see what it wants and play around it.
//   1. If it can finish you this turn, it does.
//   2. If its life is low (12 or less), it heals or shields first.
//   3. Otherwise it spends energy on the biggest damage it can afford,
//      and it chases the Kindle combo: a second card of the same suit.
//   4. It never plays a card it cannot pay for.

import { playCard } from './state.js';

const LOW_LIFE = 12;

/** Score one playable card for the Warden. Higher is better. */
export function scoreCard(game, card, warden, knight) {
  const kindle = warden.playedThisTurn.includes(card.suit);
  const power = card.power + (kindle ? 2 : 0);
  let score = 0;
  switch (card.kind) {
    case 'damage':
    case 'damage-draw':
      score = power * 2 + (card.draw ? 3 : 0);
      if (knight.life - power <= 0) score += 1000; // lethal: take it
      break;
    case 'poison':
      score = power * 2 + card.poison * 3;
      break;
    case 'drain':
      score = power * 2 + (warden.life < 20 ? power : 0);
      break;
    case 'heal':
      score = warden.life <= LOW_LIFE ? 40 + power * 2 : power * 0.4;
      break;
    case 'draw':
      score = warden.hand.length <= 2 ? 14 : 5;
      break;
    case 'shield':
      score = knight.life >= warden.life ? 10 + power : 4 + power * 0.5;
      if (warden.life <= LOW_LIFE) score += 20;
      break;
    case 'shield-draw':
      score = 12 + power + (warden.life <= LOW_LIFE ? 20 : 0);
      break;
    default:
      score = 1;
  }
  if (kindle) score += 12; // chase the Kindle combo
  if (card.cost > 0) score -= card.cost * 0.5; // prefer efficient cards
  return score;
}

/**
 * Play the Warden's whole turn, one card at a time, with a beat between
 * plays so the player can follow it. `onStep` is called after each play
 * (for the view to re-render); `done` when the turn ends.
 * Returns a stop function.
 */
export function playOpponentTurn(game, onStep, done) {
  const warden = game.opponent;
  const knight = game.player;
  const timers = [];
  let stopped = false;
  let played = 0; // cards the Warden has played this turn

  function step() {
    if (stopped) return;
    if (game.phase !== 'opponent' || game.phase === 'won' || game.phase === 'lost') {
      finish();
      return;
    }
    const playable = warden.hand.filter((c) => c.cost <= warden.energy);
    if (playable.length === 0) {
      finish();
      return;
    }
    let best = null;
    let bestScore = -Infinity;
    for (const card of playable) {
      const s = scoreCard(game, card, warden, knight);
      if (s > bestScore) {
        bestScore = s;
        best = card;
      }
    }
    // The Warden is strong but beatable: after two good plays it rests on
    // a weak hand instead of squeezing every last point of value.
    if (played >= 2 && bestScore < 14) {
      finish();
      return;
    }
    // Stop spending once the turn is clearly spent: keep at least one
    // cheap card in hand when the best play is weak and energy is low.
    if (bestScore < 6 && warden.hand.length > 3 && warden.energy <= 1) {
      finish();
      return;
    }
    const res = playCard(game, warden, knight, best.uid);
    if (!res.ok) {
      finish();
      return;
    }
    played++;
    onStep(best, res);
    if (game.phase === 'won' || game.phase === 'lost') {
      finish();
      return;
    }
    timers.push(setTimeout(step, 650));
  }

  function finish() {
    if (stopped) return;
    stopped = true;
    for (const t of timers) clearTimeout(t);
    done();
  }

  timers.push(setTimeout(step, 700));
  return () => { stopped = true; for (const t of timers) clearTimeout(t); };
}

/** One greedy Warden turn with no timers, for headless play-tests. */
export function playOpponentTurnSync(game) {
  const warden = game.opponent;
  const knight = game.player;
  let guard = 0;
  let played = 0;
  while (game.phase === 'opponent' && guard++ < 20) {
    const playable = warden.hand.filter((c) => c.cost <= warden.energy);
    if (playable.length === 0) break;
    let best = null;
    let bestScore = -Infinity;
    for (const card of playable) {
      const s = scoreCard(game, card, warden, knight);
      if (s > bestScore) { bestScore = s; best = card; }
    }
    if (played >= 2 && bestScore < 14) break;
    if (bestScore < 6 && warden.hand.length > 3 && warden.energy <= 1) break;
    if (!playCard(game, warden, knight, best.uid).ok) break;
    played++;
  }
}
