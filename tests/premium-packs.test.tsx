// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PremiumPacks } from "@/app/_components/premium-packs";
import type { Cosmetics } from "@/hooks/use-cosmetics";

vi.mock("@/app/lib/auth-headers", () => ({ authHeaders: async () => ({ Authorization: "x" }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement, root: Root;
beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it("asks the buyer to waive the right of withdrawal before opening the payment", async () => {
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
    init?.method === "POST"
      ? Response.json({ url: "https://checkout.stripe.com/c/pay/cs_test_1" })
      : Response.json({ available: true }),
  );
  vi.stubGlobal("fetch", fetchMock);
  const cosmetics = { refresh: vi.fn() } as unknown as Cosmetics;
  await act(async () =>
    root.render(<PremiumPacks signedIn openAuth={vi.fn()} cosmetics={cosmetics} />),
  );
  const buy = container.querySelector<HTMLButtonElement>(".premium-packs .primary")!;
  expect(buy.disabled).toBe(true);
  const waiver = container.querySelector<HTMLInputElement>(".purchase-waiver input")!;
  expect(container.querySelector(".purchase-waiver a")?.getAttribute("href")).toBe("/cgv");
  await act(async () => waiver.click());
  expect(buy.disabled).toBe(false);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  await act(async () => buy.click());
  errors.mockRestore();
  const body = JSON.parse(String(fetchMock.mock.calls.at(-1)![1]!.body)) as {
    waiveWithdrawal: boolean;
  };
  expect(body.waiveWithdrawal).toBe(true);
});
