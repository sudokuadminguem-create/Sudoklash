"use client";

import { Maximize, Minimize } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "../lib/i18n";

export function FullscreenButton() {
  const { t } = useI18n();
  const [available, setAvailable] = useState(false);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const sync = () => setActive(Boolean(document.fullscreenElement));
    setAvailable(
      document.fullscreenEnabled &&
        typeof document.documentElement.requestFullscreen === "function",
    );
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  if (!available) return null;
  const label = t(active ? "shell.fullscreenExit" : "shell.fullscreenEnter");
  const Icon = active ? Minimize : Maximize;

  async function toggle() {
    setFailed(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="desktop-fullscreen">
      <button className="icon" type="button" aria-label={label} title={label} onClick={toggle}>
        <Icon aria-hidden="true" />
      </button>
      {failed && (
        <span className="desktop-fullscreen-error" role="status">
          {t("shell.fullscreenError")}
        </span>
      )}
    </div>
  );
}
