"use client";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { authHeaders } from "@/app/lib/auth-headers";
import type { StoredError } from "@/lib/error-reports";

const when = (ms: number) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(ms);

/** Production errors of the last 30 days, grouped, most recent first. */
export default function ErrorLog() {
  const [errors, setErrors] = useState<StoredError[] | null>(null),
    [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      const response = await fetch("/api/admin/errors", {
        cache: "no-store",
        headers: await authHeaders(),
      });
      if (!response.ok) throw new Error(String(response.status));
      setErrors(((await response.json()) as { errors: StoredError[] }).errors);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const clear = async (fingerprint?: string) => {
    if (!fingerprint && !window.confirm("Effacer toutes les erreurs enregistrées ?")) return;
    const query = fingerprint ? `?fingerprint=${fingerprint}` : "";
    await fetch(`/api/admin/errors${query}`, {
      method: "DELETE",
      headers: await authHeaders(),
    }).catch(() => {});
    await load();
  };
  return (
    <div className="admin-errors">
      <div className="admin-errors-bar">
        <p>
          Erreurs rencontrées par le serveur et par les navigateurs des joueurs, regroupées et
          conservées 30 jours. Effacez une erreur une fois corrigée : si elle revient, elle
          réapparaîtra.
        </p>
        <button type="button" onClick={() => void load()}>
          <RefreshCw /> Actualiser
        </button>
        {!!errors?.length && (
          <button type="button" onClick={() => void clear()}>
            <Trash2 /> Tout effacer
          </button>
        )}
      </div>
      {failed && <div className="admin-alert error">Impossible de charger les erreurs.</div>}
      {!errors && !failed && <div className="admin-loading">Chargement…</div>}
      {errors?.length === 0 && (
        <div className="admin-alert success">Aucune erreur enregistrée.</div>
      )}
      {errors?.map((e) => (
        <details className="admin-error" key={e.fingerprint}>
          <summary>
            <span className={`admin-error-source ${e.source}`}>
              {e.source === "server" ? "Serveur" : "Navigateur"}
            </span>
            <b>{e.message}</b>
            <small>
              ×{e.count} · dernière {when(e.lastSeen)}
              {e.path ? ` · ${e.path}` : ""}
            </small>
          </summary>
          <dl>
            <dt>Première occurrence</dt>
            <dd>{when(e.firstSeen)}</dd>
            {e.userAgent && (
              <>
                <dt>Navigateur</dt>
                <dd>{e.userAgent}</dd>
              </>
            )}
            {e.userId && (
              <>
                <dt>Compte</dt>
                <dd>{e.userId}</dd>
              </>
            )}
          </dl>
          {e.stack && <pre>{e.stack}</pre>}
          <button type="button" onClick={() => void clear(e.fingerprint)}>
            <Trash2 /> Marquer comme corrigée
          </button>
        </details>
      ))}
    </div>
  );
}
