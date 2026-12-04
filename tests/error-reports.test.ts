import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as report } from "@/app/api/errors/route";
import { DELETE as clearRoute, GET as listRoute } from "@/app/api/admin/errors/route";
import { cleanPath, listErrors, recordError, RETENTION_MS } from "@/lib/error-reports";
import { installTestDatabase } from "./support/d1";

vi.mock("@/app/admin/auth", () => ({
  getAdminUser: async (request: Request) =>
    request.headers.get("authorization") === "admin" ? { displayName: "Admin" } : null,
}));

beforeEach(() => {
  installTestDatabase();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const post = (body: unknown, ip = "1.1.1.1") =>
  report(
    new Request("http://test/api/errors", {
      method: "POST",
      headers: { "cf-connecting-ip": ip, "user-agent": "Test" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("recordError", () => {
  it("groups the same error and counts it", async () => {
    const stack = "Error: boom 12\n    at f (a.js:1:2)\n    at g (b.js:3:4)";
    await recordError({ source: "server", message: "boom 12", stack });
    await recordError({ source: "server", message: "boom 34", stack: stack.replace("1:2", "9:9") });
    await recordError({ source: "client", message: "other" });
    const errors = await listErrors();
    expect(errors).toHaveLength(2);
    expect(errors.find((e) => e.source === "server")?.count).toBe(2);
  });

  it("drops the query string, which may hold tokens", () => {
    expect(cleanPath("/?premium_session=cs_live_secret#x")).toBe("/");
    expect(cleanPath("/en/faq?a=1")).toBe("/en/faq");
  });

  it("hides errors older than the retention period", async () => {
    await recordError({ source: "client", message: "old" }, Date.now() - RETENTION_MS - 1000);
    expect(await listErrors()).toEqual([]);
  });
});

describe("/api/errors", () => {
  it("stores a browser error without its query string", async () => {
    expect((await post({ message: "TypeError: x", path: "/?reset=1&token=abc" })).status).toBe(204);
    const [error] = await listErrors();
    expect(error).toMatchObject({ source: "client", path: "/", userAgent: "Test" });
  });

  it("ignores invalid reports and limits each address", async () => {
    expect((await post("not json")).status).toBe(204);
    expect((await post({ nothing: true })).status).toBe(204);
    expect((await post("x".repeat(9000))).status).toBe(204);
    expect(await listErrors()).toEqual([]);
    for (let i = 0; i < 20; i++) await post({ message: `e${i}` }, "9.9.9.9");
    expect((await post({ message: "one more" }, "9.9.9.9")).status).toBe(429);
  });
});

describe("/api/admin/errors", () => {
  it("is hidden from non-admins and lets the admin clear errors", async () => {
    await recordError({ source: "client", message: "boom" });
    expect((await listRoute(new Request("http://test/api/admin/errors"))).status).toBe(404);
    const admin = { headers: { authorization: "admin" } };
    const list = await listRoute(new Request("http://test/api/admin/errors", admin));
    const { errors } = (await list.json()) as { errors: { fingerprint: string }[] };
    expect(errors).toHaveLength(1);
    const url = `http://test/api/admin/errors?fingerprint=${errors[0].fingerprint}`;
    expect((await clearRoute(new Request(url, { method: "DELETE", ...admin }))).status).toBe(200);
    expect(await listErrors()).toEqual([]);
  });
});
