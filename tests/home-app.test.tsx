// @vitest-environment jsdom
// The game shell: navigation, links from the content pages, language and dialogs. Every
// screen it shows is tested on its own; here they are stand-ins that expose their callbacks.
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "./support/render";

type Props = Record<string, unknown>;
const state = vi.hoisted(() => ({
  account: {
    loading: false,
    user: null as { id: string } | null,
    profile: null as { username: string } | null,
    refresh: () => {},
  },
  props: {} as Record<string, Props>,
  authListener: null as null | ((event: string, session: unknown) => void),
  session: null as unknown,
  install: null as null | string,
}));
function stub(name: string, extra?: (p: Props) => React.ReactNode) {
  function Stub(p: Props): React.ReactNode {
    state.props[name] = p;
    return (
      <div data-stub={name}>
        {name}
        {extra?.(p)}
      </div>
    );
  }
  return Stub;
}

vi.mock("@/hooks/use-account", () => ({ useAccount: () => state.account }));
vi.mock("@/hooks/use-cosmetics", () => ({
  useCosmetics: () => ({
    state: { coins: 5, gems: 2, themeId: "classic", victoryEffectId: "none", level: 3 },
    refresh: vi.fn(async () => {}),
  }),
}));
vi.mock("@/hooks/use-live-presence", () => ({ useLivePresence: () => 1234 }));
vi.mock("@/app/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: state.session }, error: null }),
      onAuthStateChange: (listener: (event: string, session: unknown) => void) => {
        state.authListener = listener;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
  },
}));
vi.mock("@/app/lib/auth-headers", () => ({ authHeaders: async () => ({}) }));
vi.mock("@/app/lib/pwa", () => ({
  useInstall: () => ({ platform: state.install, requestInstall: async () => false }),
}));
vi.mock("@/app/lib/use-duel-invites", () => ({
  useDuelInvites: (_id: unknown, onInvite: (from: string) => void) => {
    state.props.duelInvites = { onInvite };
    return 2;
  },
}));
vi.mock("@/app/_components/premium-effects", () => ({
  PremiumEffectProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/app/_components/wallet-balances", () => ({ WalletBalances: stub("wallet") }));
vi.mock("@/app/_components/fullscreen-button", () => ({ FullscreenButton: stub("fullscreen") }));
vi.mock("@/app/_components/account-button", () => ({ AccountButton: stub("accountButton") }));
vi.mock("@/app/_components/achievement-board", () => ({ AchievementBoard: stub("achievements") }));
vi.mock("@/app/_components/challenge-announcer", () => ({
  ChallengeAnnouncer: stub("announcer"),
}));
vi.mock("@/app/_components/account-overview", () => ({ AccountOverview: stub("account") }));
vi.mock("@/app/_components/auth-dialog", () => ({ AuthDialog: stub("auth") }));
vi.mock("@/app/_components/leaderboard", () => ({ Leaderboard: stub("leaderboard") }));
vi.mock("@/app/_components/support", () => ({ SupportPodium: stub("podium") }));
vi.mock("@/app/_components/tournaments", () => ({
  TournamentBanner: stub("tournamentBanner"),
  useTournaments: () => ({ tournaments: [] }),
}));
vi.mock("@/app/_components/home-play", () => ({
  GuestDailyInvite: stub("guestDaily"),
  HomeAccountButton: stub("homeAccount"),
  PlayModeContent: stub("play", (p) => `mode:${String(p.mode)} level:${String(p.startLevel)}`),
}));
vi.mock("@/app/_components/real-friends", () => ({ RealFriends: stub("friends") }));
vi.mock("@/app/_components/invitations", () => ({
  InvitationDialog: stub("invitationDialog"),
  InviteTeaser: stub("inviteTeaser"),
  useInvitations: () => ({}),
}));
vi.mock("@/app/_components/install-guide", () => ({ InstallGuide: stub("installGuide") }));
vi.mock("@/app/_components/pwa-status", () => ({ PwaStatus: stub("pwa") }));
vi.mock("@/app/_components/settings-panel", () => ({ SettingsPanel: stub("settings") }));
vi.mock("@/app/_components/shop", () => ({ Shop: stub("shop") }));

const { HomeApp } = await import("@/app/_components/home-app");

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  state.account = { loading: false, user: null, profile: null, refresh: () => {} };
  state.props = {};
  state.session = null;
  state.install = null;
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  fetchMock = vi.fn(async () =>
    Response.json({ signedIn: false, isAdmin: false, displayName: null }),
  );
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const click = (el: Element | null | undefined) => act(async () => (el as HTMLElement).click());
const navButton = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll("aside nav button")].find((b) => b.textContent === label);
const stubbed = (container: HTMLElement, name: string) =>
  container.querySelector(`[data-stub="${name}"]`);

describe("HomeApp", () => {
  it("shows the play screen with the footer and moves between screens", async () => {
    const view = await mount(<HomeApp locale="fr" />);
    const c = view.container;
    expect(c.querySelector("h1")?.textContent).toBe("Centre de jeu");
    expect(c.querySelector("main")?.getAttribute("lang")).toBe("fr");
    expect(c.querySelector(".site-footer a[hreflang='en']")?.getAttribute("href")).toBe("/en");
    expect(c.textContent).toMatch(/1\s234 en ligne/);
    expect(stubbed(c, "guestDaily")).not.toBeNull();

    for (const [label, name, title] of [
      ["Défis", "achievements", "Défis"],
      ["Classement", "leaderboard", "Classement mondial"],
      ["Amis", "friends", "Amis"],
      ["Compte", "account", "Mon compte"],
      ["Boutique", "shop", "Boutique cosmétique"],
      ["Paramètres", "settings", "Paramètres"],
      ["Jouer", "play", "Centre de jeu"],
    ]) {
      await click(navButton(c, label));
      expect(stubbed(c, name)).not.toBeNull();
      expect(c.querySelector("h1")?.textContent).toBe(title);
    }
    await view.unmount();
  });

  it("switches mode tabs, opens tournaments and the mobile menu", async () => {
    const view = await mount(<HomeApp locale="fr" />);
    const c = view.container;
    const tab = (text: string) =>
      [...c.querySelectorAll(".mode-tabs button")].find((b) => b.textContent?.includes(text));
    await click(tab("Grille du jour"));
    expect(c.textContent).toContain("mode:daily");
    await click(tab("Tournois"));
    expect(c.textContent).toContain("mode:tournaments");
    expect(tab("Duel")?.querySelector("small")?.textContent).toBe("2");
    await click(c.querySelector(".menub"));
    expect(c.querySelector("#main-menu")?.className).toContain("open");
    await click(c.querySelector(".side .close"));
    expect(c.querySelector("#main-menu")?.className).not.toContain("open");
    await view.unmount();
  });

  it("follows a ?jouer= link to a solo level and cleans the address", async () => {
    window.history.replaceState(null, "", "/?jouer=expert");
    const view = await mount(<HomeApp locale="fr" />);
    expect(view.container.textContent).toContain("mode:solo level:Expert");
    expect(location.search).toBe("");
    await act(async () => (state.props.play.onStartLevelUsed as () => void)());
    expect(view.container.textContent).toContain("level:null");
    await view.unmount();
  });

  it("opens the shop on the way back from a payment", async () => {
    window.history.replaceState(null, "", "/?premium_cancelled=1");
    const view = await mount(<HomeApp locale="fr" />);
    expect(stubbed(view.container, "shop")).not.toBeNull();
    await view.unmount();
  });

  it("runs in English under /en and shows the admin link to the owner", async () => {
    fetchMock.mockImplementation(async () =>
      Response.json({ signedIn: true, isAdmin: true, displayName: "Owner" }),
    );
    const view = await mount(<HomeApp locale="en" />);
    const c = view.container;
    expect(c.querySelector("h1")?.textContent).toBe("Game center");
    expect(document.documentElement.lang).toBe("en");
    expect(c.querySelector(".admin-link")?.getAttribute("href")).toBe("/admin");
    expect(c.textContent).toContain("online");
    await view.unmount();
  });

  it("wires the account shortcuts and the sign-in dialog", async () => {
    state.account = {
      loading: false,
      user: { id: "alice" },
      profile: { username: "alice" },
      refresh: () => {},
    };
    const view = await mount(<HomeApp locale="fr" />);
    const c = view.container;
    expect(stubbed(c, "wallet")).not.toBeNull();
    const button = state.props.accountButton as Record<string, () => void>;
    await act(async () => button.onFriends());
    expect(stubbed(c, "friends")).not.toBeNull();
    await act(async () => button.onDuels());
    expect(c.textContent).toContain("mode:duel");
    await act(async () => button.onEditPhoto());
    expect(stubbed(c, "account")).not.toBeNull();
    await act(async () => button.onAccount());
    await act(async () => button.onOpen());
    expect(stubbed(c, "auth")).not.toBeNull();
    await act(async () => (state.props.auth.onAuthenticated as () => void)());
    expect(stubbed(c, "auth")).toBeNull();
    expect(c.querySelector("h1")?.textContent).toBe("Centre de jeu");

    await act(async () => (state.props.wallet.openShop as () => void)());
    expect(stubbed(c, "shop")).not.toBeNull();
    await act(async () => (state.props.inviteTeaser.open as () => void)());
    expect(stubbed(c, "invitationDialog")).not.toBeNull();
    await act(async () => (state.props.invitationDialog.signIn as () => void)());
    expect(stubbed(c, "auth")).not.toBeNull();
    await act(async () => (state.props.auth.onClose as () => void)());
    await act(async () => (state.props.homeAccount.onClick as () => void)());
    expect(stubbed(c, "account")).not.toBeNull();
    await view.unmount();
  });

  it("challenges a friend from the friends list", async () => {
    const view = await mount(<HomeApp locale="fr" />);
    await click(navButton(view.container, "Amis"));
    await act(async () =>
      (state.props.friends.onChallenge as (f: object) => void)({ id: "b", username: "bob" }),
    );
    expect(view.container.textContent).toContain("mode:duel");
    expect(state.props.play.duelTarget).toEqual({ id: "b", username: "bob" });
    await act(async () => (state.props.play.onDuelTargetUsed as () => void)());
    expect(state.props.play.duelTarget).toBeNull();
    await view.unmount();
  });

  it("shows a dismissible notification", async () => {
    const view = await mount(<HomeApp locale="fr" />);
    await act(async () => (state.props.duelInvites.onInvite as (f: string) => void)("bob"));
    expect(view.container.querySelector(".toast")?.textContent).toContain("bob te défie");
    await click(view.container.querySelector(".toast-close"));
    expect(view.container.querySelector(".toast")).toBeNull();
    await view.unmount();
  });

  it("asks a guest from an invitation link to sign up", async () => {
    window.history.replaceState(null, "", "/?invitation=12345678-abcd-4bcd-8bcd-1234567890ab");
    const view = await mount(<HomeApp locale="fr" />);
    expect(state.props.auth?.startSignup).toBe(true);
    expect(location.search).toBe("");
    await act(async () => (state.props.guestDaily.onSignup as () => void)());
    await act(async () => (state.props.guestDaily.onDiscover as () => void)());
    expect(view.container.textContent).toContain("mode:daily");
    await view.unmount();
  });

  it("opens the password reset from a recovery link", async () => {
    state.session = { user: { id: "alice" } };
    window.history.replaceState(null, "", "/?reset=1");
    const view = await mount(<HomeApp locale="fr" />);
    expect(state.props.auth.recovery).toBe(true);
    expect(state.props.auth.recoveryStatus).toBe("ready");
    await act(async () => (state.props.auth.onRecovered as () => void)());
    expect(view.container.querySelector(".toast")?.textContent).toContain("Mot de passe");
    await act(async () => state.authListener?.("PASSWORD_RECOVERY", {}));
    expect(state.props.auth.recovery).toBe(true);
    await view.unmount();
  });

  it("offers to install the app where the browser allows it", async () => {
    state.install = "desktop";
    const view = await mount(<HomeApp locale="fr" />);
    expect(stubbed(view.container, "installGuide")).not.toBeNull();
    await click(view.container.querySelector(".install-cta"));
    await view.unmount();
  });
});
