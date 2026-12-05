export type LiveTournament =
  | {
      live: true;
      total: number;
      ranking: {
        place: number;
        name: string;
        usernameColor?: string;
        correct: number;
        status: "playing" | "finished" | "eliminated";
      }[];
      /**
       * The leader's grid: the givens, and "1" in `found` for each cell they solved. Never the
       * digits found: a second account could pass the solution to a player still in the race.
       */
      leader: { givens: string; found: string } | null;
    }
  | { live: false };
