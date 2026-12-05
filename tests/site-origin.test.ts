import { afterEach, describe, expect, it, vi } from "vitest";
import { requestOrigin, siteOrigin } from "@/lib/site-origin";

const h = (values: Record<string, string>) => new Headers(values);

describe("siteOrigin", () => {
  it("uses the Host header and forces https on a public domain", () => {
    expect(siteOrigin(h({ host: "sudoklash.fr" }))).toBe("https://sudoklash.fr");
  });
  it("prefers the host forwarded by a reverse proxy", () => {
    expect(siteOrigin(h({ host: "app:3000", "x-forwarded-host": "www.sudoklash.fr, proxy" }))).toBe(
      "https://www.sudoklash.fr",
    );
  });
  it("keeps http on a local address unless the proxy says https", () => {
    expect(siteOrigin(h({ host: "localhost:5173" }))).toBe("http://localhost:5173");
    expect(siteOrigin(h({ host: "127.0.0.1:3000", "x-forwarded-proto": "https" }))).toBe(
      "https://127.0.0.1:3000",
    );
  });
  it("refuses a malformed host", () => {
    expect(siteOrigin(h({ host: "evil.com/path@x" }))).toBe("http://localhost");
  });
  it("falls back to the request URL", () => {
    expect(requestOrigin(new Request("https://exemple.org/api/x"))).toBe("https://exemple.org");
  });
  describe("with SITE_URL", () => {
    afterEach(() => vi.unstubAllEnvs());
    it("ignores the headers a visitor could forge", () => {
      vi.stubEnv("SITE_URL", "https://www.sudoklash.fr/some/path");
      expect(siteOrigin(h({ host: "evil.example", "x-forwarded-host": "evil.example" }))).toBe(
        "https://www.sudoklash.fr",
      );
    });
    it("falls back to the headers when SITE_URL is not a web address", () => {
      vi.stubEnv("SITE_URL", "javascript:alert(1)");
      expect(siteOrigin(h({ host: "sudoklash.fr" }))).toBe("https://sudoklash.fr");
    });
  });
});
