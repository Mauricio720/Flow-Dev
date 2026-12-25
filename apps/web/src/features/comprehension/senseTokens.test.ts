import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
const FEATURE = join(process.cwd(), "src/features/comprehension");
const SENSES = ["structure", "decision", "behavior", "attention", "constraint"];
const [LIGHT_CSS = "", DARK_CSS = ""] = CSS.split("@media (prefers-color-scheme: dark) {\n  :root");
const THEMES = [["claro", LIGHT_CSS], ["escuro", DARK_CSS.split("@theme")[0] ?? ""]] as const;
const RESERVED = /(?:bg|text|border|ring|fill|stroke|outline|decoration|from|to|shadow)-(?:merge|project|github|clarify|label-|on-merge)|--(?:lane|label)-|variant="(?:publish|suggestion)"/;

function token(block: string, name: string) {
  const value = new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`).exec(block)?.[1];
  if (!value) throw new Error(`Token ausente: ${name}`);
  return value;
}

function luminance(hex: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string) {
  const [high = 0, low = 0] = [luminance(first), luminance(second)].sort((left, right) => right - left);
  return (high + 0.05) / (low + 0.05);
}

function sourceFiles(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !name.includes(".test.") ? [path] : [];
  });
}

describe("cores de significado", () => {
  const pairs = THEMES.flatMap(([theme, block]) => SENSES.map((sense) => ({ theme, block, sense })));

  it.each(pairs)("MC V-15a $sense no tema $theme tem contraste de texto e de traço", ({ block, sense }) => {
    const grounds = ["raised", "surface", "ground", `sense-${sense}-wash`].map((name) => token(block, name));
    for (const ground of grounds) {
      expect(contrast(token(block, `sense-${sense}-ink`), ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token(block, `sense-${sense}`), ground)).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(THEMES)("MC V-15a texto e traços esmaecidos mantêm contraste no tema %s", (_theme, block) => {
    const ground = token(block, "ground");
    expect(contrast(token(block, "ink-2"), ground)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(block, "ink-3"), ground)).toBeGreaterThanOrEqual(3);
  });

  it("MC V-15a traços esmaecidos usam o token de borda ink-3", () => {
    const faded = ["components/modules/MapNode.tsx", "components/modules/JourneyStep.tsx"];
    for (const path of faded) {
      const source = readFileSync(join(FEATURE, path), "utf8");
      expect(source).toContain("border-dashed border-ink-3");
      expect(source).not.toContain("border-dashed border-line");
    }
  });

  it("MC V-15b a feature não usa o verde de publicação, as lanes nem as cores de label", () => {
    const offenders = sourceFiles(FEATURE).filter((path) => RESERVED.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });
});
