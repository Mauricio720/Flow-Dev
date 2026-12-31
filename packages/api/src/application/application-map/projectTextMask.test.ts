import { describe, expect, it } from "vitest";
import { REMOVED_SECRET } from "./maskRegions";
import { maskProjectAnswer, maskProjectText } from "./projectTextMask";
import { CODE, CONFIG, HIDDEN, KEPT, SECRET } from "./projectTextMaskTestCases";

const LARGE_FILE_BYTES = 128 * 1024;

describe("project text mask", () => {
  it.each(HIDDEN)("hides %s", (_, path, text) => {
    const masked = maskProjectText(text, path);
    expect(masked).not.toMatch(/Zx9|99887766/u);
    expect(masked).toContain(REMOVED_SECRET);
    expect(masked.split("\n")).toHaveLength(text.split("\n").length);
    expect(maskProjectAnswer(masked)).toBe(masked);
  });

  it.each(KEPT)("keeps %s text as it was: %s", (path, text) => {
    expect(maskProjectAnswer(maskProjectText(text, path))).toBe(text);
  });

  it("keeps what surrounds a hidden value", () => {
    expect(maskProjectText(`DATABASE_URL: postgres://app:${SECRET}@db:5432/loja`, CONFIG)).toBe(`DATABASE_URL: postgres://app:${REMOVED_SECRET}@db:5432/loja`);
    expect(maskProjectText(`{ "secretKey": "${SECRET}", "porta": "3000" }`, "app.json")).toBe(`{ "secretKey": ${REMOVED_SECRET}, "porta": "3000" }`);
    expect(maskProjectText(`password: |\n  ${SECRET}\nfila: pedidos`, CONFIG)).toContain("\nfila: pedidos");
  });

  it.each(["token=(", "password: |\n", "a-", "secretKey ", '"password": "x", ', "--token ", "http://a:", "<password>", '"""', "eyJabcdefgh.", "x".repeat(99), " ", "password = `", "tokens:\n  - a\n", "name: password "])("masks a large file of %j without the cost growing by item", (piece) => {
    const text = piece.repeat(Math.ceil(LARGE_FILE_BYTES / piece.length));
    for (const path of [CODE, CONFIG]) {
      const startedAt = performance.now();
      maskProjectAnswer(maskProjectText(text, path));
      expect(performance.now() - startedAt).toBeLessThan(3_000);
    }
  });
});
