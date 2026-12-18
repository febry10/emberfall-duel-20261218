# Emberfall Duel

A complete, original card battler for the make.fun **"Make the best card game"** bounty
(`best-card-game-20261218-0000`). Ember Knight vs Tide Warden — 30 life each, a 30-card deck,
four suits, and a Kindle combo that rewards playing two cards of one suit in a turn.

## How to play

- **Goal:** reduce the Tide Warden to 0 life before yours reaches 0.
- **Energy:** starts at 1, grows +1 each turn (max 10). Every card costs energy.
- **Draw:** 2 cards at the start of your turn. Hand limit 7.
- **KINDLE:** play 2 cards of the same suit in one turn — the second gains **+2 power**.
- **Suits** (told apart by colour *and* shape):
  - ▲ **Ember** (red) — direct damage
  - ≈ **Tide** (blue) — healing and card draw
  - ✿ **Thorn** (green) — damage plus poison, and life drain
  - ◆ **Stone** (amber) — shield
- **The Warden reads back:** it finishes you when it can, heals and shields when its life
  is low, chases Kindle combos, and never plays a card it cannot afford.
- **Controls:** click a card (or press `1`–`7`) to play it, `Enter` to end the turn,
  `R` to restart, `M` to mute.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — no build step, no network requests. Screenshot setups:
`?shot=title`, `?shot=table`, `?shot=win`, `?shot=loss`.

## Layout

- `game/index.html` — the page
- `game/styles.css` — table, cards, overlays
- `game/src/cards.js` — suits, the 14 card designs, deck builder, seeded RNG
- `game/src/state.js` — game state, turns, energy, shield, poison, Kindle, win/loss
- `game/src/opponent.js` — the Tide Warden's readable strategy
- `game/src/view.js` — DOM table, cards, overlays, confetti
- `game/src/audio.js` — WebAudio synth sound effects (no audio files)
- `game/src/shots.js` — deterministic `?shot=` setups for screenshots
- `game/src/main.js` — boot and keyboard/mouse input
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see `LICENSE`.
