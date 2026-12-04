import { describe, expect, it } from "vitest";
import { playTarget } from "@/app/lib/deep-link";

describe("playTarget", () => {
  it("opens a solo level or variant", () => {
    expect(playTarget("easy")).toEqual({ mode: "solo", level: "Facile" });
    expect(playTarget("master")).toEqual({ mode: "solo", level: "Maître" });
    expect(playTarget("killer")).toEqual({ mode: "solo", level: "Killer" });
  });
  it("opens a mode", () => {
    expect(playTarget("daily")).toEqual({ mode: "daily" });
    expect(playTarget("weekly")).toEqual({ mode: "hebdo" });
  });
  it("ignores unknown values", () => {
    expect(playTarget(null)).toBeNull();
    expect(playTarget("toString")).toBeNull();
    expect(playTarget("nope")).toBeNull();
  });
});
