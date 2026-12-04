import type { Locale } from "@/app/lib/i18n-core";

/** A legal fact the publisher has not filled in yet (see app/lib/legal-info.ts). */
export function Todo({ locale, what }: Readonly<{ locale: Locale; what: string }>) {
  return (
    <mark className="site-todo">
      {locale === "en" ? `[to be completed: ${what}]` : `[à compléter : ${what}]`}
    </mark>
  );
}
