// Who publishes Sudoklash. The legal pages (legal notice, terms, privacy policy) read every
// fact about the publisher from here. A value left empty is shown as "to be completed" on
// the page: fill in every field before opening the site to the public.

export const legalInfo = {
  /** Trade name of the service. */
  siteName: "Sudoklash",
  /** Legal name of the publisher: your full name (sole trader) or the company name. */
  publisherName: "",
  /** Legal form, e.g. "Entrepreneur individuel (micro-entreprise)" or "SAS au capital de 1 000 €". */
  legalForm: "",
  /** Registered address. */
  address: "",
  /** SIREN/SIRET number, and RCS/RNE registration if any. */
  registration: "",
  /** Intra-community VAT number, or "TVA non applicable, art. 293 B du CGI". */
  vat: "",
  /** Person legally responsible for the content (directeur de la publication). */
  publicationDirector: "",
  /** Contact address for users, support, legal and privacy requests. */
  contactEmail: "",
  /** Hosting provider: name, address and phone or website (required by French law, LCEN). */
  host: "",
  /** Date of the last update of the legal pages, shown on each one. */
  updated: "2026-12-04",
};

/** Third parties that process data for Sudoklash (shown in the privacy policy). */
export const processors = {
  supabase: "Supabase Inc. (authentification et comptes / authentication and accounts)",
  stripe: "Stripe Payments Europe Ltd. (paiements / payments)",
  cloudflare: "Cloudflare Inc. (hébergement et base de données / hosting and database)",
};
