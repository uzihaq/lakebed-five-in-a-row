# Five in a Row

A real-time, multiplayer **Five in a Row** (Gomoku) game built as a single [Lakebed](https://lakebed.dev) capsule.

Same shape as a whiteboard, different rules: a move is a mutation, the board is a live query, and multiplayer + turns + claim-a-seat all fall out of the reactive query and `ctx.auth`.

## Features

- 15×15 board — drop stones, first to five in a row (any direction) wins
- Live multiplayer — open in two tabs, or play both colours on an "open table"
- **Server-authoritative win detection with no server loops**: a win-from-the-last-stone is a fixed ±4 window, so it's checked with array methods (`findIndex` / `some`)
- Claim a seat for strict turns, or leave it open for hotseat
- Animated stone placement and a highlighted winning line

## Structure

- `server/index.ts` — schema (`game` / `stones`), `place` / `join` / `reset` mutations
- `client/index.tsx` — the Preact SVG board

## Run it

```sh
npx lakebed deploy
```
