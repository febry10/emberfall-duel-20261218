// Emberfall Duel — game state and turn rules.
// Pure logic, no DOM: the browser view and the headless play-test both drive it.
// Kindle: the second card of one suit played in the same turn gains +2 power.

import { buildDeck, makeRng, MAX_LIFE, MAX_ENERGY, MAX_SHIELD, HAND_LIMIT } from './cards.js';

export const PHASE = { TITLE: 'title', PLAYER: 'player', OPPONENT: 'opponent', WON: 'won', LOST: 'lost' };

export function createSide(name, title) {
  return {
    name, title,
    life: MAX_LIFE, shield: 0, poison: 0,
    energy: 0, energyMax: 0,
    deck: [], hand: [], discard: [],
    playedThisTurn: [], // suits played this turn, for the Kindle combo
    stats: { damageDealt: 0, cardsPlayed: 0, healed: 0, kindles: 0 },
  };
}

/** Start a fresh duel. seed drives the shuffle and the opening hands. */
export function newGame(seed = 20261218) {
  const rng = makeRng(seed);
  const game = {
    seed,
    phase: PHASE.TITLE,
    turn: 1,
    player: createSide('Ember Knight', 'You'),
    opponent: createSide('Tide Warden', 'Foe'),
    log: [],
    lastPlayed: [],
    winner: null,
    rng,
  };
  game.player.deck = buildDeck(rng);
  game.opponent.deck = buildDeck(rng);
  drawCards(game.player, 5);
  drawCards(game.opponent, 5);
  game.player.energyMax = 1; game.player.energy = 1;
  game.opponent.energyMax = 1; game.opponent.energy = 1;
  pushLog(game, 'The duel begins. Ember Knight faces the Tide Warden.');
  return game;
}

export function pushLog(game, text) {
  game.log.unshift(text);
  if (game.log.length > 8) game.log.length = 8;
}

export function drawCards(side, n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (side.hand.length >= HAND_LIMIT) break;
    if (side.deck.length === 0) {
      side.deck = shuffleCopy(side.discard);
      side.discard = [];
      if (side.deck.length === 0) break;
    }
    side.hand.push(side.deck.pop());
    drawn++;
  }
  return drawn;
}

function shuffleCopy(cards) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Poison ticks at the start of the afflicted side's turn. */
export function applyPoisonTick(game, side) {
  if (side.poison <= 0) return;
  const dmg = side.poison;
  hurt(game, side, dmg, true);
  side.poison = Math.max(0, side.poison - 1);
  pushLog(game, `${side.name} suffers ${dmg} poison.`);
}

function hurt(game, side, amount, isPoison = false) {
  const lifeBefore = side.life;
  let left = amount;
  let absorbed = 0;
  if (side.shield > 0) {
    absorbed = Math.min(side.shield, left);
    side.shield -= absorbed;
    left -= absorbed;
  }
  side.life = Math.max(0, side.life - left);
  const lost = lifeBefore - side.life;
  if (!isPoison) {
    if (lost === 0 && absorbed > 0) pushLog(game, `${side.name}'s shield absorbs ${absorbed} damage.`);
    else if (absorbed > 0) pushLog(game, `${side.name} takes ${lost} damage (${absorbed} absorbed by shield).`);
    else pushLog(game, `${side.name} takes ${amount} damage.`);
  }
  checkEnd(game);
}

function heal(side, amount, game) {
  const before = side.life;
  side.life = Math.min(MAX_LIFE, side.life + amount);
  const gained = side.life - before;
  side.stats.healed += gained;
  if (game) pushLog(game, `${side.name} restores ${gained} life.`);
  return gained;
}

function gainShield(side, amount, game) {
  const before = side.shield;
  side.shield = Math.min(MAX_SHIELD, side.shield + amount);
  if (game) pushLog(game, `${side.name} raises ${side.shield - before} shield.`);
}

function checkEnd(game) {
  if (game.phase === PHASE.WON || game.phase === PHASE.LOST) return;
  if (game.opponent.life <= 0) {
    game.phase = PHASE.WON;
    game.winner = 'player';
    pushLog(game, 'The Tide Warden falls. Victory!');
  } else if (game.player.life <= 0) {
    game.phase = PHASE.LOST;
    game.winner = 'opponent';
    pushLog(game, 'The Ember Knight falls. Defeat.');
  }
}

/**
 * Play a card from a side's hand. Returns { ok, reason, kindle }.
 * Kindle: second card of the same suit this turn gains +2 power.
 */
export function playCard(game, side, foe, cardUid) {
  if (game.phase !== PHASE.PLAYER && game.phase !== PHASE.OPPONENT) return { ok: false, reason: 'not-in-turn' };
  const idx = side.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return { ok: false, reason: 'not-in-hand' };
  const card = side.hand[idx];
  if (card.cost > side.energy) return { ok: false, reason: 'not-enough-energy' };

  const kindle = side.playedThisTurn.includes(card.suit);
  const power = card.power + (kindle ? 2 : 0);
  side.energy -= card.cost;
  side.hand.splice(idx, 1);
  side.discard.push(card);
  side.playedThisTurn.push(card.suit);
  side.stats.cardsPlayed++;
  game.lastPlayed.push({ who: side.name, card });
  if (game.lastPlayed.length > 4) game.lastPlayed.shift();
  if (kindle) {
    side.stats.kindles++;
    pushLog(game, `KINDLE! ${card.name} burns +2 (${power}).`);
  }

  switch (card.kind) {
    case 'damage':
      side.stats.damageDealt += power;
      hurt(game, foe, power);
      pushLog(game, `${side.name} plays ${card.name} — ${power} damage.`);
      break;
    case 'damage-draw':
      side.stats.damageDealt += power;
      hurt(game, foe, power);
      drawCards(side, card.draw);
      pushLog(game, `${side.name} plays ${card.name} — ${power} damage, draws ${card.draw}.`);
      break;
    case 'poison':
      side.stats.damageDealt += power;
      hurt(game, foe, power);
      foe.poison += card.poison + (kindle ? 1 : 0);
      pushLog(game, `${side.name} plays ${card.name} — ${power} damage, poison ${card.poison}.`);
      break;
    case 'drain':
      side.stats.damageDealt += power;
      hurt(game, foe, power);
      heal(side, power, game);
      pushLog(game, `${side.name} plays ${card.name} — drains ${power}.`);
      break;
    case 'heal':
      heal(side, power, game);
      pushLog(game, `${side.name} plays ${card.name} — heals ${power}.`);
      break;
    case 'draw':
      drawCards(side, card.draw);
      pushLog(game, `${side.name} plays ${card.name} — draws ${card.draw}.`);
      break;
    case 'shield':
      gainShield(side, power, game);
      pushLog(game, `${side.name} plays ${card.name} — shield ${power}.`);
      break;
    case 'shield-draw':
      gainShield(side, power, game);
      drawCards(side, card.draw);
      pushLog(game, `${side.name} plays ${card.name} — shield ${power}, draws ${card.draw}.`);
      break;
    default:
      break;
  }
  checkEnd(game);
  return { ok: true, kindle, card };
}

/** Begin a side's turn: poison tick, +1 max energy (cap 10), refill energy, draw 2. */
export function startTurn(game, side) {
  applyPoisonTick(game, side);
  if (game.phase === PHASE.WON || game.phase === PHASE.LOST) return;
  side.energyMax = Math.min(MAX_ENERGY, side.energyMax + 1);
  side.energy = side.energyMax;
  side.playedThisTurn = [];
  const drawn = drawCards(side, 2);
  pushLog(game, `${side.name}'s turn ${game.turn}: ${side.energy} energy, draws ${drawn}.`);
}

/** End the player's turn and hand the table to the Warden. */
export function endPlayerTurn(game) {
  if (game.phase !== PHASE.PLAYER) return false;
  game.phase = PHASE.OPPONENT;
  game.turn++;
  startTurn(game, game.opponent);
  return true;
}

/** Hand the table back to the player after the Warden's turn. */
export function endOpponentTurn(game) {
  if (game.phase !== PHASE.OPPONENT) return false;
  game.phase = PHASE.PLAYER;
  startTurn(game, game.player);
  return true;
}

/** Begin the duel from the title screen. */
export function startDuel(game) {
  if (game.phase !== PHASE.TITLE) return;
  game.phase = PHASE.PLAYER;
  pushLog(game, 'Your move, Ember Knight. Play a card or end the turn.');
}
