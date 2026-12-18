// Emberfall Duel — the table: DOM rendering, overlays and flourish.
// Every card is a DOM element so it stays crisp and readable at any size.

import { SUITS, MAX_LIFE, MAX_ENERGY } from './cards.js';
import { PHASE } from './state.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function lifeBar(side) {
  const wrap = el('div', 'lifebar');
  const fill = el('div', 'lifebar-fill');
  fill.style.width = `${Math.max(0, (side.life / MAX_LIFE) * 100)}%`;
  if (side.life <= 10) fill.classList.add('low');
  wrap.appendChild(fill);
  const label = el('span', 'lifebar-label', `${side.life} / ${MAX_LIFE}`);
  wrap.appendChild(label);
  return wrap;
}

function energyPips(side) {
  const wrap = el('div', 'energy');
  for (let i = 0; i < MAX_ENERGY; i++) {
    const pip = el('span', 'pip');
    if (i < side.energyMax) pip.classList.add('maxed');
    if (i < side.energy) pip.classList.add('lit');
    wrap.appendChild(pip);
  }
  const label = el('span', 'energy-label', `${side.energy}/${side.energyMax} energy`);
  wrap.appendChild(label);
  return wrap;
}

function shieldPill(side) {
  if (side.shield <= 0 && side.poison <= 0) return null;
  const pill = el('div', 'status-pills');
  if (side.shield > 0) pill.appendChild(el('span', 'pill shield', `🛡 ${side.shield} shield`));
  if (side.poison > 0) pill.appendChild(el('span', 'pill poison', `☠ ${side.poison} poison`));
  return pill;
}

/** One face-up card. `onPlay` fires when it is clicked (player hand only). */
export function cardElement(card, opts = {}) {
  const suit = SUITS[card.suit];
  const node = el('article', `card suit-${card.suit}`);
  node.dataset.uid = card.uid;
  node.style.setProperty('--suit', suit.color);
  node.style.setProperty('--suit-dark', suit.dark);
  node.style.setProperty('--suit-ink', suit.ink);
  if (opts.playable === false) node.classList.add('unaffordable');
  if (opts.small) node.classList.add('mini');

  const cost = el('div', 'card-cost', String(card.cost));
  cost.title = `${card.cost} energy`;
  node.appendChild(cost);

  const glyph = el('div', 'card-glyph', suit.glyph);
  node.appendChild(glyph);

  const name = el('h3', 'card-name', card.name);
  node.appendChild(name);

  const power = el('div', 'card-power', String(card.power));
  power.title = powerLabel(card);
  node.appendChild(power);
  node.appendChild(el('div', 'card-power-word', powerLabel(card)));

  node.appendChild(el('p', 'card-text', card.text));
  node.appendChild(el('div', 'card-suit', `${suit.glyph} ${suit.name}`));

  if (opts.onPlay) {
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', `${card.name}, cost ${card.cost}, ${card.text}`);
    node.addEventListener('click', () => opts.onPlay(card));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opts.onPlay(card); }
    });
  }
  return node;
}

export function powerLabel(card) {
  switch (card.kind) {
    case 'damage': case 'damage-draw': return 'DMG';
    case 'poison': return 'DMG';
    case 'drain': return 'DRAIN';
    case 'heal': return 'HEAL';
    case 'draw': return 'DRAW';
    case 'shield': case 'shield-draw': return 'SHIELD';
    default: return 'PWR';
  }
}

/** One face-down card back for the Warden's hand. */
export function cardBackElement() {
  const node = el('div', 'card card-back');
  node.appendChild(el('div', 'card-back-glyph', '≈'));
  node.appendChild(el('div', 'card-back-word', 'TIDE'));
  return node;
}

/**
 * Render the whole table into #table. `hooks` carries the callbacks the
 * view needs: onPlayCard, onEndTurn, onStart, onRestart, onToggleMute.
 */
export function renderTable(game, hooks, muted) {
  const root = document.getElementById('table');
  root.innerHTML = '';

  // ---- top bar ----
  const top = el('header', 'topbar');
  top.appendChild(el('div', 'brand', '🔥 EMBERFALL DUEL'));
  const turnInfo = el('div', 'turn-info');
  turnInfo.textContent = game.phase === PHASE.TITLE ? 'A duel of ember and tide'
    : game.phase === PHASE.WON ? 'Victory'
    : game.phase === PHASE.LOST ? 'Defeat'
    : game.phase === PHASE.PLAYER ? `Your turn — Turn ${game.turn}`
    : `Tide Warden is thinking… — Turn ${game.turn}`;
  top.appendChild(turnInfo);
  const topBtns = el('div', 'top-buttons');
  const muteBtn = el('button', 'icon-btn', muted ? '🔇 Sound off' : '🔊 Sound on');
  muteBtn.addEventListener('click', hooks.onToggleMute);
  const restartBtn = el('button', 'icon-btn', '↻ Restart');
  restartBtn.addEventListener('click', hooks.onRestart);
  topBtns.appendChild(muteBtn);
  topBtns.appendChild(restartBtn);
  top.appendChild(topBtns);
  root.appendChild(top);

  // ---- opponent row ----
  const foe = el('section', 'side foe-side');
  const foeHead = el('div', 'side-head');
  const foeAvatar = el('div', 'avatar foe-avatar', '≈');
  foeHead.appendChild(foeAvatar);
  const foeMeta = el('div', 'side-meta');
  foeMeta.appendChild(el('div', 'side-name', 'Tide Warden'));
  foeMeta.appendChild(el('div', 'side-sub', 'Rival of the deep current'));
  foeHead.appendChild(foeMeta);
  foeHead.appendChild(lifeBar(game.opponent));
  const foePills = shieldPill(game.opponent);
  if (foePills) foeHead.appendChild(foePills);
  foe.appendChild(foeHead);
  const foeHand = el('div', 'hand foe-hand');
  for (let i = 0; i < game.opponent.hand.length; i++) foeHand.appendChild(cardBackElement());
  foe.appendChild(foeHand);
  const foeEnergy = el('div', 'side-energy');
  foeEnergy.appendChild(el('span', 'side-energy-label', 'Warden energy'));
  foeEnergy.appendChild(energyPips(game.opponent));
  foe.appendChild(foeEnergy);
  root.appendChild(foe);

  // ---- middle: played cards + duel log ----
  const mid = el('section', 'middle');
  const played = el('div', 'played');
  played.appendChild(el('div', 'played-title', 'LAST PLAYED'));
  const playedRow = el('div', 'played-row');
  const last = game.lastPlayed || [];
  if (last.length === 0) {
    playedRow.appendChild(el('div', 'played-empty', 'No cards played yet — play a card to open the duel.'));
  } else {
    for (const entry of last.slice(-2)) {
      const wrap = el('div', 'played-card');
      wrap.appendChild(el('div', 'played-who', entry.who));
      wrap.appendChild(cardElement(entry.card, { small: true }));
      playedRow.appendChild(wrap);
    }
  }
  played.appendChild(playedRow);
  mid.appendChild(played);

  const logBox = el('div', 'log');
  logBox.appendChild(el('div', 'log-title', 'DUEL LOG'));
  const logList = el('div', 'log-list');
  for (const line of game.log) logList.appendChild(el('div', 'log-line', line));
  logBox.appendChild(logList);
  mid.appendChild(logBox);
  root.appendChild(mid);

  // ---- player row ----
  const me = el('section', 'side me-side');
  const meHead = el('div', 'side-head');
  const meAvatar = el('div', 'avatar me-avatar', '▲');
  meHead.appendChild(meAvatar);
  const meMeta = el('div', 'side-meta');
  meMeta.appendChild(el('div', 'side-name', 'Ember Knight'));
  meMeta.appendChild(el('div', 'side-sub', 'You — keeper of the last ember'));
  meHead.appendChild(meMeta);
  meHead.appendChild(lifeBar(game.player));
  const mePills = shieldPill(game.player);
  if (mePills) meHead.appendChild(mePills);
  me.appendChild(meHead);

  const controls = el('div', 'player-controls');
  const deckInfo = el('div', 'deck-info', `Deck ${game.player.deck.length} · Discard ${game.player.discard.length}`);
  controls.appendChild(deckInfo);
  const myEnergy = el('div', 'side-energy player-energy');
  myEnergy.appendChild(el('span', 'side-energy-label', 'Your energy'));
  myEnergy.appendChild(energyPips(game.player));
  controls.appendChild(myEnergy);
  const kindleHint = el('div', 'kindle-hint', 'KINDLE: play 2 cards of one suit in a turn — the 2nd gains +2');
  controls.appendChild(kindleHint);
  const endBtn = el('button', 'end-turn');
  endBtn.textContent = game.phase === PHASE.PLAYER ? 'End Turn  ⏎' : game.phase === PHASE.TITLE ? 'Begin the duel' : 'Duel over';
  endBtn.disabled = game.phase !== PHASE.PLAYER;
  endBtn.addEventListener('click', hooks.onEndTurn);
  controls.appendChild(endBtn);
  me.appendChild(controls);

  const myHand = el('div', 'hand my-hand');
  game.player.hand.forEach((card, i) => {
    const playable = game.phase === PHASE.PLAYER && card.cost <= game.player.energy;
    const node = cardElement(card, { playable, onPlay: (c) => hooks.onPlayCard(c) });
    node.style.setProperty('--i', String(i));
    const key = el('span', 'card-key', String(i + 1));
    node.appendChild(key);
    myHand.appendChild(node);
  });
  me.appendChild(myHand);
  root.appendChild(me);

  // ---- overlays ----
  if (game.phase === PHASE.TITLE) root.appendChild(titleOverlay(game, hooks));
  if (game.phase === PHASE.WON) root.appendChild(endOverlay(game, hooks, true));
  if (game.phase === PHASE.LOST) root.appendChild(endOverlay(game, hooks, false));
}

function titleOverlay(game, hooks) {
  const ov = el('div', 'overlay title-overlay');
  const panel = el('div', 'overlay-panel title-panel');
  panel.appendChild(el('div', 'title-emblem', '▲ ≈ ✿ ◆'));
  panel.appendChild(el('h1', 'game-title', 'EMBERFALL DUEL'));
  panel.appendChild(el('p', 'game-tagline', 'A card duel of ember and tide. Outplay the Tide Warden before your flame goes out.'));
  const rules = el('ul', 'how-to');
  rules.appendChild(el('li', null, 'Both duelists have 30 life. Reduce the Warden to 0 to win.'));
  rules.appendChild(el('li', null, 'Energy grows each turn (1 → 10). Every card costs energy.'));
  rules.appendChild(el('li', null, 'KINDLE: play 2 cards of one suit in a turn — the 2nd gains +2 power.'));
  rules.appendChild(el('li', null, 'Suits: ▲ Ember burns · ≈ Tide heals · ✿ Thorn poisons · ◆ Stone shields.'));
  rules.appendChild(el('li', null, 'Click a card or press 1–7 to play it. Enter ends your turn.'));
  panel.appendChild(rules);
  const start = el('button', 'big-btn', '⚔ Start the duel');
  start.addEventListener('click', hooks.onStart);
  panel.appendChild(start);
  panel.appendChild(el('p', 'title-foot', 'An original game — its cards, art and sounds are made for this duel.'));
  ov.appendChild(panel);
  return ov;
}

function endOverlay(game, hooks, won) {
  const ov = el('div', 'overlay end-overlay');
  const panel = el('div', 'overlay-panel end-panel');
  panel.appendChild(el('h1', won ? 'end-title win' : 'end-title lose', won ? '★ VICTORY ★' : 'DEFEAT'));
  panel.appendChild(el('p', 'end-sub', won
    ? 'The Tide Warden bows to the ember. The flame endures.'
    : 'The tide swallows the last ember… this time. Duel again.'));
  const stats = el('div', 'end-stats');
  const p = game.player.stats;
  const o = game.opponent.stats;
  const rows = [
    ['Turns played', String(game.turn)],
    ['Your life left', `${game.player.life} / ${MAX_LIFE}`],
    ['Warden life left', `${game.opponent.life} / ${MAX_LIFE}`],
    ['Cards you played', String(p.cardsPlayed)],
    ['Damage you dealt', String(p.damageDealt)],
    ['Damage the Warden dealt', String(o.damageDealt)],
    ['Kindle combos you sparked', String(p.kindles)],
    ['Life you restored', String(p.healed)],
  ];
  for (const [k, v] of rows) {
    const row = el('div', 'stat-row');
    row.appendChild(el('span', 'stat-key', k));
    row.appendChild(el('span', 'stat-val', v));
    stats.appendChild(row);
  }
  panel.appendChild(stats);
  const again = el('button', 'big-btn', '↻ Duel again');
  again.addEventListener('click', hooks.onRestart);
  panel.appendChild(again);
  ov.appendChild(panel);
  if (won) launchConfetti(ov);
  return ov;
}

/** Simple falling-ember confetti for the win screen. */
export function launchConfetti(container) {
  const layer = el('div', 'confetti-layer');
  const colors = ['#ff5a3c', '#ffc53d', '#4ecb5d', '#38a8ff', '#ff8a5c'];
  for (let i = 0; i < 42; i++) {
    const piece = el('span', 'confetti');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${(Math.random() * 1.2).toFixed(2)}s`;
    piece.style.animationDuration = `${(2.2 + Math.random() * 1.8).toFixed(2)}s`;
    layer.appendChild(piece);
  }
  container.appendChild(layer);
}
