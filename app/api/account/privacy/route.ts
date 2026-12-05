import { env } from "cloudflare:workers";
import { createClient } from "@supabase/supabase-js";
import { bearerToken, supabaseUrl, verifySupabaseToken } from "@/lib/supabase-config";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const serviceKey = () =>
  (env as unknown as { SUPABASE_SERVICE_ROLE_KEY?: string }).SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function GET(request: Request) {
  const user = await verifySupabaseToken(bearerToken(request));
  if (!user) return json({ error: "authentication_required" }, 401);
  return json({
    email: user.email ?? null,
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at ?? null,
    emailConfirmed: !!user.email_confirmed_at,
    providers: user.identities?.map((identity) => identity.provider) ?? [],
    deletionAvailable: !!serviceKey() && !!env.DB,
  });
}

/** Removes personal records while preserving anonymised results for other players. */
export async function deletePlayerData(db: D1Database, userId: string) {
  const anonymous = `deleted:${crypto.randomUUID()}`;
  const statements = [
    "private_room_players",
    "daily_attempts",
    "weekly_attempts",
    "cosmetic_purchases",
    "achievement_unlocks",
    "solo_results",
    "solo_games",
    "player_avatar_images",
    "player_cosmetics",
    "ranked_queue",
    "ranked_ratings",
    "invitation_rewards",
    "player_profiles",
  ].map((table) => db.prepare(`DELETE FROM ${table} WHERE user_id=?`).bind(userId));
  statements.push(
    db.prepare("UPDATE player_profiles SET invited_by=NULL WHERE invited_by=?").bind(userId),
    db.prepare("UPDATE error_reports SET user_id=NULL WHERE user_id=?").bind(userId),
    db.prepare("DELETE FROM rate_limits WHERE key LIKE ?").bind(`%:u:${userId}`),
    db
      .prepare(
        "DELETE FROM private_room_players WHERE room_id IN (SELECT id FROM private_rooms WHERE host_id=?)",
      )
      .bind(userId),
    db.prepare("DELETE FROM private_rooms WHERE host_id=?").bind(userId),
    db.prepare("UPDATE private_rooms SET winner_id=? WHERE winner_id=?").bind(anonymous, userId),
    db.prepare("UPDATE tournament_entries SET user_id=? WHERE user_id=?").bind(anonymous, userId),
    db.prepare("UPDATE tournaments SET host_id=? WHERE host_id=?").bind(anonymous, userId),
    db.prepare("UPDATE premium_credits SET user_id=? WHERE user_id=?").bind(anonymous, userId),
    db
      .prepare("DELETE FROM friendships WHERE requester_id=? OR addressee_id=?")
      .bind(userId, userId),
    db
      .prepare(
        "UPDATE ranked_matches SET player1_id=CASE WHEN player1_id=?1 THEN ?2 ELSE player1_id END, player2_id=CASE WHEN player2_id=?1 THEN ?2 ELSE player2_id END, winner_id=CASE WHEN winner_id=?1 THEN ?2 ELSE winner_id END, status=CASE WHEN status='playing' THEN 'cancelled' ELSE status END WHERE player1_id=?1 OR player2_id=?1",
      )
      .bind(userId, anonymous),
    db
      .prepare(
        "UPDATE friend_duels SET challenger_id=CASE WHEN challenger_id=?1 THEN ?2 ELSE challenger_id END, opponent_id=CASE WHEN opponent_id=?1 THEN ?2 ELSE opponent_id END, winner_id=CASE WHEN winner_id=?1 THEN ?2 ELSE winner_id END, status=CASE WHEN status IN ('playing','pending') THEN 'cancelled' ELSE status END WHERE challenger_id=?1 OR opponent_id=?1",
      )
      .bind(userId, anonymous),
  );
  await db.batch(statements);
}

export async function DELETE(request: Request) {
  const user = await verifySupabaseToken(bearerToken(request));
  if (!user) return json({ error: "authentication_required" }, 401);
  const limited = await rateLimit(request, "accountDelete", user.id);
  if (limited) return limited;
  const body = (await request.json().catch(() => null)) as { confirmation?: string } | null;
  if (body?.confirmation !== "SUPPRIMER") return json({ error: "confirmation_required" }, 400);
  const key = serviceKey();
  if (!key || !env.DB) return json({ error: "deletion_unavailable" }, 503);
  const admin = createClient(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Game data first: once the identity is gone the player can no longer sign in to retry, so
  // a failed cleanup would leave their data behind for good. The other way round, a refused
  // identity deletion leaves an empty account the player can delete again.
  try {
    await deletePlayerData(env.DB, user.id);
  } catch {
    return json({ error: "deletion_failed" }, 503);
  }
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return json({ error: "deletion_failed" }, 502);
  return json({ deleted: true });
}
