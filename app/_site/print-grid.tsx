import type { Difficulty } from "@/lib/difficulties";
import { pickPuzzle } from "@/lib/puzzle-picker";
import { seededRandom } from "@/lib/sudoku-generator";

/** Today's date in Paris, as YYYY-MM-DD: the grid changes at midnight French time. */
export function parisDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * The printable grid of the day for a level, the same for every visitor. Drawn from the bank
 * with its own seed and reshuffled by symmetry, so it is never the daily challenge's puzzle.
 */
export function printableGrid(level: Difficulty, day = parisDay()) {
  let seed = 2166136261;
  for (const char of `print:${level}:${day}`)
    seed = Math.imul(seed ^ char.codePointAt(0)!, 16777619) >>> 0;
  return pickPuzzle(level, seededRandom(seed)).puzzle;
}

/** A 9×9 grid as a plain table, readable without JavaScript and printable. */
export function PrintGrid({ puzzle, label }: Readonly<{ puzzle: string; label: string }>) {
  const rows = Array.from({ length: 9 }, (_, r) => puzzle.slice(r * 9, r * 9 + 9).split(""));
  return (
    <table className="print-grid" aria-label={label}>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((digit, c) => (
              <td key={c}>{digit === "0" ? "" : digit}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
