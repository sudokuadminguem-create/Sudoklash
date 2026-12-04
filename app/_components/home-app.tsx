"use client";
import { PremiumEffectProvider } from "./premium-effects";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  CalendarDays,
  Check,
  Coins,
  Flame,
  Gamepad2,
  Handshake,
  Medal,
  LockKeyhole,
  Menu,
  Settings,
  Smartphone,
  Swords,
  Trophy,
  UserRound,
  Users,
  X,
  Zap,
} from "lucide-react";
import "../sudoku-grid.css";
import "../hint-techniques.css";
import "../mobile.css";
import "../i18n.css";
import "../pwa.css";
import { WalletBalances } from "./wallet-balances";
import { FullscreenButton } from "./fullscreen-button";
import { AccountButton } from "./account-button";
import { AchievementBoard } from "./achievement-board";
import { ChallengeAnnouncer } from "./challenge-announcer";
import { AccountOverview } from "./account-overview";
import { AuthDialog } from "./auth-dialog";
import { Leaderboard } from "./leaderboard";
import { SupportPodium } from "./support";
import { TournamentBanner, useTournaments } from "./tournaments";
import { GuestDailyInvite, HomeAccountButton, PlayModeContent } from "./home-play";
import { RealFriends } from "./real-friends";
import { useDuelInvites } from "../lib/use-duel-invites";
import { InvitationDialog, InviteTeaser, useInvitations } from "./invitations";
import { pendingInvitationKey } from "../lib/invite-link";
import { isInviteCode } from "@/lib/invitations";
import { InstallGuide } from "./install-guide";
import { PwaStatus } from "./pwa-status";
import { SettingsPanel } from "./settings-panel";
import { Shop } from "./shop";
import { authHeaders } from "../lib/auth-headers";
import { I18nProvider, useI18n } from "../lib/i18n";
import type { Locale, MessageKey } from "../lib/i18n-core";
import { playTarget } from "../lib/deep-link";
import { homePath } from "../lib/site-pages";
import { SiteFooter } from "../_site/site-footer";
import { LanguageHint } from "./language-hint";
import { useInstall } from "../lib/pwa";
import { SettingsProvider } from "../lib/settings";
import { supabase } from "../lib/supabase";
import { useAccount } from "@/hooks/use-account";
import { useLivePresence } from "@/hooks/use-live-presence";
import { useCosmetics } from "@/hooks/use-cosmetics";
import { gridThemes } from "@/lib/cosmetics";

type View = "jouer" | "compte" | "classement" | "amis" | "boutique" | "defis" | "parametres";
const nav = [
  ["jouer", "nav.play", Gamepad2],
  ["defis", "nav.challenges", Medal],
  ["classement", "nav.ranking", Trophy],
  ["amis", "nav.friends", Users],
  ["compte", "nav.account", UserRound],
  ["boutique", "nav.shop", Coins],
  ["parametres", "nav.settings", Settings],
] as const satisfies readonly (readonly [View, MessageKey, unknown])[];
const modeTabs = [
  ["classée", "mode.ranked", Swords],
  ["solo", "mode.solo", Zap],
  ["daily", "mode.daily", CalendarDays],
  ["tournaments", "mode.tournaments", Trophy],
  ["hebdo", "mode.weekly", Flame],
  ["duel", "mode.duel", Handshake],
  ["privée", "mode.lobby", Users],
] as const satisfies readonly (readonly [string, MessageKey, unknown])[];
const titleKeys: Record<View, MessageKey> = {
  jouer: "title.play",
  compte: "title.account",
  classement: "title.ranking",
  amis: "title.friends",
  boutique: "title.shop",
  defis: "title.challenges",
  parametres: "title.settings",
};

/** The game. `locale` is set by the page when the address carries a language (`/en`). */
export function HomeApp({ locale }: Readonly<{ locale?: Locale }>) {
  return (
    <I18nProvider locale={locale}>
      <HomeContent />
    </I18nProvider>
  );
}

function HomeContent() {
  const { t, locale } = useI18n();
  const { platform: installPlatform, requestInstall } = useInstall();
  const installGuide = useRef<HTMLDialogElement>(null);
  const openInstall = async () => {
    if (!(await requestInstall()) && installGuide.current && !installGuide.current.open) {
      installGuide.current.showModal();
    }
  };
  const onlineCount = useLivePresence();
  const tournamentFeed = useTournaments();
  const [tournamentId, setTournamentId] = useState<string | null>(null);
  const openTournament = (id?: string) => {
    setTournamentId(id ?? null);
    setMode("tournaments");
  };
  const fr = locale === "fr";
  const [view, setView] = useState<View>("jouer"),
    [mode, setMode] = useState("solo"),
    [mobile, setMobile] = useState(false),
    [toast, setToast] = useState(""),
    [me, setMe] = useState<{ signedIn: boolean; isAdmin: boolean; displayName: string | null }>({
      signedIn: false,
      isAdmin: false,
      displayName: null,
    }),
    // A friend picked in the friends list, waiting to be challenged on the duel screen.
    [duelTarget, setDuelTarget] = useState<{ id: string; username: string } | null>(null),
    [authOpen, setAuthOpen] = useState(false),
    [invitationOpen, setInvitationOpen] = useState(false),
    [signupInvitation, setSignupInvitation] = useState<string | undefined>(),
    [startSignup, setStartSignup] = useState(false),
    [editPhoto, setEditPhoto] = useState(false),
    [friendRequestFocus, setFriendRequestFocus] = useState(0),
    [recovery, setRecovery] = useState(false),
    [recoveryStatus, setRecoveryStatus] = useState<"checking" | "ready" | "expired">("checking"),
    // A solo grid requested by a `?jouer=` link, started once the solo panel is shown.
    [startLevel, setStartLevel] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const target = playTarget(url.searchParams.get("jouer"));
    if (url.searchParams.has("jouer")) {
      url.searchParams.delete("jouer");
      window.history.replaceState(window.history.state, "", url);
    }
    if (target) {
      setMode(target.mode);
      setStartLevel(target.level ?? null);
    }
  }, []);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    if (
      query.has("premium_session") ||
      query.has("premium_cancelled") ||
      query.has("support_session") ||
      query.has("support_cancelled")
    )
      setView("boutique");
  }, []);
  const account = useAccount();
  const invitations = useInvitations(account.user?.id, !!account.profile?.username);
  useEffect(() => {
    if (account.loading) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("reset") === "1") return;
    const code = url.searchParams.get("invitation");
    if (isInviteCode(code)) {
      if (!account.user) {
        try {
          sessionStorage.setItem(pendingInvitationKey, code);
        } catch {}
        setSignupInvitation(code);
        setStartSignup(true);
        setAuthOpen(true);
      }
      url.searchParams.delete("invitation");
      window.history.replaceState(window.history.state, "", url);
    } else if (!account.user) {
      try {
        const saved = sessionStorage.getItem(pendingInvitationKey);
        if (isInviteCode(saved)) setSignupInvitation(saved);
      } catch {}
    }
  }, [account.loading, account.user]);
  const cosmetics = useCosmetics(account);
  useEffect(() => {
    if (!editPhoto || view !== "compte" || !cosmetics.state) return;
    const editor = document.getElementById("profile-photo-editor");
    if (!editor) return;
    editor.scrollIntoView({ block: "center" });
    editor.querySelector<HTMLInputElement>("input[type=file]")?.focus({ preventScroll: true });
    setEditPhoto(false);
  }, [editPhoto, view, cosmetics.state]);
  useEffect(() => {
    if (account.user && (view === "compte" || view === "boutique" || view === "defis"))
      void cosmetics.refresh();
  }, [view, account.user?.id]);
  useEffect(() => {
    document.body.classList.toggle("menu-open", mobile);
    return () => document.body.classList.remove("menu-open");
  }, [mobile]);
  useEffect(() => {
    if (account.loading) return;
    let active = true;
    authHeaders()
      .then((headers) => fetch("/api/me", { cache: "no-store", headers }))
      .then(
        (response) =>
          response.json() as Promise<{
            signedIn: boolean;
            isAdmin: boolean;
            displayName: string | null;
          }>,
      )
      .then((value) => {
        if (active) setMe(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [account.loading, account.user?.id]);
  useEffect(() => {
    let active = true;
    const url = new URL(window.location.href);
    if (url.searchParams.get("reset") === "1") {
      setRecovery(true);
      setAuthOpen(true);
      if (url.searchParams.has("error") || new URLSearchParams(url.hash.slice(1)).has("error"))
        setRecoveryStatus("expired");
      else
        void supabase.auth
          .getSession()
          .then(({ data, error }) => {
            if (active) setRecoveryStatus(!error && data.session ? "ready" : "expired");
          })
          .catch(() => {
            if (active) setRecoveryStatus("expired");
          });
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        setRecovery(true);
        setRecoveryStatus("ready");
        setAuthOpen(true);
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (account.user && !account.loading && !account.profile?.username && !recovery) {
      const timer = setTimeout(() => setAuthOpen(true), 0);
      return () => clearTimeout(timer);
    }
  }, [account.user, account.loading, account.profile?.username, recovery]);
  const closeAuth = () => {
    setStartSignup(false);
    setAuthOpen(false);
  };
  const returnHomeAfterSignIn = () => {
    closeAuth();
    setView("jouer");
    setMode("solo");
    setTournamentId(null);
    setDuelTarget(null);
    setMobile(false);
    window.scrollTo(0, 0);
  };
  const notify = (s: string) => {
      setToast(s);
      setTimeout(() => setToast(""), 2400);
    },
    title = t(titleKeys[view]);
  const duelInvites = useDuelInvites(account.user?.id, (from) =>
    notify(t("shell.duelInvite", { from })),
  );
  const activeTheme = gridThemes.find((t) => t.id === cosmetics.state?.themeId) ?? gridThemes[0];
  return (
    <SettingsProvider>
      <PremiumEffectProvider effectId={cosmetics.state?.victoryEffectId ?? "none"}>
        <main
          className="shell"
          lang={locale}
          style={
            {
              "--grid-one": activeTheme.colors[0],
              "--grid-two": activeTheme.colors[1],
            } as CSSProperties
          }
        >
          <PwaStatus />
          <LanguageHint />
          {installPlatform && <InstallGuide dialog={installGuide} platform={installPlatform} />}
          <ChallengeAnnouncer
            account={account}
            cosmetics={cosmetics}
            onDiscover={() => {
              setView("defis");
              void cosmetics.refresh();
            }}
          />
          <a className="skip-link" href="#contenu">
            {t("shell.skip")}
          </a>
          <aside id="main-menu" className={mobile ? "side open" : "side"}>
            <div className="brand">
              {/* The wordmark alongside this decorative image provides the accessible name. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="brandmark"
                src="/icons/case-decisive-192.png"
                alt=""
                width={40}
                height={40}
              />
              <span className="brand-name">Sudoklash</span>
              <button
                className="close"
                aria-label={t("shell.menuClose")}
                onClick={() => setMobile(false)}
              >
                <X />
              </button>
            </div>
            <nav>
              {nav.map(([id, label, I]) => (
                <button
                  key={id}
                  className={view === id ? "active" : ""}
                  onClick={() => {
                    setView(id);
                    setMobile(false);
                  }}
                >
                  <I />
                  <span>{t(label)}</span>
                </button>
              ))}
              {me.isAdmin && (
                <a className="admin-link" href="/admin">
                  <LockKeyhole />
                  <span>{t("shell.admin")}</span>
                </a>
              )}
            </nav>
            <div className="season">
              <span>{t("shell.beta")}</span>
              <b>{t("shell.betaTitle")}</b>
              <div>
                <i style={{ width: "100%" }} />
              </div>
              <small>{t("shell.betaNote")}</small>
            </div>
          </aside>
          <button
            className={mobile ? "scrim show" : "scrim"}
            aria-label={t("shell.menuClose")}
            tabIndex={mobile ? 0 : -1}
            onClick={() => setMobile(false)}
          />
          <section className="app">
            <header>
              <button
                className="menub"
                aria-label={t("shell.menuOpen")}
                aria-expanded={mobile}
                aria-controls="main-menu"
                onClick={() => setMobile(true)}
              >
                <Menu />
              </button>
              <div className="page-title">
                <span className="crumb">Sudoklash</span>
                <h1>{title}</h1>
              </div>
              <div className="header-actions">
                <FullscreenButton />
                {account.user && !account.loading && (
                  <WalletBalances
                    coins={cosmetics.state?.coins}
                    gems={cosmetics.state?.gems}
                    locale={locale}
                    openShop={() => setView("boutique")}
                  />
                )}
                <AccountButton
                  key={account.user?.id ?? "guest"}
                  account={account}
                  cosmetics={cosmetics}
                  onAccount={() => setView("compte")}
                  onFriends={() => {
                    setFriendRequestFocus((value) => value + 1);
                    setView("amis");
                  }}
                  onDuels={() => {
                    setMode("duel");
                    setView("jouer");
                  }}
                  onEditPhoto={() => {
                    setEditPhoto(true);
                    setView("compte");
                  }}
                  onOpen={() => setAuthOpen(true)}
                />
              </div>
            </header>
            <div className="content" id="contenu" tabIndex={-1}>
              {view === "jouer" && (
                <>
                  <section className="welcome">
                    <div>
                      <span className="live">
                        <i />
                        {t("home.live")}
                      </span>
                      <h2>{t("home.title")}</h2>
                      <p>{t("home.lead")}</p>
                      <div className="invite-home-actions">
                        {installPlatform && (
                          <button
                            className="install-cta"
                            type="button"
                            onClick={() => void openInstall()}
                          >
                            <Smartphone aria-hidden="true" />
                            {t("install.label")}
                          </button>
                        )}
                        <InviteTeaser session={invitations} open={() => setInvitationOpen(true)} />
                      </div>
                    </div>
                    <HomeAccountButton
                      account={account}
                      cosmetics={cosmetics}
                      onClick={() => (account.user ? setView("compte") : setAuthOpen(true))}
                    />
                  </section>
                  {!account.loading && !account.user && (
                    <GuestDailyInvite
                      fr={fr}
                      daily={mode === "daily"}
                      onDiscover={() => setMode("daily")}
                      onSignup={() => {
                        setStartSignup(true);
                        setAuthOpen(true);
                      }}
                    />
                  )}
                  <SupportPodium />
                  <TournamentBanner feed={tournamentFeed} onOpen={openTournament} />
                  <div className="mode-tabs">
                    {modeTabs.map(([id, label, I]) => (
                      <button
                        key={id}
                        onClick={() => (id === "tournaments" ? openTournament() : setMode(id))}
                        aria-pressed={mode === id}
                        className={mode === id ? "active" : ""}
                      >
                        <I />
                        {id === "classée" ? (
                          <span className="ranked-tab-copy">
                            {t(label)}
                            <span className="ranked-online">
                              {onlineCount === null
                                ? "—"
                                : new Intl.NumberFormat(locale).format(onlineCount)}{" "}
                              {fr ? "en ligne" : "online"}
                            </span>
                          </span>
                        ) : (
                          t(label)
                        )}
                        {id === "duel" && duelInvites > 0 && <small>{duelInvites}</small>}
                      </button>
                    ))}
                  </div>
                  <PlayModeContent
                    mode={mode}
                    account={account}
                    cosmetics={cosmetics}
                    notify={notify}
                    openAuth={() => setAuthOpen(true)}
                    tournaments={{ feed: tournamentFeed, id: tournamentId, onOpen: openTournament }}
                    duelTarget={duelTarget}
                    onDuelTargetUsed={() => setDuelTarget(null)}
                    startLevel={startLevel}
                    onStartLevelUsed={() => setStartLevel(null)}
                  />
                </>
              )}
              {view === "compte" && (
                <AccountOverview
                  account={account}
                  cosmetics={cosmetics}
                  notify={notify}
                  openAuth={() => setAuthOpen(true)}
                  openInvitations={() => setInvitationOpen(true)}
                />
              )}
              {view === "defis" && (
                <AchievementBoard
                  account={account}
                  cosmetics={cosmetics}
                  notify={notify}
                  openAuth={() => setAuthOpen(true)}
                />
              )}
              {view === "classement" && <Leaderboard />}
              {view === "amis" && (
                <RealFriends
                  requestFocus={friendRequestFocus}
                  account={account}
                  notify={notify}
                  openAuth={() => setAuthOpen(true)}
                  onChallenge={(friend) => {
                    setDuelTarget(friend);
                    setMode("duel");
                    setView("jouer");
                  }}
                />
              )}
              {view === "parametres" && (
                <SettingsPanel
                  notify={notify}
                  account={account}
                  openAuth={() => setAuthOpen(true)}
                  openInstall={installPlatform ? openInstall : undefined}
                />
              )}
              {view === "boutique" && (
                <Shop
                  notify={notify}
                  cosmetics={cosmetics}
                  account={account}
                  openAuth={() => setAuthOpen(true)}
                />
              )}
            </div>
            <SiteFooter locale={locale} alternate={homePath(fr ? "en" : "fr")} />
          </section>
          {toast && (
            <div className="toast" role="status" aria-live="polite">
              <Check />
              {toast}
              <button
                type="button"
                className="toast-close"
                aria-label={fr ? "Fermer la notification" : "Dismiss notification"}
                onClick={() => setToast("")}
              >
                <X aria-hidden="true" />
              </button>
            </div>
          )}
          {invitationOpen && (
            <InvitationDialog
              session={invitations}
              username={account.profile?.username}
              close={() => setInvitationOpen(false)}
              signIn={() => {
                setInvitationOpen(false);
                setAuthOpen(true);
              }}
              onEquip={account.refresh}
            />
          )}
          {authOpen && (
            <AuthDialog
              account={account}
              startSignup={startSignup}
              signupInvitation={signupInvitation}
              onSignupComplete={() => setSignupInvitation(undefined)}
              recovery={recovery}
              recoveryStatus={recoveryStatus}
              onRecovered={() => {
                setRecovery(false);
                window.history.replaceState({}, "", window.location.pathname);
                setAuthOpen(false);
                notify("Mot de passe mis à jour");
              }}
              onAuthenticated={returnHomeAfterSignIn}
              onClose={closeAuth}
            />
          )}
        </main>
      </PremiumEffectProvider>
    </SettingsProvider>
  );
}
