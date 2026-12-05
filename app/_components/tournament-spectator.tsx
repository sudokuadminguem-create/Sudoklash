"use client";

import { useEffect, useState } from "react";
import { pseudonymClass } from "@/app/lib/pseudonym";
import { Eye } from "lucide-react";
import { authHeaders } from "@/app/lib/auth-headers";
import type { LiveTournament } from "@/lib/tournament-spectator";

const refreshMs = 2000;
const playerStatus = { playing: "En jeu", finished: "Grille terminée", eliminated: "Éliminé" };

/** Message shown instead of the live view: an error, the first load, or the end. */
function statusNotice(error: string | null | undefined, view: LiveTournament | null | undefined) {
  if (error) return error;
  if (!view) return "Chargement du direct…";
  return "Le direct est terminé. Retrouve les résultats dans le classement officiel.";
}

/** A given shows its digit; a cell the leader found shows a mark, never the digit. */
function cellText(given: string, found: boolean) {
  if (given !== "0") return given;
  return found ? "✓" : null;
}

export function TournamentSpectator({ id, onClose }: { id: string; onClose: () => void }) {
  const [view, setView] = useState<LiveTournament | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    let stopped = false;
    const load = async () => {
      if (pending || stopped || document.hidden) return;
      pending = true;
      try {
        const headers = await authHeaders();
        const response = await fetch(`/api/tournaments?id=${encodeURIComponent(id)}&spectate=1`, {
          headers,
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as LiveTournament & { error?: string };
        if (controller.signal.aborted) return;
        if (!response.ok) {
          stopped = response.status === 401 || response.status === 403 || response.status === 404;
          throw new Error(data.error ?? "Le direct est momentanément indisponible.");
        }
        setView(data);
        setError("");
        stopped = !data.live;
      } catch (error) {
        if (!controller.signal.aborted) {
          setView(null);
          setError(
            stopped && error instanceof Error
              ? error.message
              : "Connexion au direct interrompue. Nouvelle tentative automatique…",
          );
        }
      } finally {
        pending = false;
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), refreshMs);
    const resume = () => void load();
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [id]);

  return (
    <section className="panel tournament-card tournament-spectator" aria-label="Mode spectateur">
      <div className="tournament-spectator-heading">
        <div>
          <span className="tournament-live-label">
            <Eye aria-hidden="true" /> MODE SPECTATEUR
          </span>
          <h3>Le tournoi en direct</h3>
        </div>
        <button className="tournament-link" type="button" onClick={onClose}>
          Quitter le direct
        </button>
      </div>
      {error || !view?.live ? (
        <p>
          <output>{statusNotice(error, view)}</output>
        </p>
      ) : (
        <div className="tournament-spectator-content">
          {view.leader && (
            <div className="tournament-leader">
              <h4>
                Grille en tête ·{" "}
                <span className={pseudonymClass(view.ranking[0].usernameColor)}>
                  {view.ranking[0].name}
                </span>
              </h4>
              <p>
                <strong>
                  {view.ranking[0].correct} / {view.total}
                </strong>{" "}
                cases trouvées
              </p>
              <table
                className="tournament-live-grid"
                aria-label={`Grille de ${view.ranking[0].name}, en lecture seule`}
              >
                <tbody>
                  {Array.from({ length: 9 }, (_, row) => (
                    <tr key={row}>
                      {Array.from({ length: 9 }, (_, col) => {
                        const index = row * 9 + col;
                        const given = view.leader!.givens[index];
                        const found = view.leader!.found[index] === "1";
                        return (
                          <td key={col} className={found ? "tournament-found" : undefined}>
                            <span>{cellText(given, found)}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="tournament-grid-key">
                <span>Chiffres de départ</span>
                <span>Cases trouvées (chiffres masqués)</span>
              </p>
            </div>
          )}
          <div>
            <h4>Classement en direct</h4>
            <p>Trié par cases correctement remplies. Les cases de départ ne comptent pas.</p>
            <ol
              className="tournament-ranking tournament-live-ranking"
              aria-label="Classement provisoire"
            >
              {view.ranking.map((row) => (
                <li key={row.place}>
                  <b>
                    {row.place}.{" "}
                    <span className={pseudonymClass(row.usernameColor)}>{row.name}</span>
                  </b>
                  <span>
                    {row.correct} / {view.total} · {playerStatus[row.status]}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
