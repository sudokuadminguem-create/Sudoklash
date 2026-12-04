import type { Difficulty } from "@/lib/difficulties";
import { puzzleBank } from "@/lib/puzzle-bank";
import { seededRandom, type Random } from "@/lib/sudoku-generator";

/** Today's date in Paris, as YYYY-MM-DD: the grid changes at midnight French time. */
export function parisDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function shuffled<T>(values: T[], random: Random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * The printable grid of the day for a level, the same for every visitor. A bank puzzle picked
 * with its own seed and disguised by symmetries that keep its difficulty (bands, rows, columns,
 * digits), so it never shows as the daily challenge's grid.
 */
export function printableGrid(level: Difficulty, day = parisDay()) {
  let seed = 2166136261;
  for (const char of `print:${level}:${day}`)
    seed = Math.imul(seed ^ char.codePointAt(0)!, 16777619) >>> 0;
  const random = seededRandom(seed);
  const bank = puzzleBank[level];
  const base = bank[Math.floor(random() * bank.length)];
  const lines = () =>
    shuffled([0, 1, 2], random).flatMap((band) =>
      shuffled([0, 1, 2], random).map((line) => band * 3 + line),
    );
  const rows = lines(),
    columns = lines(),
    digits = shuffled(["1", "2", "3", "4", "5", "6", "7", "8", "9"], random);
  return Array.from({ length: 81 }, (_, index) => {
    const value = base[rows[Math.floor(index / 9)] * 9 + columns[index % 9]];
    return value === "0" ? "0" : digits[Number(value) - 1];
  }).join("");
}

/** A 9×9 grid as a plain table, readable without JavaScript and printable. */
export function PrintGrid({ puzzle, label }: Readonly<{ puzzle: string; label: string }>) {
  // Each row and cell carries its position as a stable key.
  const rows = Array.from({ length: 9 }, (_, r) => ({
    id: `row-${r}`,
    cells: Array.from({ length: 9 }, (_, c) => ({
      id: `cell-${r * 9 + c}`,
      digit: puzzle[r * 9 + c],
    })),
  }));
  return (
    <table className="print-grid" aria-label={label}>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            {row.cells.map((cell) => (
              <td key={cell.id}>{cell.digit === "0" ? "" : cell.digit}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
