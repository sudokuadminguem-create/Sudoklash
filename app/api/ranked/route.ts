import { env } from "cloudflare:workers";
import { getSiteUser } from "@/app/supabase-auth";
import {
  isCellIndex,
  isDigit,
  isEntryId,
  isGridOf,
  matchesSolution,
  mistakeKey,
} from "@/lib/entry-validation";
import { MIN_COMPLETE_SECONDS } from "@/lib/solo-rules";
import { pickPuzzle } from "@/lib/puzzle-picker";
import { rankedPosition } from "@/lib/ranked-position";
import {
  forfeitingPlayer,
  RANKED_PAIR_DAILY_LIMIT,
  rankFor,
  rankedPointChange,
  type RankedDifficulty,
} from "@/lib/ranked-rules";

export const dynamic = "force-dynamic";

type Queue = {
  user_id: string;
  queued_at: number;
  heartbeat_at: number;
  match_id: string | null;
  difficulty: RankedDifficulty;
};
type Rating = { user_id: string; points: number; wins: number; losses: number };
type Match = {
  id: string;
  player1_id: string;
  player2_id: string;
  puzzle: string;
  solution: string;
  difficulty: RankedDifficulty;
  started_at: number;
  status: string;
  winner_id: string | null;
  player1_progress: number;
  player2_progress: number;
  player1_solved: string;
  player2_solved: string;
  player1_mistakes: number;
  player2_mistakes: number;
  finished_at: number | null;
  finish_reason: string | null;
  rated_at: number | null;
  player1_points_before: number | null;
  player2_points_before: number | null;
  player1_points_change: number | null;
  player2_points_change: number | null;
  player1_seen_at: number | null;
  player2_seen_at: number | null;
};
const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
const queueFor = (userId: string) =>
  env.DB!.prepare("SELECT * FROM ranked_queue WHERE user_id = ?").bind(userId).first<Queue>();
const matchFor = (id: string) =>
  env.DB!.prepare("SELECT * FROM ranked_matches WHERE id = ?").bind(id).first<Match>();
const ratingFor = (userId: string) =>
  env.DB!.prepare("SELECT * FROM ranked_ratings WHERE user_id = ?").bind(userId).first<Rating>();
const totalToFill = (match: Match) => match.puzzle.split("").filter((c) => c === "0").length;
async function rankState(userId: string) {
  const rating = await ratingFor(userId),
    points = rating?.points ?? 0,
    position = await rankedPosition(env.DB!, userId, points);
  return {
    rank: rankFor(points, position),
    points,
    wins: rating?.wins ?? 0,
    losses: rating?.losses ?? 0,
    position,
  };
}

async function settle(match: Match) {
  if (match.status !== "finished" || match.rated_at || !match.winner_id) return;
  const now = Date.now();
  await env.DB!.batch([
    env
      .DB!.prepare(
        "INSERT OR IGNORE INTO ranked_ratings (user_id,points,wins,losses,updated_at) VALUES (?,0,0,0,?)",
      )
      .bind(match.player1_id, now),
    env
      .DB!.prepare(
        "INSERT OR IGNORE INTO ranked_ratings (user_id,points,wins,losses,updated_at) VALUES (?,0,0,0,?)",
      )
      .bind(match.player2_id, now),
  ]);
  const [one, two] = await Promise.all([ratingFor(match.player1_id), ratingFor(match.player2_id)]);
  if (!one || !two) throw new Error("rating_unavailable");
  const winnerFirst = match.winner_id === match.player1_id;
  const winnerFilled = winnerFirst ? match.player1_progress : match.player2_progress;
  const loserFilled = winnerFirst ? match.player2_progress : match.player1_progress;
  const previous = await env
    .DB!.prepare(
      "SELECT COUNT(*) AS n FROM ranked_matches WHERE rated_at > ?1 AND id != ?2 AND ((player1_id = ?3 AND player2_id = ?4) OR (player1_id = ?4 AND player2_id = ?3)) AND (player1_points_change != 0 OR player2_points_change != 0)",
    )
    .bind(now - 86_400_000, match.id, match.player1_id, match.player2_id)
    .first<{ n: number }>();
  const counted = (previous?.n ?? 0) < RANKED_PAIR_DAILY_LIMIT;
  const amount = counted ? rankedPointChange(winnerFilled, loserFilled, totalToFill(match)) : 0;
  const oneChange = winnerFirst ? amount : -Math.min(one.points, amount);
  const twoChange = winnerFirst ? -Math.min(two.points, amount) : amount;
  const win = (first: boolean) => (counted && first ? 1 : 0);
  const token = crypto.randomUUID();
  await env.DB!.batch([
    env
      .DB!.prepare(
        "UPDATE ranked_matches SET rated_at=?,rating_token=?,player1_points_before=?,player2_points_before=?,player1_points_change=?,player2_points_change=? WHERE id=? AND status='finished' AND rated_at IS NULL",
      )
      .bind(now, token, one.points, two.points, oneChange, twoChange, match.id),
    env
      .DB!.prepare(
        "UPDATE ranked_ratings SET points=points+?,wins=wins+?,losses=losses+?,updated_at=? WHERE user_id=? AND EXISTS (SELECT 1 FROM ranked_matches WHERE id=? AND rating_token=?)",
      )
      .bind(oneChange, win(winnerFirst), win(!winnerFirst), now, one.user_id, match.id, token),
    env
      .DB!.prepare(
        "UPDATE ranked_ratings SET points=points+?,wins=wins+?,losses=losses+?,updated_at=? WHERE user_id=? AND EXISTS (SELECT 1 FROM ranked_matches WHERE id=? AND rating_token=?)",
      )
      .bind(twoChange, win(!winnerFirst), win(winnerFirst), now, two.user_id, match.id, token),
  ]);
}

const finishMatch = (matchId: string, winnerId: string, reason: string) =>
  env
    .DB!.prepare(
      "UPDATE ranked_matches SET status='finished', winner_id=?, finish_reason=?, finished_at=? WHERE id=? AND status='playing'",
    )
    .bind(winnerId, reason, Date.now(), matchId)
    .run();

// Ends a match whose player stopped answering (closed tab, lost connection), then records
// that `userId` is here. The check uses the times seen before this request, so a player
// coming back after a long absence cannot win against an opponent who left later.
async function trackPresence(match: Match, userId: string) {
  const now = Date.now();
  const forfeiting = forfeitingPlayer(
    {
      player1: match.player1_seen_at ?? match.started_at,
      player2: match.player2_seen_at ?? match.started_at,
    },
    now,
  );
  if (forfeiting)
    await finishMatch(
      match.id,
      forfeiting === "player1" ? match.player2_id : match.player1_id,
      "forfeit",
    );
  const column = match.player1_id === userId ? "player1_seen_at" : "player2_seen_at";
  await env
    .DB!.prepare(`UPDATE ranked_matches SET ${column} = ? WHERE id = ? AND status = 'playing'`)
    .bind(now, match.id)
    .run();
}

async function state(userId: string) {
  const queue = await queueFor(userId),
    ranked = await rankState(userId);
  if (!queue) return { status: "idle", ...ranked };
  if (!queue.match_id) return { status: "waiting", queuedAt: queue.queued_at, ...ranked };
  let match = await matchFor(queue.match_id);
  if (!match) return { status: "waiting", queuedAt: queue.queued_at, ...ranked };
  if (match.status === "playing") {
    await trackPresence(match, userId);
    match = (await matchFor(match.id))!;
  }
  if (match.status === "finished" && !match.rated_at) {
    await settle(match);
    match = (await matchFor(match.id))!;
  }
  const first = match.player1_id === userId,
    opponentId = first ? match.player2_id : match.player1_id;
  const profile = await env
    .DB!.prepare("SELECT username, username_color FROM player_profiles WHERE user_id = ?")
    .bind(opponentId)
    .first<{ username: string; username_color: string | null }>();
  const updated = match.status === "finished" ? await rankState(userId) : ranked;
  const ownFilled = first ? match.player1_progress : match.player2_progress;
  const opponentFilled = first ? match.player2_progress : match.player1_progress;
  return {
    status: match.status,
    id: match.id,
    puzzle: match.puzzle,
    difficulty: match.difficulty,
    startedAt: match.started_at,
    finishedAt: match.finished_at,
    winnerId: match.winner_id,
    finishReason: match.finish_reason,
    opponentName: profile?.username ?? "Adversaire",
    ...(profile?.username_color ? { opponentColor: profile.username_color } : {}),
    opponentProgress: opponentFilled,
    myFilled: ownFilled,
    opponentFilled,
    totalToFill: totalToFill(match),
    difference: Math.abs(ownFilled - opponentFilled),
    durationSeconds: match.finished_at
      ? Math.max(1, Math.floor((match.finished_at - match.started_at) / 1000))
      : null,
    mistakes: first ? match.player1_mistakes : match.player2_mistakes,
    pointsChange: first ? match.player1_points_change : match.player2_points_change,
    pointsBefore: first ? match.player1_points_before : match.player2_points_before,
    ...updated,
  };
}

export async function GET(request: Request) {
  try {
    if (new URL(request.url).searchParams.get("leaderboard") === "1") {
      const rows = await env
        .DB!.prepare(
          "SELECT r.user_id,r.points,r.wins,r.losses,COALESCE(p.username,'Joueur') AS username FROM ranked_ratings r LEFT JOIN player_profiles p ON p.user_id=r.user_id ORDER BY r.points DESC,r.user_id ASC LIMIT 100",
        )
        .all<Rating & { username: string }>();
      return json({
        players: rows.results.map((r, i) => ({
          position: i + 1,
          username: r.username,
          points: r.points,
          wins: r.wins,
          losses: r.losses,
          rank: rankFor(r.points, i + 1),
        })),
      });
    }
    const user = await getSiteUser(request);
    if (!user) return json({ error: "authentication_required" }, 401);
    await env
      .DB!.prepare(
        "UPDATE ranked_queue SET heartbeat_at = ? WHERE user_id = ? AND match_id IS NULL",
      )
      .bind(Date.now(), user.userId)
      .run();
    return json(await state(user.userId));
  } catch {
    return json({ error: "matchmaking_unavailable" }, 503);
  }
}

type PostBody = {
  action?: string;
  index?: unknown;
  number?: unknown;
  mistakeId?: unknown;
  grid?: unknown;
};

const releaseClaim = (id: string) =>
  env.DB!.prepare("UPDATE ranked_queue SET match_id = NULL WHERE match_id = ?").bind(id).run();

/** Settles and forgets the finished match the player was still attached to. */
async function leaveFinishedMatch(userId: string, matchId: string) {
  const old = await matchFor(matchId);
  if (old?.status === "playing") return false;
  if (old) await settle(old);
  await env
    .DB!.prepare("DELETE FROM ranked_queue WHERE user_id = ? AND match_id = ?")
    .bind(userId, matchId)
    .run();
  return true;
}

/** Pairs the player with a waiting opponent of similar rating, if there is one. */
async function tryPairing(
  userId: string,
  difficulty: RankedDifficulty,
  points: number,
  now: number,
) {
  const opponent = await env
    .DB!.prepare(
      "SELECT q.user_id FROM ranked_queue q LEFT JOIN ranked_ratings r ON r.user_id=q.user_id WHERE q.match_id IS NULL AND q.user_id != ? AND q.difficulty = ? AND q.heartbeat_at > ? AND ABS(COALESCE(r.points,0)-?) <= 300 ORDER BY ABS(COALESCE(r.points,0)-?),q.queued_at LIMIT 1",
    )
    .bind(userId, difficulty, now - 15000, points, points)
    .first<{ user_id: string }>();
  if (!opponent) return;
  const id = crypto.randomUUID();
  const claimed = await env
    .DB!.prepare(
      "UPDATE ranked_queue SET match_id = ? WHERE user_id IN (?, ?) AND match_id IS NULL AND heartbeat_at > ? RETURNING user_id",
    )
    .bind(id, userId, opponent.user_id, now - 15000)
    .all<{ user_id: string }>();
  if (claimed.results.length !== 2) {
    await releaseClaim(id);
    return;
  }
  try {
    const { puzzle, solution } = pickPuzzle(difficulty);
    await env
      .DB!.prepare(
        "INSERT INTO ranked_matches (id,player1_id,player2_id,puzzle,solution,difficulty,started_at) VALUES (?,?,?,?,?,?,?)",
      )
      .bind(id, opponent.user_id, userId, puzzle, solution, difficulty, Date.now())
      .run();
  } catch (error) {
    await releaseClaim(id);
    throw error;
  }
}

async function joinQueue(userId: string) {
  const previous = await queueFor(userId);
  if (previous?.match_id && !(await leaveFinishedMatch(userId, previous.match_id)))
    return json(await state(userId));
  const now = Date.now();
  // Forget players who left the queue without cancelling.
  await env
    .DB!.prepare("DELETE FROM ranked_queue WHERE match_id IS NULL AND heartbeat_at < ?")
    .bind(now - 60_000)
    .run();
  await env
    .DB!.prepare(
      "INSERT OR IGNORE INTO ranked_ratings (user_id,points,wins,losses,updated_at) VALUES (?,0,0,0,?)",
    )
    .bind(userId, now)
    .run();
  const currentRank = await rankState(userId);
  const difficulty = currentRank.rank.difficulty;
  await env
    .DB!.prepare(
      "INSERT INTO ranked_queue (user_id,queued_at,heartbeat_at,match_id,difficulty) VALUES (?,?,?,NULL,?) ON CONFLICT(user_id) DO UPDATE SET heartbeat_at=excluded.heartbeat_at,difficulty=excluded.difficulty WHERE match_id IS NULL",
    )
    .bind(userId, now, now, difficulty)
    .run();
  const current = await queueFor(userId);
  if (!current?.match_id) await tryPairing(userId, difficulty, currentRank.points, now);
  return json(await state(userId));
}

type Player = "player1" | "player2";
type Columns = {
  progress: `${Player}_progress`;
  mistakes: `${Player}_mistakes`;
  lastId: `${Player}_last_mistake_id`;
  solved: `${Player}_solved`;
};
const columnsOf = (player: Player): Columns => ({
  progress: `${player}_progress`,
  mistakes: `${player}_mistakes`,
  lastId: `${player}_last_mistake_id`,
  solved: `${player}_solved`,
});

// Progress counts only cells the server has confirmed one by one. Counting the cells
// of the submitted grid would tell a player how many of their guesses are right.
async function confirmCell(
  match: Match,
  index: number,
  { solved: solvedColumn, progress }: Columns,
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await matchFor(match.id);
    if (current?.status !== "playing") return;
    const known = current[solvedColumn].padEnd(81, "0");
    if (known[index] === "1") return;
    const solved = `${known.slice(0, index)}1${known.slice(index + 1)}`;
    const written = await env
      .DB!.prepare(
        `UPDATE ranked_matches SET ${solvedColumn} = ?, ${progress} = ? WHERE id = ? AND status = 'playing' AND ${solvedColumn} = ?`,
      )
      .bind(solved, solved.split("1").length - 1, match.id, current[solvedColumn])
      .run();
    if (written.meta.changes) return;
  }
}

// The browser never has the solution: it sends each digit (with its grid, to track
// progress) and learns whether it is right. Three wrong digits lose the match.
async function checkDigit(
  match: Match,
  userId: string,
  opponentId: string,
  columns: Columns,
  body: PostBody,
) {
  const { index, number, mistakeId, grid } = body;
  if (
    !isCellIndex(index) ||
    !isDigit(number) ||
    !isEntryId(mistakeId) ||
    !isGridOf(match.puzzle, grid) ||
    match.puzzle[index] !== "0" ||
    grid[index] !== number
  )
    return json({ error: "invalid_entry" }, 400);
  if (match.solution[index] === String(number)) {
    await confirmCell(match, index, columns);
    return json({ ...(await state(userId)), correct: true });
  }
  const { mistakes, lastId } = columns;
  const key = mistakeKey(mistakeId, index, number);
  await env
    .DB!.prepare(
      `UPDATE ranked_matches SET ${mistakes} = ${mistakes} + 1, ${lastId} = ?, status = CASE WHEN ${mistakes} >= 2 THEN 'finished' ELSE status END, winner_id = CASE WHEN ${mistakes} >= 2 THEN ? ELSE winner_id END, finish_reason = CASE WHEN ${mistakes} >= 2 THEN 'three_mistakes' ELSE finish_reason END, finished_at = CASE WHEN ${mistakes} >= 2 THEN ? ELSE finished_at END WHERE id = ? AND status = 'playing' AND ${mistakes} < 3 AND (${lastId} IS NULL OR ${lastId} != ?)`,
    )
    .bind(key, opponentId, Date.now(), match.id, key)
    .run();
  return json({ ...(await state(userId)), correct: false });
}

async function completeMatch(match: Match, userId: string, columns: Columns, grid: unknown) {
  if (!matchesSolution(match.solution, grid)) return json({ error: "invalid_grid" }, 422);
  if (match.status === "playing" && Date.now() - match.started_at < MIN_COMPLETE_SECONDS * 1000)
    return json({ error: "too_fast" }, 422);
  await env
    .DB!.prepare(
      `UPDATE ranked_matches SET status='finished',winner_id=?,finish_reason='completed',finished_at=?,${columns.progress}=? WHERE id=? AND status='playing' AND ${columns.mistakes}<3`,
    )
    .bind(userId, Date.now(), totalToFill(match), match.id)
    .run();
  return json(await state(userId));
}

/** A move in the match the player is in. */
async function playMove(userId: string, body: PostBody) {
  const queue = await queueFor(userId);
  const match = queue?.match_id ? await matchFor(queue.match_id) : null;
  if (!match || ![match.player1_id, match.player2_id].includes(userId))
    return json({ error: "match_not_found" }, 404);
  const first = match.player1_id === userId;
  const columns = columnsOf(first ? "player1" : "player2");
  const opponentId = first ? match.player2_id : match.player1_id;
  if (body.action === "check") return checkDigit(match, userId, opponentId, columns, body);
  if (body.action === "forfeit") {
    await finishMatch(match.id, opponentId, "forfeit");
    return json(await state(userId));
  }
  if (body.action === "complete") return completeMatch(match, userId, columns, body.grid);
  return json({ error: "invalid_action" }, 400);
}

export async function POST(request: Request) {
  const user = await getSiteUser(request);
  if (!user) return json({ error: "authentication_required" }, 401);
  const body = (await request.json().catch(() => null)) as PostBody | null;
  if (!body) return json({ error: "invalid_request" }, 400);
  const userId = user.userId;
  try {
    if (body.action === "join") return await joinQueue(userId);
    if (body.action === "cancel") {
      await env
        .DB!.prepare("DELETE FROM ranked_queue WHERE user_id = ? AND match_id IS NULL")
        .bind(userId)
        .run();
      return json(await state(userId));
    }
    return await playMove(userId, body);
  } catch {
    return json({ error: "matchmaking_unavailable" }, 503);
  }
}
