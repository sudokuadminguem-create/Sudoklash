import { beforeEach, describe, expect, it } from "vitest";
import { hit, rateLimit } from "@/lib/rate-limit";
import { installTestDatabase } from "./support/d1";

beforeEach(() => {
  installTestDatabase();
});

describe("hit", () => {
  it("allows up to the limit, then refuses until the window ends", async () => {
    const limit = { max: 3, windowMs: 60_000 };
    const now = 1_000_000;
    for (let i = 0; i < 3; i++) expect((await hit("k", limit, now + i)).ok).toBe(true);
    const refused = await hit("k", limit, now + 10);
    expect(refused).toEqual({ ok: false, retryAfter: 60 });
    expect((await hit("other", limit, now + 10)).ok).toBe(true);
    expect((await hit("k", limit, now + 60_000)).ok).toBe(true);
  });
});

describe("rateLimit", () => {
  const request = (ip: string) =>
    new Request("http://test/api", { method: "POST", headers: { "cf-connecting-ip": ip } });

  it("keys on the address for guests and answers 429 with Retry-After", async () => {
    for (let i = 0; i < 10; i++) expect(await rateLimit(request("1.2.3.4"), "checkout")).toBeNull();
    const response = await rateLimit(request("1.2.3.4"), "checkout");
    expect(response?.status).toBe(429);
    expect(Number(response?.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await rateLimit(request("5.6.7.8"), "checkout")).toBeNull();
  });

  it("keys on the account when signed in, whatever the address", async () => {
    for (let i = 0; i < 10; i++)
      expect(await rateLimit(request(`10.0.0.${i}`), "checkout", "alice")).toBeNull();
    expect((await rateLimit(request("10.0.0.99"), "checkout", "alice"))?.status).toBe(429);
    expect(await rateLimit(request("10.0.0.99"), "checkout", "bob")).toBeNull();
  });

  it("never stores the raw address", async () => {
    const db = installTestDatabase();
    await rateLimit(request("203.0.113.7"), "checkout");
    const keys = db.prepare("SELECT key FROM rate_limits").all() as { key: string }[];
    expect(keys).toHaveLength(1);
    expect(keys[0].key).not.toContain("203.0.113.7");
  });
});
