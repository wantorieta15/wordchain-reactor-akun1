# Wordchain Reactor — 2,237 words, 12 rungs, 8 core letters, 60-second rounds, 25 medals

[![Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wantorieta15/wordchain-reactor-akun1/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wantorieta15/wordchain-reactor-akun1/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game for the [Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty on make.fun, by walta-exchange.

## The game

Chain words to feed the reactor. The reactor shows a starter word; every word
you play must start with the last letter of the previous word — the classic
word chain — but each word also feeds a reactor that climbs a 12-rung ladder.
A valid word scores its letters' energy times the current rung, and climbs one
rung. A word that starts with a **core letter (F J K Q V W X Z)** overcharges
the reactor: double points and +3 seconds. A wrong word vents it: back to rung
1 and −3 seconds. Sixty seconds, one chain, 25 medals to earn.

## Play

Serve `game/` with any static server (or run `node serve.ts`, then open
http://localhost:8080) and press **Enter** or click **START**.

- **Type letters** on the keyboard, or click the letter tiles
- **ENTER** — submit your word
- **BACKSPACE** — fix a letter
- **R** — restart a round

Letter energy: common letters are worth 1, rare ones up to 10 (Q and Z are
worth 10 each). A word needs 3 letters or more and must be in the game's
2,237-word lexicon. The next required letter is always shown big on screen,
gold when it is a core letter.

## Shots

`game/index.html?shot=start|play|core|end&seed=1` stages a deterministic
scene for screenshots: the title and how-to-play screen, a round in progress
at chain x34, a core-letter overcharge, and the end of a round with its medals.

## Build

No build step, no libraries, no network requests. Plain static files:

- `game/index.html` — the page (canvas + status line)
- `game/src/main.js` — fixed-timestep loop (1/60 s), input queue, shot staging
- `game/src/reactor.js` — the pure simulation: chain rules, scoring, reactor
  ladder, overcharge, vents, medals
- `game/src/render.js` — canvas drawing for the title, play and end screens
- `game/src/lexicon.js` — the 2,237-word lexicon and 49 starter words
- `game/src/letters.js` — letter energy values and the 8 core letters
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — the deterministic screenshot scenes

The simulation never reads the clock or `Math.random`: the same seed and the
same inputs always replay the same round, bit for bit.

## License

MIT — see `LICENSE`.
