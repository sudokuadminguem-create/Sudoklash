import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const weeklyAttempts = sqliteTable(
  "weekly_attempts",
  {
    userId: text("user_id").notNull(),
    weekId: text("week_id").notNull(),
    startedAt: integer("started_at").notNull(),
    completedAt: integer("completed_at"),
    elapsedSeconds: integer("elapsed_seconds"),
    mistakes: integer("mistakes").notNull().default(0),
    lastMistakeId: text("last_mistake_id"),
    puzzle: text("puzzle"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.weekId] }),
    index("idx_weekly_attempts_leaderboard").on(
      table.weekId,
      table.completedAt,
      table.elapsedSeconds,
    ),
  ],
);

export const dailyAttempts = sqliteTable(
  "daily_attempts",
  {
    userId: text("user_id").notNull(),
    dayId: text("day_id").notNull(),
    startedAt: integer("started_at").notNull(),
    completedAt: integer("completed_at"),
    elapsedSeconds: integer("elapsed_seconds"),
    mistakes: integer("mistakes").notNull().default(0),
    lastMistakeId: text("last_mistake_id"),
    puzzle: text("puzzle").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.dayId] }),
    index("idx_daily_attempts_leaderboard").on(
      table.dayId,
      table.completedAt,
      table.elapsedSeconds,
    ),
  ],
);

export const challengeSettings = sqliteTable("challenge_settings", {
  challengeType: text("challenge_type").primaryKey(),
  title: text("title").notNull(),
  puzzle: text("puzzle").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const playerProfiles = sqliteTable(
  "player_profiles",
  {
    userId: text("user_id").primaryKey(),
    username: text("username").notNull().unique(),
    usernameKey: text("username_key").notNull().unique(),
    createdAt: integer("created_at").notNull(),
    inviteCode: text("invite_code"),
    inviteCodeAt: integer("invite_code_at"),
    invitedBy: text("invited_by"),
    usernameColor: text("username_color"),
  },
  (table) => [
    uniqueIndex("idx_player_profiles_invite_code").on(table.inviteCode),
    index("idx_player_profiles_invited_by").on(table.invitedBy),
  ],
);

export const invitationRewards = sqliteTable(
  "invitation_rewards",
  {
    userId: text("user_id").notNull(),
    tier: integer("tier").notNull(),
    color: text("color").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.tier] })],
);

export const playerCosmetics = sqliteTable("player_cosmetics", {
  userId: text("user_id").primaryKey(),
  avatarId: text("avatar_id").notNull().default("nova"),
  frameId: text("frame_id").notNull().default("starter"),
  themeId: text("theme_id").notNull().default("ocean"),
  profileCardId: text("profile_card_id").notNull().default("origin"),
  profileTitleId: text("profile_title_id").notNull().default("none"),
  victoryEffectId: text("victory_effect_id").notNull().default("none"),
});

export const playerAvatarImages = sqliteTable("player_avatar_images", {
  userId: text("user_id").primaryKey(),
  imageData: text("image_data").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const cosmeticPurchases = sqliteTable(
  "cosmetic_purchases",
  {
    userId: text("user_id").notNull(),
    itemId: text("item_id").notNull(),
    price: integer("price").notNull(),
    premiumPrice: integer("premium_price").notNull().default(0),
    purchasedAt: integer("purchased_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.itemId] })],
);

export const achievementUnlocks = sqliteTable(
  "achievement_unlocks",
  {
    userId: text("user_id").notNull(),
    achievementId: text("achievement_id").notNull(),
    unlockedAt: integer("unlocked_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.achievementId] })],
);

export const soloResults = sqliteTable(
  "solo_results",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    difficulty: text("difficulty").notNull(),
    elapsedSeconds: integer("elapsed_seconds").notNull(),
    completedAt: integer("completed_at").notNull(),
  },
  (table) => [index("idx_solo_results_user").on(table.userId, table.completedAt)],
);

export const friendships = sqliteTable(
  "friendships",
  {
    id: text("id").primaryKey(),
    pairKey: text("pair_key").notNull().unique(),
    requesterId: text("requester_id").notNull(),
    addresseeId: text("addressee_id").notNull(),
    status: text("status").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("idx_friendships_requester").on(table.requesterId),
    index("idx_friendships_addressee").on(table.addresseeId),
  ],
);

export const rankedQueue = sqliteTable(
  "ranked_queue",
  {
    userId: text("user_id").primaryKey(),
    queuedAt: integer("queued_at").notNull(),
    heartbeatAt: integer("heartbeat_at").notNull(),
    matchId: text("match_id"),
    difficulty: text("difficulty").notNull().default("Intermédiaire"),
  },
  (table) => [index("idx_ranked_queue_waiting").on(table.matchId, table.queuedAt)],
);

export const rankedRatings = sqliteTable(
  "ranked_ratings",
  {
    userId: text("user_id").primaryKey(),
    points: integer("points").notNull().default(0),
    wins: integer("wins").notNull().default(0),
    losses: integer("losses").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [index("idx_ranked_ratings_points").on(table.points, table.userId)],
);

export const rankedMatches = sqliteTable(
  "ranked_matches",
  {
    id: text("id").primaryKey(),
    player1Id: text("player1_id").notNull(),
    player2Id: text("player2_id").notNull(),
    puzzle: text("puzzle").notNull(),
    solution: text("solution").notNull(),
    startedAt: integer("started_at").notNull(),
    status: text("status").notNull().default("playing"),
    winnerId: text("winner_id"),
    player1Progress: integer("player1_progress").notNull().default(0),
    player2Progress: integer("player2_progress").notNull().default(0),
    // Cells each player has had confirmed by the server: 81 characters of 0/1, "" at the start.
    player1Solved: text("player1_solved").notNull().default(""),
    player2Solved: text("player2_solved").notNull().default(""),
    player1Mistakes: integer("player1_mistakes").notNull().default(0),
    player2Mistakes: integer("player2_mistakes").notNull().default(0),
    player1LastMistakeId: text("player1_last_mistake_id"),
    player2LastMistakeId: text("player2_last_mistake_id"),
    finishedAt: integer("finished_at"),
    difficulty: text("difficulty").notNull().default("Intermédiaire"),
    ratedAt: integer("rated_at"),
    ratingToken: text("rating_token"),
    player1PointsBefore: integer("player1_points_before"),
    player2PointsBefore: integer("player2_points_before"),
    player1PointsChange: integer("player1_points_change"),
    player2PointsChange: integer("player2_points_change"),
    finishReason: text("finish_reason"),
    // Last request from each player during the match, to detect abandons.
    player1SeenAt: integer("player1_seen_at"),
    player2SeenAt: integer("player2_seen_at"),
  },
  (table) => [
    index("idx_ranked_matches_player1").on(table.player1Id, table.startedAt),
    index("idx_ranked_matches_player2").on(table.player2Id, table.startedAt),
  ],
);

// Solo games handed out by the server: it keeps the solution and measures the time.
export const soloGames = sqliteTable(
  "solo_games",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    difficulty: text("difficulty").notNull(),
    puzzle: text("puzzle").notNull(),
    solution: text("solution").notNull(),
    startedAt: integer("started_at").notNull(),
    mistakes: integer("mistakes").notNull().default(0),
    lastMistakeId: text("last_mistake_id"),
    hintsUsed: integer("hints_used").notNull().default(0),
    completedAt: integer("completed_at"),
    // "classic", or the id of a variant (see lib/variants.ts), whose cages are kept as text.
    variant: text("variant").notNull().default("classic"),
    cages: text("cages").notNull().default(""),
  },
  (table) => [index("idx_solo_games_user").on(table.userId, table.completedAt)],
);

// Duels between friends: one player challenges another, who accepts or declines. Once
// accepted, the server keeps the solution and judges the game like a ranked match, but
// nothing is rated. "challenger_*" and "opponent_*" columns belong to each side.
export const friendDuels = sqliteTable(
  "friend_duels",
  {
    id: text("id").primaryKey(),
    challengerId: text("challenger_id").notNull(),
    opponentId: text("opponent_id").notNull(),
    difficulty: text("difficulty").notNull(),
    // pending, playing, finished, declined, cancelled or expired
    status: text("status").notNull().default("pending"),
    puzzle: text("puzzle").notNull().default(""),
    solution: text("solution").notNull().default(""),
    createdAt: integer("created_at").notNull(),
    startedAt: integer("started_at"),
    finishedAt: integer("finished_at"),
    winnerId: text("winner_id"),
    // completed, three_mistakes or forfeit
    finishReason: text("finish_reason"),
    // Cells the server has confirmed for each side: 81 characters of 0/1, "" at the start.
    challengerSolved: text("challenger_solved").notNull().default(""),
    opponentSolved: text("opponent_solved").notNull().default(""),
    challengerProgress: integer("challenger_progress").notNull().default(0),
    opponentProgress: integer("opponent_progress").notNull().default(0),
    challengerMistakes: integer("challenger_mistakes").notNull().default(0),
    opponentMistakes: integer("opponent_mistakes").notNull().default(0),
    challengerLastMistake: text("challenger_last_mistake"),
    opponentLastMistake: text("opponent_last_mistake"),
    challengerSeenAt: integer("challenger_seen_at"),
    opponentSeenAt: integer("opponent_seen_at"),
    // Set once a player has closed the result screen.
    challengerDismissed: integer("challenger_dismissed").notNull().default(0),
    opponentDismissed: integer("opponent_dismissed").notNull().default(0),
  },
  (table) => [
    index("idx_friend_duels_challenger").on(table.challengerId, table.status),
    index("idx_friend_duels_opponent").on(table.opponentId, table.status),
  ],
);

export const premiumCredits = sqliteTable(
  "premium_credits",
  {
    sessionId: text("session_id").primaryKey(),
    userId: text("user_id").notNull(),
    packId: text("pack_id").notNull(),
    gems: integer("gems").notNull(),
    amountCents: integer("amount_cents").notNull(),
    creditedAt: integer("credited_at").notNull(),
  },
  (table) => [index("idx_premium_credits_user").on(table.userId)],
);

export const privateRooms = sqliteTable("private_rooms", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  hostId: text("host_id").notNull(),
  difficulty: text("difficulty").notNull(),
  variant: text("variant").notNull(),
  puzzle: text("puzzle").notNull(),
  solution: text("solution").notNull(),
  cages: text("cages").notNull(),
  maxPlayers: integer("max_players").notNull(),
  createdAt: integer("created_at").notNull(),
  startedAt: integer("started_at"),
  winnerId: text("winner_id"),
});

export const privateRoomPlayers = sqliteTable(
  "private_room_players",
  {
    roomId: text("room_id").notNull(),
    userId: text("user_id").notNull(),
    isReady: integer("is_ready").notNull().default(0),
    progress: integer("progress").notNull().default(0),
    solved: text("solved").notNull().default(""),
    mistakes: integer("mistakes").notNull().default(0),
    lastMistake: text("last_mistake"),
  },
  (table) => [primaryKey({ columns: [table.roomId, table.userId] })],
);

export const tournaments = sqliteTable(
  "tournaments",
  {
    id: text("id").primaryKey(),
    hostId: text("host_id").notNull(),
    difficulty: text("difficulty").notNull(),
    startsAt: integer("starts_at").notNull(),
    endsAt: integer("ends_at").notNull(),
    puzzle: text("puzzle").notNull(),
    solution: text("solution").notNull(),
    settled: text("settled"),
  },
  (t) => [index("tournaments_start").on(t.startsAt)],
);

export const tournamentEntries = sqliteTable(
  "tournament_entries",
  {
    tournamentId: text("tournament_id").notNull(),
    userId: text("user_id").notNull(),
    joinedAt: integer("joined_at").notNull(),
    fee: integer("fee").notNull(),
    payout: integer("payout").notNull().default(0),
    mistakes: integer("mistakes").notNull().default(0),
    lastMistake: text("last_mistake"),
    finishedAt: integer("finished_at"),
    correctCells: text("correct_cells"),
    correctUpdatedAt: integer("correct_updated_at"),
  },
  (t) => [
    primaryKey({ columns: [t.tournamentId, t.userId] }),
    index("tournament_entries_user").on(t.userId),
  ],
);

export const livePresence = sqliteTable(
  "live_presence",
  {
    tabId: text("tab_id").primaryKey(),
    browserId: text("browser_id").notNull(),
    revision: integer("revision").notNull(),
    active: integer("active").notNull(),
    seenAt: integer("seen_at").notNull(),
  },
  (t) => [index("live_presence_seen_at").on(t.seenAt)],
);

/** Request counters per client and action, for rate limiting (lib/rate-limit.ts). */
export const rateLimits = sqliteTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    resetAt: integer("reset_at").notNull(),
  },
  (t) => [index("rate_limits_reset_at").on(t.resetAt)],
);

/** Errors seen in production, grouped by fingerprint (lib/error-reports.ts). */
export const errorReports = sqliteTable(
  "error_reports",
  {
    fingerprint: text("fingerprint").primaryKey(),
    source: text("source").notNull(),
    message: text("message").notNull(),
    stack: text("stack"),
    path: text("path"),
    userAgent: text("user_agent"),
    userId: text("user_id"),
    count: integer("count").notNull(),
    firstSeen: integer("first_seen").notNull(),
    lastSeen: integer("last_seen").notNull(),
  },
  (t) => [index("error_reports_last_seen").on(t.lastSeen)],
);
