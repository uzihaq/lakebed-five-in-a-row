import { capsule, mutation, query, string, table } from "lakebed/server";

/* Five in a Row (Gomoku) on Lakebed — SAME shape as the whiteboard:
   a placement is a mutation, the board is a live query, multiplayer is free.
   The only constraint trick: server loops are banned, but a win-from-the-last-stone
   is a FIXED bounded window (4 each side), so the check is pure array methods. */

const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

function getGame(ctx: any) {
  let g = ctx.db.game.all()[0];
  if (!g) g = ctx.db.game.insert({ p1: "", p2: "", turn: "1", winner: "", line: "" });
  return g;
}

export default capsule({
  name: "FiveInARow",
  schema: {
    game: table({ p1: string(), p2: string(), turn: string(), winner: string(), line: string() }),
    stones: table({ x: string(), y: string(), player: string() }),
  },
  queries: {
    game: query((ctx) => ctx.db.game.all()),
    stones: query((ctx) => ctx.db.stones.orderBy("createdAt", "asc").all()),
  },
  mutations: {
    join: mutation((ctx) => {
      const g = getGame(ctx), me = ctx.auth.userId;
      if (me === g.p1 || me === g.p2) return;
      if (!g.p1) ctx.db.game.update(g.id, { p1: me });
      else if (!g.p2) ctx.db.game.update(g.id, { p2: me });
    }),
    place: mutation((ctx, payload: string) => {
      const { x, y } = JSON.parse(payload || "{}");
      if (x == null || y == null) return;
      const g = getGame(ctx);
      if (g.winner) return;
      const me = ctx.auth.userId, claimed = !!g.p1 && !!g.p2;
      if (claimed) {                                  // both seats taken → strict turns
        const myNum = me === g.p1 ? "1" : me === g.p2 ? "2" : "";
        if (myNum !== g.turn) return;
      }                                                // open table → anyone plays the current colour
      const sx = String(x), sy = String(y), stones = ctx.db.stones.all();
      if (stones.some((s: any) => s.x === sx && s.y === sy)) return;   // occupied
      const p = g.turn;
      ctx.db.stones.insert({ x: sx, y: sy, player: p });
      // win check — no for/while; bounded to ±4 around the placed stone
      const has = (ax: number, ay: number) => (ax === x && ay === y) || stones.some((s: any) => Number(s.x) === ax && Number(s.y) === ay && s.player === p);
      const run = (dx: number, dy: number) => { const gap = [1, 2, 3, 4].findIndex((i) => !has(x + dx * i, y + dy * i)); return gap === -1 ? 4 : gap; };
      let win: any = null;
      DIRS.forEach(([dx, dy]) => { if (!win && 1 + run(dx, dy) + run(-dx, -dy) >= 5) win = [dx, dy]; });
      if (win) {
        const [dx, dy] = win, back = run(-dx, -dy), fwd = run(dx, dy), cells: number[][] = [];
        [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((i) => i >= -back && i <= fwd).forEach((i) => cells.push([x + dx * i, y + dy * i]));
        ctx.db.game.update(g.id, { winner: p, line: JSON.stringify(cells) });
      } else {
        ctx.db.game.update(g.id, { turn: p === "1" ? "2" : "1" });
      }
    }),
    reset: mutation((ctx) => {
      const g = getGame(ctx);
      ctx.db.stones.all().forEach((s: any) => ctx.db.stones.delete(s.id));
      ctx.db.game.update(g.id, { turn: "1", winner: "", line: "" });
    }),
  },
});
