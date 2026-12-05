import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "./support/workers";
import { installTestDatabase } from "./support/d1";
const mocks = vi.hoisted(() => ({ verify: vi.fn(), remove: vi.fn() }));
vi.mock("@/lib/supabase-config", () => ({
  bearerToken: () => "token",
  supabaseUrl: "https://test.supabase.co",
  verifySupabaseToken: mocks.verify,
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { admin: { deleteUser: mocks.remove } } }),
}));
import { GET, DELETE } from "@/app/api/account/privacy/route";
let db: ReturnType<typeof installTestDatabase>;
beforeEach(() => {
  db = installTestDatabase();
  mocks.verify.mockResolvedValue({
    id: "alice",
    email: "alice@test",
    created_at: "2026-01-01",
    identities: [{ provider: "email" }],
  });
  mocks.remove.mockReset();
  mocks.remove.mockResolvedValue({ error: null });
  delete (env as unknown as Record<string, unknown>).SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  for (const id of ["alice", "bob"])
    db.prepare(
      "INSERT INTO player_profiles(user_id,username,username_key,created_at) VALUES (?,?,?,1)",
    ).run(id, id, id);
});
const request = (confirmation = "SUPPRIMER") =>
  new Request("http://test/privacy", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmation }),
  });
describe("account privacy", () => {
  it("requires the account identity and does not expose credentials", async () => {
    const response = await GET(new Request("http://test/privacy"));
    expect(await response.json()).toMatchObject({
      email: "alice@test",
      providers: ["email"],
      deletionAvailable: false,
    });
    mocks.verify.mockResolvedValue(null);
    expect((await GET(new Request("http://test/privacy"))).status).toBe(401);
  });
  it("leaves records untouched without confirmation or administrator access", async () => {
    expect((await DELETE(request("wrong"))).status).toBe(400);
    expect((await DELETE(request())).status).toBe(503);
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(db.prepare("SELECT COUNT(*) AS n FROM player_profiles").get()).toEqual({ n: 2 });
  });
  it("deletes only the verified account and keeps another player's profile", async () => {
    (env as unknown as Record<string, unknown>).SUPABASE_SERVICE_ROLE_KEY = "test-secret";
    expect((await DELETE(request())).status).toBe(200);
    expect(mocks.remove).toHaveBeenCalledWith("alice");
    expect(db.prepare("SELECT user_id FROM player_profiles").all()).toEqual([{ user_id: "bob" }]);
  });
  it("removes game data before the identity, so a refused deletion can be retried", async () => {
    (env as unknown as Record<string, unknown>).SUPABASE_SERVICE_ROLE_KEY = "test-secret";
    mocks.remove.mockResolvedValue({ error: { message: "failed" } });
    expect((await DELETE(request())).status).toBe(502);
    expect(db.prepare("SELECT user_id FROM player_profiles").all()).toEqual([{ user_id: "bob" }]);
    mocks.remove.mockResolvedValue({ error: null });
    expect((await DELETE(request())).status).toBe(200);
  });
  it("keeps the identity when the game data cannot be removed", async () => {
    (env as unknown as Record<string, unknown>).SUPABASE_SERVICE_ROLE_KEY = "test-secret";
    db.exec("DROP TABLE player_profiles");
    expect((await DELETE(request())).status).toBe(503);
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("forgets the player in error reports and rate limits", async () => {
    (env as unknown as Record<string, unknown>).SUPABASE_SERVICE_ROLE_KEY = "test-secret";
    db.prepare(
      "INSERT INTO error_reports(fingerprint,source,message,user_id,count,first_seen,last_seen) VALUES ('f','server','m','alice',1,1,1)",
    ).run();
    db.prepare("INSERT INTO rate_limits(key,count,reset_at) VALUES ('checkout:u:alice',1,1)").run();
    db.prepare("INSERT INTO rate_limits(key,count,reset_at) VALUES ('checkout:u:bob',1,1)").run();
    expect((await DELETE(request())).status).toBe(200);
    expect(db.prepare("SELECT user_id FROM error_reports").get()).toEqual({ user_id: null });
    expect(db.prepare("SELECT key FROM rate_limits WHERE key LIKE 'checkout:%'").all()).toEqual([
      { key: "checkout:u:bob" },
    ]);
  });
});
