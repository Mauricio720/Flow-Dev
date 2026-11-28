import { describe, expect, it } from "vitest";
import { parseCriteriaBlock } from "./criteriaBlock";

const fence = (body: string) => `\`\`\`flow-dev-criterios\n${body}\n\`\`\``;
const VALID_PATH = "docs/specs/login-sem-senha/criterios.md";

describe("criteria block", () => {
  it("V-01a accepts a single block at the end with a valid path", () => {
    expect(parseCriteriaBlock(`Gravei os critérios.\n\n${fence(`arquivo: ${VALID_PATH}`)}`).block).toEqual({ valid: true, path: VALID_PATH });
  });

  it("V-01b returns no proposal without the fence and a malformed one with a broken body", () => {
    expect(parseCriteriaBlock("Implementei a mudança.")).toEqual({ text: "Implementei a mudança.", block: null });
    expect(parseCriteriaBlock(fence(`caminho: ${VALID_PATH}`)).block).toEqual({ valid: false });
    expect(parseCriteriaBlock(fence(`arquivo:${VALID_PATH}`)).block).toEqual({ valid: false });
    expect(parseCriteriaBlock(fence(`arquivo: ${VALID_PATH}\nresumo: extra`)).block).toEqual({ valid: false });
  });

  it.each(["/docs/specs/login/criterios.md", "docs/specs/../criterios.md", "docs/specs/login/../../etc/criterios.md", "src/specs/login/criterios.md", "docs/specs/login/sub/criterios.md", "docs/specs/login/outro.md"])("V-01c rejects %s", (path) => {
    expect(parseCriteriaBlock(fence(`arquivo: ${path}`)).block).toEqual({ valid: false });
  });

  it("V-01d marks two criteria blocks as malformed and removes both", () => {
    const parsed = parseCriteriaBlock(`Texto\n${fence(`arquivo: ${VALID_PATH}`)}\n${fence("arquivo: docs/specs/outra/criterios.md")}`);
    expect(parsed).toEqual({ text: "Texto", block: { valid: false } });
  });

  it("V-01e keeps the text before the block without the block", () => {
    expect(parseCriteriaBlock(`Gravei em ${VALID_PATH}.\n\n${fence(`arquivo: ${VALID_PATH}`)}\n`).text).toBe(`Gravei em ${VALID_PATH}.`);
  });

  it.each([["a", true], ["a".repeat(60), true], ["login-2", true], ["", false], ["a".repeat(61), false], ["Login", false], ["login_sem", false]] as const)("V-01f folder segment %s → %s", (segment, valid) => {
    const block = parseCriteriaBlock(fence(`arquivo: docs/specs/${segment}/criterios.md`)).block;
    expect(block?.valid).toBe(valid);
  });
});
