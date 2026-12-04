"use client";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, LockKeyhole, Save, ShieldCheck } from "lucide-react";
import { authHeaders } from "@/app/lib/auth-headers";
import MajesticCollection from "./majestic-collection";
import ErrorLog from "./error-log";

type Kind = "daily" | "weekly";
type Config = { title: string; puzzle: string };

export default function AdminPanel({ displayName }: Readonly<{ displayName: string }>) {
  const [configs, setConfigs] = useState<Record<Kind, Config> | null>(null),
    [section, setSection] = useState<"grids" | "majestic" | "errors">("grids"),
    [saving, setSaving] = useState<Kind | null>(null),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    authHeaders()
      .then((headers) => fetch("/api/admin/challenges", { cache: "no-store", headers }))
      .then(async (response) => {
        if (!response.ok) throw new Error(`Réglages indisponibles (${response.status})`);
        return response.json() as Promise<Record<Kind, Config>>;
      })
      .then(setConfigs)
      .catch(() => setError("Impossible de charger les réglages."));
  }, []);
  const update = (kind: Kind, key: keyof Config, value: string) =>
    setConfigs((current) =>
      current ? { ...current, [kind]: { ...current[kind], [key]: value } } : current,
    );
  const save = async (kind: Kind) => {
    if (!configs) return;
    setSaving(kind);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ kind, ...configs[kind] }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(
          body.error === "invalid_puzzle"
            ? "La grille doit contenir exactement 81 chiffres et posséder une solution."
            : "Enregistrement impossible.",
        );
        return;
      }
      setMessage(`${kind === "daily" ? "Grille quotidienne" : "Grille hebdomadaire"} mise à jour.`);
    } catch {
      setError("Enregistrement impossible. Vérifiez votre connexion.");
    } finally {
      setSaving(null);
    }
  };
  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a href="/">
          <ChevronLeft />
          Retour au jeu
        </a>
        <div>
          <LockKeyhole />
          <span>Sudoklash</span>
          <b>Administration privée</b>
        </div>
        <small>{displayName}</small>
      </header>
      <section className="admin-content">
        <div className="admin-intro">
          <div>
            <span className="admin-pill">
              <ShieldCheck />
              Accès propriétaire uniquement
            </span>
            <h1>Panneau d’administration</h1>
            <p>
              Gère les grilles quotidiennes et hebdomadaires, consulte ta collection privée de défis
              Majestueux et les erreurs rencontrées en production.
            </p>
          </div>
        </div>
        <nav className="admin-section-tabs" aria-label="Rubriques d’administration">
          <button
            className={section === "grids" ? "active" : ""}
            aria-current={section === "grids" ? "page" : undefined}
            onClick={() => setSection("grids")}
          >
            Grilles du jour et de la semaine
          </button>
          <button
            className={section === "majestic" ? "active" : ""}
            aria-current={section === "majestic" ? "page" : undefined}
            onClick={() => setSection("majestic")}
          >
            Majestueux · 25 défis cachés
          </button>
          <button
            className={section === "errors" ? "active" : ""}
            aria-current={section === "errors" ? "page" : undefined}
            onClick={() => setSection("errors")}
          >
            Erreurs
          </button>
        </nav>
        {section === "errors" ? (
          <ErrorLog />
        ) : section === "majestic" ? (
          <MajesticCollection />
        ) : (
          <>
            {error && <div className="admin-alert error">{error}</div>}
            {message && (
              <div className="admin-alert success">
                <Check />
                {message}
              </div>
            )}
            {!configs ? (
              <div className="admin-loading">Chargement des réglages…</div>
            ) : (
              <div className="admin-grid">
                {(["daily", "weekly"] as Kind[]).map((kind) => (
                  <article className="admin-card" key={kind}>
                    <span>{kind === "daily" ? "DÉFI QUOTIDIEN" : "DÉFI HEBDOMADAIRE"}</span>
                    <h2>{kind === "daily" ? "Chaque jour" : "Chaque semaine"}</h2>
                    <label>
                      <span>Nom du défi</span>
                      <input
                        value={configs[kind].title}
                        maxLength={80}
                        onChange={(event) => update(kind, "title", event.target.value)}
                      />
                    </label>
                    <label>
                      <span>Grille Sudoku</span>
                      <textarea
                        value={configs[kind].puzzle}
                        maxLength={81}
                        spellCheck={false}
                        onChange={(event) =>
                          update(kind, "puzzle", event.target.value.replace(/\D/g, ""))
                        }
                      />
                      <small>
                        {configs[kind].puzzle.length}/81 chiffres · utilisez 0 pour une case vide
                      </small>
                    </label>
                    <button onClick={() => save(kind)} disabled={saving !== null}>
                      <Save />
                      {saving === kind ? "Enregistrement…" : "Enregistrer"}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
