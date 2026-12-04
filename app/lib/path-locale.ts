import type { Locale } from "./i18n-core";

/** Language of a path: English under /en, French elsewhere. */
export const pathLocale = (pathname: string): Locale =>
  pathname === "/en" || pathname.startsWith("/en/") ? "en" : "fr";
