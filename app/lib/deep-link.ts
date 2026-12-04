// `?jouer=` links from the content pages into the game: a mode, or a solo grid to start.

import { soloDifficulties, type Difficulty } from "@/lib/difficulties";
import { variantInfo } from "@/lib/variants";

const levels: Record<string, Difficulty> = {
  beginner: soloDifficulties[0],
  easy: soloDifficulties[1],
  medium: soloDifficulties[2],
  hard: soloDifficulties[3],
  expert: soloDifficulties[4],
  master: soloDifficulties[5],
};
const modes: Record<string, string> = {
  daily: "daily",
  weekly: "hebdo",
  ranked: "classée",
  duel: "duel",
  lobby: "privée",
  tournaments: "tournaments",
};

export type PlayTarget = { mode: string; level?: string };

/** Where a `?jouer=` value leads, or null for an unknown one. */
export function playTarget(value: string | null): PlayTarget | null {
  if (!value) return null;
  if (Object.hasOwn(levels, value)) return { mode: "solo", level: levels[value] };
  if (Object.hasOwn(variantInfo, value))
    return { mode: "solo", level: variantInfo[value as keyof typeof variantInfo].label };
  if (Object.hasOwn(modes, value)) return { mode: modes[value] };
  return null;
}
