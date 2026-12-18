// Emberfall Duel — boot and input.
// Mouse: click a card to play it, click End Turn. Keyboard: 1–7 play a card,
// Enter/Space ends the turn, R restarts, M toggles sound.

import { newGame, startDuel, playCard, endPlayerTurn, endOpponentTurn, PHASE } from './state.js';
import { playOpponentTurn } from './opponent.js';
import { renderTable } from './view.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 20261218;

let game = newGame(seed);
let muted = false;
let opponentTimerStop = null;

if (shot) {
  game = applyShot(game, shot);
}

function render() {
  renderTable(game, hooks, muted);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = game.phase === PHASE.PLAYER
      ? `Your turn. ${game.player.energy} energy. Your life ${game.player.life}, Warden life ${game.opponent.life}.`
      : game.phase === PHASE.WON ? 'Victory. You won the duel.'
      : game.phase === PHASE.LOST ? 'Defeat. The Warden won the duel.'
      : game.phase === PHASE.OPPONENT ? 'The Tide Warden is playing.'
      : 'Emberfall Duel title screen.';
  }
}

function cancelOpponentTimer() {
  if (opponentTimerStop) {
    opponentTimerStop();
    opponentTimerStop = null;
  }
}

function runOpponentTurn() {
  cancelOpponentTimer();
  opponentTimerStop = playOpponentTurn(
    game,
    (card, res) => {
      if (res.kindle) sfx.kindle();
      else if (card.kind === 'heal') sfx.heal();
      else if (card.kind === 'shield' || card.kind === 'shield-draw') sfx.shield();
      else sfx.damage();
      render();
    },
    () => {
      opponentTimerStop = null;
      if (game.phase === PHASE.WON || game.phase === PHASE.LOST) {
        if (game.phase === PHASE.WON) sfx.win();
        else sfx.lose();
        render();
        return;
      }
      endOpponentTurn(game);
      sfx.turn();
      render();
    },
  );
}

const hooks = {
  onPlayCard(card) {
    if (game.phase !== PHASE.PLAYER) return;
    const res = playCard(game, game.player, game.opponent, card.uid);
    if (!res.ok) {
      sfx.error();
      return;
    }
    if (res.kindle) sfx.kindle();
    else if (card.kind === 'heal') sfx.heal();
    else if (card.kind === 'shield' || card.kind === 'shield-draw') sfx.shield();
    else if (card.kind === 'draw' || card.kind === 'damage-draw' || card.kind === 'shield-draw') sfx.draw();
    else sfx.damage();
    render();
    if (game.phase === PHASE.WON) sfx.win();
    if (game.phase === PHASE.LOST) sfx.lose();
  },

  onEndTurn() {
    if (game.phase !== PHASE.PLAYER) return;
    if (endPlayerTurn(game)) {
      sfx.turn();
      render();
      runOpponentTurn();
    }
  },

  onStart() {
    startDuel(game);
    sfx.turn();
    render();
  },

  onRestart() {
    cancelOpponentTimer();
    game = newGame(seed);
    if (shot) game = applyShot(game, shot);
    render();
  },

  onToggleMute() {
    muted = setMuted(!muted);
    render();
  },
};

window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    hooks.onToggleMute();
    return;
  }
  if (e.key === 'r' || e.key === 'R') {
    hooks.onRestart();
    return;
  }
  if (game.phase === PHASE.TITLE && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    hooks.onStart();
    return;
  }
  if (game.phase === PHASE.PLAYER) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      hooks.onEndTurn();
      return;
    }
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= 7) {
      const card = game.player.hand[n - 1];
      if (card) hooks.onPlayCard(card);
    }
  }
  if ((game.phase === PHASE.WON || game.phase === PHASE.LOST) && e.key === 'Enter') {
    hooks.onRestart();
  }
});

render();
