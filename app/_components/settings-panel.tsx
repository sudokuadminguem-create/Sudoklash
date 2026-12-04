"use client";
import { useI18n } from "@/app/lib/i18n";
import { supabase } from "@/app/lib/supabase";
import { useState } from "react";
import type { Account } from "@/hooks/use-account";
import { PrivacySettings } from "./privacy-settings";
import { locales, type MessageKey } from "@/app/lib/i18n-core";
import {
  defaultSettings,
  fontScales,
  oneHandedModes,
  useSettings,
  type Settings,
} from "@/app/lib/settings";

/** The settings that are a simple on/off switch. */
type Switch = Exclude<keyof Settings, "fontScale" | "oneHanded">;

const groups: { title: MessageKey; items: Switch[] }[] = [
  {
    title: "settings.group.grid",
    items: ["highlightUnits", "highlightSame", "autoRemoveNotes", "largeDigits"],
  },
  { title: "settings.group.display", items: ["highContrast", "colorblind", "streamerMode"] },
  {
    title: "settings.group.game",
    items: ["showTimer", "confirmNewGrid", "vibrate", "hapticKeys"],
  },
];

/** Player preferences, saved on this device. */
export function SettingsPanel({
  notify,
  account,
  openAuth,
  openInstall,
}: Readonly<{
  notify: (s: string) => void;
  account?: Account;
  openAuth?: () => void;
  openInstall?: () => Promise<void>;
}>) {
  const [tab, setTab] = useState<"preferences" | "privacy">("preferences");
  const { settings, update } = useSettings();
  const { t, locale, setLocale } = useI18n();
  const [signingOut, setSigningOut] = useState(false);
  const fr = locale === "fr";
  let signOutLabel = fr ? "Déconnexion" : "Sign out";
  if (signingOut) signOutLabel = fr ? "Déconnexion…" : "Signing out…";
  const signOut = async () => {
    setSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      notify(fr ? "Tu es déconnecté." : "You are signed out.");
    } catch {
      notify(fr ? "Déconnexion impossible. Réessaie." : "Could not sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  };
  return (
    <div className="panel settings-panel">
      <div className="panel-head">
        <span className="eyebrow">{t("settings.eyebrow")}</span>
        <h2>{t("settings.title")}</h2>
        <p className="panel-copy">{t("settings.copy")}</p>
      </div>
      {account?.user && (
        <section className="settings-group">
          <h3>{fr ? "Connexion" : "Sign-in"}</h3>
          <div className="setting-row">
            <span>
              <b>{fr ? "Session active" : "Signed in"}</b>
              <small>
                {fr
                  ? "Ta session est mémorisée sur cet appareil."
                  : "Your session is remembered on this device."}
              </small>
            </span>
            <button
              type="button"
              className="primary"
              disabled={signingOut}
              onClick={() => void signOut()}
            >
              {signOutLabel}
            </button>
          </div>
        </section>
      )}
      <fieldset
        className="settings-tabs"
        aria-label={locale === "fr" ? "Rubriques des paramètres" : "Settings sections"}
      >
        <button
          className={tab === "preferences" ? "active" : ""}
          aria-pressed={tab === "preferences"}
          onClick={() => setTab("preferences")}
        >
          {locale === "fr" ? "Préférences" : "Preferences"}
        </button>
        <button
          className={tab === "privacy" ? "active" : ""}
          aria-pressed={tab === "privacy"}
          onClick={() => setTab("privacy")}
        >
          {locale === "fr" ? "Confidentialité" : "Privacy"}
        </button>
      </fieldset>
      {tab === "privacy" ? (
        account && (
          <PrivacySettings
            key={account.user?.id ?? "guest"}
            account={account}
            openAuth={openAuth ?? (() => {})}
            notify={notify}
          />
        )
      ) : (
        <>
          <section className="settings-group">
            <h3>{t("language.title")}</h3>
            <div className="setting-row" role="radiogroup" aria-labelledby="language-label">
              <span>
                <b id="language-label">{t("language.label")}</b>
                <small>{t("language.help")}</small>
              </span>
              <span className="language-choices">
                {locales.map((code) => (
                  <button
                    key={code}
                    role="radio"
                    aria-checked={locale === code}
                    lang={code}
                    className={locale === code ? "active" : ""}
                    onClick={() => setLocale(code)}
                  >
                    {t(`language.${code}`)}
                  </button>
                ))}
              </span>
            </div>
          </section>
          {groups.map((group) => (
            <section key={group.title} className="settings-group">
              <h3>{t(group.title)}</h3>
              {group.items.map((key) => (
                <label
                  key={key}
                  className="setting-row"
                  aria-label={t(`settings.${key}` as MessageKey)}
                >
                  <span>
                    <b>{t(`settings.${key}` as MessageKey)}</b>
                    <small>{t(`settings.${key}.help` as MessageKey)}</small>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    className="setting-switch"
                    checked={settings[key]}
                    onChange={(e) => update({ [key]: e.target.checked })}
                  />
                </label>
              ))}
            </section>
          ))}
          <section className="settings-group">
            <h3>{t("settings.obs.title")}</h3>
            <div className="setting-row">
              <span>
                <b>{t("settings.obs.source")}</b>
                <small>{t("settings.obs.help")}</small>
                <small>
                  <a
                    href="https://obsproject.com/kb/window-capture-sources"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("settings.obs.guide")}
                  </a>
                </small>
              </span>
            </div>
          </section>
          <section className="settings-group">
            <h3>{t("settings.group.mobile")}</h3>
            <div className="setting-row one-handed" role="radiogroup" aria-labelledby="one-handed">
              <span>
                <b id="one-handed">{t("oneHanded.label")}</b>
                <small>{t("oneHanded.help")}</small>
              </span>
              <span className="hand-choices">
                {oneHandedModes.map((value) => (
                  <button
                    key={value}
                    role="radio"
                    aria-checked={settings.oneHanded === value}
                    className={settings.oneHanded === value ? "active" : ""}
                    onClick={() => update({ oneHanded: value })}
                  >
                    {t(`oneHanded.${value}`)}
                  </button>
                ))}
              </span>
            </div>
          </section>
          <section className="settings-group">
            <h3>{t("settings.group.textSize")}</h3>
            <div className="setting-row font-scale-row">
              <span>
                <b>{t("settings.fontScale")}</b>
                <small>{t("settings.fontScale.help")}</small>
              </span>
              <div
                className="font-scale"
                role="radiogroup"
                aria-label={t("settings.group.textSize")}
              >
                {fontScales.map((scale) => (
                  <button
                    key={scale}
                    role="radio"
                    aria-checked={settings.fontScale === scale}
                    className={settings.fontScale === scale ? "active" : ""}
                    onClick={() => update({ fontScale: scale })}
                  >
                    {t(`fontScale.${scale}`)}
                  </button>
                ))}
              </div>
            </div>
          </section>
          {openInstall && (
            <section className="settings-group">
              <h3>{t("install.title")}</h3>
              <div className="setting-row">
                <span>
                  <b>{t("install.label")}</b>
                  <small>{t("install.help")}</small>
                </span>
                <button className="primary" type="button" onClick={() => void openInstall()}>
                  {t("install.button")}
                </button>
              </div>
            </section>
          )}
          <button
            className="settings-reset"
            onClick={() => {
              update(defaultSettings);
              notify(t("shell.settingsReset"));
            }}
          >
            {t("settings.reset")}
          </button>
        </>
      )}
    </div>
  );
}
