"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  defaultLocale,
  detectLocale,
  LOCALE_KEY,
  translator,
  type Locale,
  type Translate,
} from "./i18n-core";

type I18n = { locale: Locale; setLocale: (locale: Locale) => void; t: Translate };
const Context = createContext<I18n>({
  locale: defaultLocale,
  setLocale: () => {},
  t: translator(defaultLocale),
});

/**
 * The language of the interface. A page whose URL carries a language (`/en`) passes it as
 * `locale`: the server renders in that language and it wins over any saved choice. Elsewhere
 * the server renders French and the saved choice, if any, applies right after hydration. The
 * browser language alone never switches the French pages: search engines would index English
 * text under French URLs.
 */
export function I18nProvider({
  children,
  locale: fixed,
}: Readonly<{ children: ReactNode; locale?: Locale }>) {
  const [locale, setLocale] = useState<Locale>(fixed ?? defaultLocale);
  useEffect(() => {
    if (fixed) return;
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(LOCALE_KEY);
    } catch {
      // Unreadable storage: French.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocale(detectLocale(saved, undefined));
  }, [fixed]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const chooseLocale = useCallback((next: Locale) => {
    setLocale(next);
    try {
      window.localStorage.setItem(LOCALE_KEY, next);
    } catch {
      // Not saved, but still applied for this visit.
    }
    // On the home page, keep the address in step with the language.
    const path = window.location.pathname;
    if (path === "/" || path === "/en") {
      const url = new URL(window.location.href);
      url.pathname = next === "en" ? "/en" : "/";
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);
  const value = useMemo(
    () => ({ locale, setLocale: chooseLocale, t: translator(locale) }),
    [locale, chooseLocale],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Current language and translator; French outside an I18nProvider. */
export const useI18n = () => useContext(Context);
