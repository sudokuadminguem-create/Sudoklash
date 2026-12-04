"use client";
import { useEffect, useState } from "react";
import { LOCALE_KEY } from "@/app/lib/i18n-core";

const DISMISSED_KEY = "sudoklash:language-hint";

/**
 * On the French home page, offers the English version to a visitor whose browser is in
 * English and who has not picked a language yet. A suggestion rather than a redirect, so
 * search engines (which browse in English) still index the French page as French.
 */
export function LanguageHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      const fresh =
        window.location.pathname === "/" &&
        !window.localStorage.getItem(LOCALE_KEY) &&
        !window.localStorage.getItem(DISMISSED_KEY) &&
        navigator.language.toLowerCase().startsWith("en");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShow(fresh);
    } catch {
      // No storage: no suggestion.
    }
  }, []);
  if (!show) return null;
  const remember = (key: string, value: string) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {}
  };
  return (
    <aside className="language-hint" lang="en" aria-label="Language">
      <span>Sudoklash is also available in English.</span>
      {/* A full page load: the English page is rendered in English by the server. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/en" hrefLang="en" onClick={() => remember(LOCALE_KEY, "en")}>
        Switch to English
      </a>
      <button
        type="button"
        onClick={() => {
          remember(DISMISSED_KEY, "1");
          setShow(false);
        }}
      >
        Rester en français
      </button>
    </aside>
  );
}
