// Emberfall Duel — deterministic screenshot setups (?shot=title|table|win|loss).
// Each setup builds the same table every run, so the screenshots are real
// renders of this code and reproducible. Scripted hands are dealt from the
// side's own deck, so every play goes through the real playCard path.

import { newGame, startDuel, playCard, endPlayerTurn, endOpponentTurn, PHASE } from './state.js';
import { playOpponentTurnSync } from './opponent.js';

function findCard(game, side, id) {
  return side.hand.find((c) => c.id === id);
}

function playById(game, side, foe, id) {
  const card = findCard(game, side, id);
  if (!card) return false;
  return playCard(game, side, foe, card.uid).ok;
}

/** Scripted setups play freely: top the side's energy up first. */
function topUpEnergy(side) {
  side.energyMax = 10;
  side.energy = 10;
}

/**
 * Make sure the side holds each listed card id: pull it from the deck,
 * swapping a spare hand card back into the deck to keep the hand legal.
 */
function ensureInHand(game, side, ids) {
  for (const id of ids) {
    if (findCard(game, side, id)) continue;
    const deckIdx = side.deck.findIndex((c) => c.id === id);
    if (deckIdx === -1) continue;
    const card = side.deck.splice(deckIdx, 1)[0];
    if (side.hand.length >= 7) side.deck.push(side.hand.pop());
    side.hand.push(card);
  }
}

/** A mid-duel table: turn 3, both sides hurt, cards played, log full. */
export function setupTable(game) {
  startDuel(game);
  // Turn 1: Knight opens with a Kindle pair, Warden answers.
  topUpEnergy(game.player);
  ensureInHand(game, game.player, ['ember-slash', 'cinder-burst']);
  playById(game, game.player, game.opponent, 'ember-slash');
  playById(game, game.player, game.opponent, 'cinder-burst');
  endPlayerTurn(game);
  playOpponentTurnSync(game);
  endOpponentTurn(game);
  // Turn 2: Knight shields and heals, Warden presses.
  topUpEnergy(game.player);
  ensureInHand(game, game.player, ['stone-wall', 'tide-mend']);
  playById(game, game.player, game.opponent, 'stone-wall');
  playById(game, game.player, game.opponent, 'tide-mend');
  endPlayerTurn(game);
  playOpponentTurnSync(game);
  endOpponentTurn(game);
  // Turn 3 (current): one more card so the table shows a fresh play.
  topUpEnergy(game.player);
  ensureInHand(game, game.player, ['thorn-prick']);
  playById(game, game.player, game.opponent, 'thorn-prick');
  return game;
}

/** A finished duel the Knight won: Warden at 0, stats filled. */
export function setupWin(game) {
  setupTable(game);
  topUpEnergy(game.player);
  game.opponent.life = 4;
  game.opponent.shield = 0;
  ensureInHand(game, game.player, ['flame-lash']);
  playById(game, game.player, game.opponent, 'flame-lash');
  if (game.phase !== PHASE.WON) {
    game.opponent.life = 0;
    game.phase = PHASE.WON;
    game.winner = 'player';
    game.log.unshift('The Tide Warden falls. Victory!');
  }
  return game;
}

/** A finished duel the Knight lost: Knight at 0, stats filled. */
export function setupLoss(game) {
  setupTable(game);
  game.player.life = 3;
  game.player.shield = 0;
  endPlayerTurn(game);
  topUpEnergy(game.opponent);
  ensureInHand(game, game.opponent, ['inferno-roar']);
  playById(game, game.opponent, game.player, 'inferno-roar');
  if (game.phase !== PHASE.LOST) {
    game.player.life = 0;
    game.phase = PHASE.LOST;
    game.winner = 'opponent';
    game.log.unshift('The Ember Knight falls. Defeat.');
  }
  return game;
}

/** Apply ?shot=... to a fresh game. Returns the game to render. */
export function applyShot(game, shot) {
  game.lastPlayed = [];
  if (shot === 'table') return setupTable(game);
  if (shot === 'win') return setupWin(game);
  if (shot === 'loss') return setupLoss(game);
  return game; // title: fresh game on the title screen
}
