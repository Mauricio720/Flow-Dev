import { describe, expect, it } from "vitest";
import { illustrationIdentity } from "./illustrationIdentity";

describe("illustration identity", () => {
  it("MC V-04c is stable for equal input and changes when any input changes", () => {
    const input = { sourceHash: "source", purpose: "Explain", scene: "A scene", generator: "codex-image" };
    expect(illustrationIdentity(input)).toBe(illustrationIdentity(input));
    for (const key of Object.keys(input) as (keyof typeof input)[]) expect(illustrationIdentity({ ...input, [key]: `${input[key]}-new` })).not.toBe(illustrationIdentity(input));
  });
});
