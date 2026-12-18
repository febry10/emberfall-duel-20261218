// Emberfall Duel — card catalogue and deck builder.
// Four suits, told apart by colour AND shape. Fourteen original card designs.
// No card here copies any commercial game: every name, number and line is ours.

export const SUITS = {
  ember: { key: 'ember', name: 'Ember', glyph: '▲', color: '#ff5a3c', dark: '#a11f0e', ink: '#ffd9cf' },
  tide: { key: 'tide', name: 'Tide', glyph: '≈', color: '#38a8ff', dark: '#0b4f8a', ink: '#d3ecff' },
  thorn: { key: 'thorn', name: 'Thorn', glyph: '✿', color: '#4ecb5d', dark: '#14632a', ink: '#d8f7dc' },
  stone: { key: 'stone', name: 'Stone', glyph: '◆', color: '#ffc53d', dark: '#8a6100', ink: '#fff3cf' },
};

// One design: id, suit, cost in energy, and what it does when played.
// power means damage for Ember/Thorn, heal for Tide, shield for Stone.
// poison ticks at the start of the afflicted side's turn. draw pulls cards.
export const CARD_DEFS = [
  { id: 'ember-slash', name: 'Ember Slash', suit: 'ember', cost: 1, power: 3, kind: 'damage', text: 'Deal 3 damage.' },
  { id: 'cinder-burst', name: 'Cinder Burst', suit: 'ember', cost: 2, power: 5, kind: 'damage', text: 'Deal 5 damage.' },
  { id: 'flame-lash', name: 'Flame Lash', suit: 'ember', cost: 3, power: 7, kind: 'damage', text: 'Deal 7 damage.' },
  { id: 'inferno-roar', name: 'Inferno Roar', suit: 'ember', cost: 5, power: 11, kind: 'damage', text: 'Deal 11 damage.' },
  { id: 'tide-mend', name: 'Tide Mend', suit: 'tide', cost: 2, power: 6, kind: 'heal', text: 'Restore 6 life.' },
  { id: 'deep-draught', name: 'Deep Draught', suit: 'tide', cost: 1, power: 0, kind: 'draw', draw: 2, text: 'Draw 2 cards.' },
  { id: 'healing-rain', name: 'Healing Rain', suit: 'tide', cost: 3, power: 9, kind: 'heal', text: 'Restore 9 life.' },
  { id: 'flood-surge', name: 'Flood Surge', suit: 'tide', cost: 4, power: 4, kind: 'damage-draw', draw: 1, text: 'Deal 4 damage. Draw 1 card.' },
  { id: 'thorn-prick', name: 'Thorn Prick', suit: 'thorn', cost: 1, power: 2, kind: 'poison', poison: 2, text: 'Deal 2 damage. Poison 2.' },
  { id: 'briar-snare', name: 'Briar Snare', suit: 'thorn', cost: 2, power: 3, kind: 'poison', poison: 3, text: 'Deal 3 damage. Poison 3.' },
  { id: 'leech-vine', name: 'Leech Vine', suit: 'thorn', cost: 3, power: 4, kind: 'drain', text: 'Deal 4 damage. Heal 4.' },
  { id: 'stone-wall', name: 'Stone Wall', suit: 'stone', cost: 1, power: 5, kind: 'shield', text: 'Gain 5 shield.' },
  { id: 'emberguard', name: 'Emberguard', suit: 'stone', cost: 2, power: 8, kind: 'shield', text: 'Gain 8 shield.' },
  { id: 'bastion-oath', name: 'Bastion Oath', suit: 'stone', cost: 3, power: 6, kind: 'shield-draw', draw: 1, text: 'Gain 6 shield. Draw 1 card.' },
];

// How many copies of each design go into a 30-card deck.
const DECK_COUNTS = {
  'ember-slash': 3, 'cinder-burst': 3, 'flame-lash': 2, 'inferno-roar': 1,
  'tide-mend': 3, 'deep-draught': 2, 'healing-rain': 2, 'flood-surge': 1,
  'thorn-prick': 3, 'briar-snare': 2, 'leech-vine': 2,
  'stone-wall': 3, 'emberguard': 2, 'bastion-oath': 1,
};

export const DECK_SIZE = 30;
export const HAND_LIMIT = 7;
export const MAX_LIFE = 30;
export const MAX_ENERGY = 10;
export const MAX_SHIELD = 12;

/** Small seeded RNG (mulberry32) so screenshot setups are reproducible. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build a fresh 30-card deck: one card object per copy, each with a unique uid. */
export function buildDeck(rng) {
  const deck = [];
  let uid = 0;
  for (const def of CARD_DEFS) {
    const count = DECK_COUNTS[def.id] ?? 0;
    for (let i = 0; i < count; i++) {
      deck.push({ ...def, uid: `c${uid++}` });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardDef(id) {
  return CARD_DEFS.find((d) => d.id === id);
}
