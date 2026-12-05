import { afterEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:workers";
import { clientIp } from "@/lib/client-ip";

const request = (headers: Record<string, string>) => new Request("https://x/", { headers });
const selfHosted = env as { PLATFORM_AUTH_HEADERS?: string };

afterEach(() => {
  delete selfHosted.PLATFORM_AUTH_HEADERS;
  vi.unstubAllEnvs();
});

describe("clientIp", () => {
  it("trusts CF-Connecting-IP on the hosting platform", () => {
    expect(clientIp(request({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" }))).toBe(
      "1.1.1.1",
    );
  });

  it("ignores CF-Connecting-IP self-hosted, where a visitor could send it", () => {
    selfHosted.PLATFORM_AUTH_HEADERS = "untrusted";
    expect(clientIp(request({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" }))).toBe(
      "2.2.2.2",
    );
  });

  it("takes the entry the proxy appended, not the one the visitor forged", () => {
    selfHosted.PLATFORM_AUTH_HEADERS = "untrusted";
    const forged = request({ "x-forwarded-for": "6.6.6.6, 3.3.3.3" });
    expect(clientIp(forged)).toBe("3.3.3.3");
    vi.stubEnv("TRUSTED_PROXY_COUNT", "2");
    expect(clientIp(request({ "x-forwarded-for": "6.6.6.6, 3.3.3.3, 10.0.0.2" }))).toBe("3.3.3.3");
  });

  it("falls back to X-Real-IP, then to a shared bucket", () => {
    expect(clientIp(request({ "x-real-ip": "4.4.4.4" }))).toBe("4.4.4.4");
    expect(clientIp(request({}))).toBe("unknown");
  });
});
