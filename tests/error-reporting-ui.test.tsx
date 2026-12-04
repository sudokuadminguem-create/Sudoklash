// @vitest-environment jsdom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, settle } from "./support/render";

vi.mock("@/app/lib/auth-headers", () => ({ authHeaders: async () => ({ Authorization: "x" }) }));
const pathname = vi.hoisted(() => ({ value: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

type Sent = { message: string; stack?: string; path: string };
let sent: Sent[];
let beacon: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  vi.resetModules();
  sent = [];
  beacon = vi.fn((_url: string, blob: Blob) => {
    void blob.text().then((text) => sent.push(JSON.parse(text) as Sent));
    return true;
  });
  Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
  pathname.value = "/";
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)));

describe("reportError", () => {
  it("sends the error with the path, once per message, at most five per page", async () => {
    const { reportError } = await import("@/app/lib/report-error");
    reportError(new Error("boom"), { digest: "abc" });
    reportError(new Error("boom"), { digest: "abc" });
    for (let i = 0; i < 10; i++) reportError(`other ${i}`);
    await flush();
    expect(beacon).toHaveBeenCalledTimes(5);
    expect(sent[0]).toMatchObject({ message: "boom (digest abc)", path: "/" });
  });

  it("ignores noise from extensions, cross-origin scripts and the network", async () => {
    const { reportError } = await import("@/app/lib/report-error");
    reportError("Script error.");
    reportError(new Error("ResizeObserver loop limit exceeded"));
    reportError(new TypeError("Failed to fetch"));
    expect(beacon).not.toHaveBeenCalled();
  });

  it("falls back to fetch when the beacon is refused", async () => {
    beacon.mockReturnValue(false);
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const { reportError } = await import("@/app/lib/report-error");
    reportError(new Error("lost"));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/errors",
      expect.objectContaining({ method: "POST", keepalive: true }),
    );
  });
});

describe("ErrorReporter", () => {
  it("reports uncaught errors and rejections from this site only", async () => {
    const { ErrorReporter } = await import("@/app/_components/error-reporter");
    const view = await mount(<ErrorReporter />);
    window.dispatchEvent(
      new ErrorEvent("error", {
        error: new Error("own"),
        filename: `${location.origin}/app.js`,
      }),
    );
    window.dispatchEvent(
      new ErrorEvent("error", { error: new Error("extension"), filename: "https://cdn.x/a.js" }),
    );
    const rejection = new Event("unhandledrejection") as PromiseRejectionEvent;
    Object.defineProperty(rejection, "reason", { value: new Error("rejected") });
    window.dispatchEvent(rejection);
    await flush();
    expect(sent.map((s) => s.message)).toEqual(["own", "rejected"]);
    await view.unmount();
  });
});

describe("error pages", () => {
  it("shows a 404 in the language of the address", async () => {
    const { default: NotFound } = await import("@/app/not-found");
    pathname.value = "/en/nope";
    const view = await mount(<NotFound />);
    expect(view.container.querySelector("h1")?.textContent).toBe("Page not found");
    expect(view.container.querySelector("main")?.getAttribute("lang")).toBe("en");
    expect(view.container.querySelector("a")?.getAttribute("href")).toBe("/en");
    await view.unmount();
  });

  it("reports a page error and offers to try again", async () => {
    const { default: ErrorPage } = await import("@/app/error");
    const reset = vi.fn();
    const error = Object.assign(new Error("render failed"), { digest: "d1" });
    const view = await mount(<ErrorPage error={error} reset={reset} />);
    expect(view.container.querySelector("h1")?.textContent).toBe("Une erreur est survenue");
    await act(async () => view.container.querySelector<HTMLButtonElement>("button")!.click());
    expect(reset).toHaveBeenCalledOnce();
    await flush();
    expect(sent[0].message).toBe("render failed (digest d1)");
    await view.unmount();
  });

  it("has a last-resort screen when the whole layout fails", async () => {
    const { default: GlobalError } = await import("@/app/global-error");
    const reset = vi.fn();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const view = await mount(<GlobalError error={new Error("layout")} reset={reset} />);
    errors.mockRestore();
    expect(document.body.textContent).toContain("Something went wrong");
    await act(async () => document.querySelector<HTMLButtonElement>("button")!.click());
    expect(reset).toHaveBeenCalledOnce();
    await view.unmount();
  });
});

describe("LanguageHint", () => {
  const language = (value: string) =>
    Object.defineProperty(navigator, "language", { value, configurable: true });
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("offers English to an English browser on the French home page", async () => {
    language("en-US");
    const { LanguageHint } = await import("@/app/_components/language-hint");
    const view = await mount(<LanguageHint />);
    const link = view.container.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("/en");
    link.addEventListener("click", (e) => e.preventDefault());
    await act(async () => link.click());
    expect(window.localStorage.getItem("sudoklash:locale")).toBe("en");
    await view.unmount();
  });

  it("can be dismissed for good", async () => {
    language("en-GB");
    const { LanguageHint } = await import("@/app/_components/language-hint");
    const view = await mount(<LanguageHint />);
    await act(async () => view.container.querySelector<HTMLButtonElement>("button")!.click());
    expect(view.container.innerHTML).toBe("");
    await view.unmount();
    const again = await mount(<LanguageHint />);
    expect(again.container.innerHTML).toBe("");
    await again.unmount();
  });

  it("stays hidden for a French browser or once a language is chosen", async () => {
    const { LanguageHint } = await import("@/app/_components/language-hint");
    language("fr-FR");
    const french = await mount(<LanguageHint />);
    expect(french.container.innerHTML).toBe("");
    await french.unmount();
    language("en-US");
    window.localStorage.setItem("sudoklash:locale", "fr");
    const chosen = await mount(<LanguageHint />);
    await settle();
    expect(chosen.container.innerHTML).toBe("");
    await chosen.unmount();
  });
});

describe("ErrorLog (admin)", () => {
  const stored = {
    fingerprint: "a".repeat(32),
    source: "server",
    message: "GET boom",
    stack: "Error: boom\n at x",
    path: "/api/x",
    userAgent: "UA",
    userId: "alice",
    count: 3,
    firstSeen: Date.UTC(2026, 11, 1),
    lastSeen: Date.UTC(2026, 11, 4),
  };

  it("lists the errors and clears one once fixed, or all of them", async () => {
    let errors = [stored, { ...stored, fingerprint: "b".repeat(32), source: "client" }];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        const fp = new URL(url, "http://x").searchParams.get("fingerprint");
        errors = fp ? errors.filter((e) => e.fingerprint !== fp) : [];
        return Response.json({ ok: true });
      }
      return Response.json({ errors });
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { default: ErrorLog } = await import("@/app/admin/error-log");
    const view = await mount(<ErrorLog />);
    const items = () => view.container.querySelectorAll(".admin-error");
    expect(items()).toHaveLength(2);
    expect(items()[0].textContent).toContain("Serveur");
    expect(items()[0].textContent).toContain("×3");
    expect(items()[0].textContent).toContain("alice");
    await act(async () => items()[0].querySelector<HTMLButtonElement>("button")!.click());
    await settle();
    expect(items()).toHaveLength(1);
    const clearAll = [...view.container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Tout effacer"),
    )!;
    await act(async () => clearAll.click());
    await settle();
    expect(view.container.textContent).toContain("Aucune erreur enregistrée.");
    await view.unmount();
  });

  it("says when the errors cannot be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    const { default: ErrorLog } = await import("@/app/admin/error-log");
    const view = await mount(<ErrorLog />);
    expect(view.container.textContent).toContain("Impossible de charger les erreurs.");
    await view.unmount();
  });
});
