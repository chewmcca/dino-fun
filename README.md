# Dino Fun 🦖

A dinosaur game for little kids (built for a 2½- and a 5-year-old), played in
a browser and served from your own machine.

- **No reading needed**: big picture buttons, and every instruction is spoken.
- **No losing**: no timers or game-over screens; wrong taps get a wobble and a hint.
- **Two levels**: 🥚 *Little dino* (easy) and 🦖 *Big dino* (harder), set per player.

## Run it

With Nix (builds and starts it in one go):

```bash
nix run github:chewmcca/dino-fun
```

or from a checkout:

```bash
nix run
```

Then open <http://localhost:3000>. Options:

```text
--port 3000                       port to listen on
--host 0.0.0.0                    also allow tablets/phones on your home network
--save-file dino-fun-save.json    where sticker collections are kept
```

For development, `nix develop` gives you cargo, clippy, rustfmt and
rust-analyzer; then `cargo run`.

## The games

| Game | Easy | Harder |
| ---- | ---- | ------ |
| **Egg Hatch**: tap eggs, a dino pops out and roars | 3 eggs, 1 tap each | 6 eggs, 3 taps each |
| **Feed the Dino**: drag or tap food to the hungry dino | any food is yummy | plant-eaters want leaves, meat-eaters want meat |
| **Find the Dino**: "Find the Triceratops!" | 2 choices, right one glows after a miss | 4 choices, name also written |
| **Dino Match**: memory pairs | 3 pairs | 6 pairs |
| **Colouring**: pick a dino, tap a colour, tap a part to fill it | same | same |
| **Mystery Dino**: tap clues to work out who's hiding in the bush | 3 cards; colour, peek and roar clues; colour fades non-matches | 6 cards; roar, food, stroke and footprint clues; turn cards over to rule them out |

Finishing a game wins a dino sticker (new ones first). The sticker book shows
the collection; tap a sticker to hear it roar and say its name.

## How it's built

- `src/`: a small [Axum](https://github.com/tokio-rs/axum) server.
  - `assets.rs` compiles the `web/` files into the binary with `include_str!`,
    so the game is one self-contained executable.
  - `store.rs` keeps two player profiles (green and orange, shown as dino
    avatars) in a JSON file. Writes go to a temp file then get renamed into
    place, so a crash can't corrupt the save, and an unreadable save is
    reported rather than silently reset.
  - `lib.rs` has the routes: `GET /api/profiles`,
    `PUT /api/profiles/{id}/level`, `POST /api/profiles/{id}/stickers`.
- `web/`: plain HTML, CSS and JS modules with no build step.
  - `art.js`: original dinosaur art drawn as inline SVG.
  - `sound.js`: roars, pops and chimes synthesised with the Web Audio API
    (no audio files).
  - `games/`: one module per mini-game.

Speech uses the browser's built-in voices. On Linux, Chromium needs
`speech-dispatcher` installed for voices to work; Firefox usually works out
of the box.

Run the checks with:

```bash
nix develop --command bash -c 'cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test'
```
