import { beforeEach, expect, it } from "vitest";
import { GET, POST } from "@/app/api/rooms/route";
import { callRoute, installTestDatabase } from "./support/d1";
import { signIn } from "./support/site-auth";

let db: ReturnType<typeof installTestDatabase>;
beforeEach(() => {
  db = installTestDatabase();
  signIn("host");
});
const send = (action: string, fields: Record<string, unknown> = {}) =>
  callRoute(POST, { action, ...fields });
it("enforces capacity and readiness, shares one Mini grid and records only the first winner", async () => {
  const { body: created } = await send("create", { variant: "mini", maxPlayers: 3 });
  const { id, code } = created.room;
  expect(created.room).toMatchObject({ puzzle: "", difficulty: "Mini 6×6", max_players: 3 });
  for (const name of ["guest1", "guest2"]) {
    signIn(name);
    expect((await send("join", { code })).status).toBe(200);
    expect((await send("start", { id })).status).toBe(403);
    await send("ready", { id, ready: true });
  }
  signIn("extra");
  expect((await send("join", { code })).status).toBe(409);
  expect((await callRoute(GET, undefined, `http://test/api/rooms?id=${id}`)).status).toBe(404);
  signIn("host");
  expect((await send("start", { id })).status).toBe(409);
  await send("ready", { id, ready: true });
  const { body: started } = await send("start", { id });
  expect(started.room.puzzle).toHaveLength(36);
  expect(started.room).not.toHaveProperty("solution");
  signIn("guest1");
  expect((await callRoute(GET, undefined, `http://test/api/rooms?id=${id}`)).body.room.puzzle).toBe(
    started.room.puzzle,
  );
  expect((await send("complete", { id, grid: "1".repeat(36) })).status).toBe(409);
  const { solution } = db.prepare("SELECT solution FROM private_rooms WHERE id=?").get(id) as {
    solution: string;
  };
  expect((await send("complete", { id, grid: solution })).status).toBe(422);
  db.prepare("UPDATE private_rooms SET started_at=started_at-60000 WHERE id=?").run(id);
  expect((await send("complete", { id, grid: solution })).body.room.winner_id).toBe("guest1");
  signIn("host");
  expect((await send("complete", { id, grid: solution })).status).toBe(409);
});
it("keeps the chosen classic level and preserves Killer cages", async () => {
  expect(
    (await send("create", { variant: "classic", difficulty: "Maître", maxPlayers: 9 })).status,
  ).toBe(400);
  expect(
    (await send("create", { variant: "classic", difficulty: "Maître", maxPlayers: 2 })).body.room
      .difficulty,
  ).toBe("Maître");
  const { body } = await send("create", { variant: "killer", maxPlayers: 2 });
  expect(
    (
      db.prepare("SELECT cages FROM private_rooms WHERE id=?").get(body.room.id) as {
        cages: string;
      }
    ).cages,
  ).not.toBe("[]");
});

/** A started two-player classic room, seen by the host. */
async function startedRoom() {
  const { body } = await send("create", {
    variant: "classic",
    difficulty: "Facile",
    maxPlayers: 2,
  });
  const { id, code } = body.room;
  signIn("guest");
  await send("join", { code });
  await send("ready", { id, ready: true });
  signIn("host");
  await send("ready", { id, ready: true });
  await send("start", { id });
  const room = db.prepare("SELECT puzzle, solution FROM private_rooms WHERE id=?").get(id) as {
    puzzle: string;
    solution: string;
  };
  return { id, ...room };
}

const entry = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const progressOf = (id: string) =>
  db
    .prepare(
      "SELECT progress, mistakes FROM private_room_players WHERE room_id=? AND user_id='host'",
    )
    .get(id) as { progress: number; mistakes: number };

it("judges each digit, counts mistakes and confirmed cells only", async () => {
  const { id, puzzle, solution } = await startedRoom();
  const empty = [...puzzle].flatMap((c, i) => (c === "0" ? [i] : []));
  const right = (i: number) => Number(solution[i]);
  const wrong = (i: number) => (right(i) % 9) + 1;
  expect(
    (await send("check", { id, index: empty[0], number: right(empty[0]), mistakeId: entry(1) }))
      .body,
  ).toEqual({ correct: true, mistakes: 0 });
  // The same cell confirmed twice still counts once.
  await send("check", { id, index: empty[0], number: right(empty[0]), mistakeId: entry(2) });
  expect(progressOf(id)).toEqual({ progress: 1, mistakes: 0 });
  const miss = { id, index: empty[1], number: wrong(empty[1]), mistakeId: entry(3) };
  expect((await send("check", miss)).body).toEqual({ correct: false, mistakes: 1 });
  // A retried request is not charged twice.
  expect((await send("check", miss)).body).toEqual({ correct: false, mistakes: 1 });
  await send("check", { ...miss, mistakeId: entry(4) });
  await send("check", { ...miss, mistakeId: entry(5) });
  expect(progressOf(id).mistakes).toBe(3);
  // Out of lives: no more verdicts, and the grid can no longer win.
  expect(
    (await send("check", { id, index: empty[2], number: right(empty[2]), mistakeId: entry(6) }))
      .status,
  ).toBe(409);
  db.prepare("UPDATE private_rooms SET started_at=started_at-60000 WHERE id=?").run(id);
  expect((await send("complete", { id, grid: solution })).body.room.winner_id).toBeNull();
  // The old progress action no longer reveals how many digits of a grid are right.
  expect((await send("progress", { id, grid: [...solution].map(Number) })).status).toBe(409);
});

it("refuses invalid digits", async () => {
  const { id, puzzle } = await startedRoom();
  const index = puzzle.indexOf("0");
  const given = puzzle.search(/[1-9]/);
  for (const fields of [
    { index: given, number: 1 },
    { index: 1.5, number: 1 },
    { index, number: 0 },
    { index, number: 10 },
    { index, number: "1" },
    { index, number: 1, mistakeId: "not-an-id" },
  ])
    expect((await send("check", { id, mistakeId: entry(9), ...fields })).status).toBe(409);
  expect(progressOf(id)).toEqual({ progress: 0, mistakes: 0 });
});

it("refuses moves before the start, unknown actions and invalid readiness", async () => {
  const { body } = await send("create", {
    variant: "classic",
    difficulty: "Facile",
    maxPlayers: 2,
  });
  const { id } = body.room;
  expect((await send("check", { id, index: 0, number: 1, mistakeId: entry(1) })).status).toBe(409);
  expect((await send("ready", { id, ready: "yes" })).status).toBe(409);
  expect((await send("teleport", { id })).status).toBe(409);
  expect((await send("toString", { id })).status).toBe(409);
  expect((await send("ready", { id: 42 })).status).toBe(400);
  expect((await send("ready", { id: "missing", ready: true })).status).toBe(404);
});
