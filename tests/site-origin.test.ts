import { describe, expect, it } from "vitest";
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
});
