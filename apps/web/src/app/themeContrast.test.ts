import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const DARK_MEDIA = "@media (prefers-color-scheme: dark) {\n  :root";
const TEXT_CONTRAST = 4.5;
const GRAPHIC_CONTRAST = 3;
const BASE_GROUNDS = ["ground", "surface", "raised"];
const FAMILIES = ["stage-planning", "stage-spec", "stage-tasks", "stage-review", "stage-qa", "stage-manual-test", "stage-regression", "state-ok", "state-attention", "state-error"];
const LIMIT_FILLS = ["limit-normal", "limit-attention", "limit-critical"];
const PROVIDER_WASHES = ["provider-claude-wash", "provider-codex-wash"];
const PROVIDER_CARD_INKS = ["ink", "ink-2", "ink-3", "state-attention-ink", "state-error-ink"];

function rootTokens(from: number) {
  const start = CSS.indexOf(":root {", from);
  const block = CSS.slice(start, CSS.indexOf("}", start));
  return new Map([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));
}

function colorOf(tokens: Map<string, string>, name: string): string {
  const value = tokens.get(name) ?? "";
  const alias = /^var\(--([\w-]+)\)$/.exec(value)?.[1];
  return alias ? colorOf(tokens, alias) : value;
}

function luminance(hex: string) {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [red, green, blue] = channels.map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(left: string, right: string) {
  const [light, dark] = [luminance(left), luminance(right)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

const THEMES = [
  { theme: "claro", tokens: rootTokens(0) },
  { theme: "escuro", tokens: rootTokens(CSS.indexOf(DARK_MEDIA)) },
];

describe.each(THEMES)("cores novas no tema $theme", ({ tokens }) => {
  it.each(FAMILIES)("%s tem texto legível nos fundos em que aparece", (family) => {
    const ink = colorOf(tokens, `${family}-ink`);
    for (const ground of [...BASE_GROUNDS, `${family}-wash`]) expect(contrast(ink, colorOf(tokens, ground)), `${family}-ink sobre ${ground}`).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it.each(PROVIDER_WASHES)("%s mantém legível o texto do cartão de limites", (wash) => {
    for (const ink of PROVIDER_CARD_INKS) expect(contrast(colorOf(tokens, ink), colorOf(tokens, wash)), `${ink} sobre ${wash}`).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it.each(LIMIT_FILLS)("%s se distingue do trilho da barra", (fill) => {
    expect(contrast(colorOf(tokens, fill), colorOf(tokens, "limit-track"))).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
  });
});
