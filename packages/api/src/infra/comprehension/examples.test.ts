import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { verifyComposition } from "../../application/comprehension/composition/verifyComposition";
import type { ComprehensionExample } from "../../application/comprehension/examples/exampleTypes";
import { DOCUMENT_PROFILES } from "../../application/comprehension/profiles";
import { verifyReading } from "../../application/comprehension/reading/verifyReading";
import { maskSecrets } from "../../application/comprehension/secretMask";
import { literalPanes } from "../../application/comprehension/composition/literalPanes";
import { SKILL_HUMAN_PROFILES } from "../../application/services/skill-human/skillHumanProfiles";
import { listComprehensionExamples, readComprehensionExample } from "./exampleReader";

const ROOT = fileURLToPath(new URL("../../../resources/comprehension-examples/", import.meta.url));
const PRODUCT = ["instruction-root-agents", "skill-flow-pull-request", "skill-layered-backend", "rule-code-standards", "rule-e2e-testing"];
const DOCUMENTS = ["spec-session-task-selection", "task-token-usage", "review-work-machines", "qa-execution-review"];
const REDACTED = "[segredo removido]";
const examples = new Map<string, ComprehensionExample>();

beforeAll(async () => {
  for (const id of [...PRODUCT, ...DOCUMENTS]) examples.set(id, (await readComprehensionExample(id))!);
});

const modules = (id: string) => examples.get(id)!.content.sections.flatMap((section) => section.modules);
const leadType = (id: string) => modules(id).find((module) => module.emphasis === "lead")?.type;

function texts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return value && typeof value === "object" ? Object.values(value).flatMap(texts) : [];
}

function expectAcceptedAgain(id: string) {
  const { content, report, files, unread, roles, profile } = examples.get(id)!;
  const reportsState = [...DOCUMENT_PROFILES, ...SKILL_HUMAN_PROFILES].find((item) => item.id === profile)!.reportsState;
  const reading = verifyReading({ units: content.units, files, unread, roles: roles.map((role) => role.id), reportsState });
  expect(reading).toMatchObject({ kind: "accepted", units: content.units, report: { discardedUnits: 0 } });
  const composition = verifyComposition({ output: { plan: content.plan, sections: content.sections }, units: content.units, report: { ...report, discardedModules: [] }, files });
  expect(composition).toMatchObject({ kind: "accepted", content: { plan: content.plan, sections: content.sections }, report: { discardedModules: [] } });
}

describe("exemplos versionados", () => {
  it.each(PRODUCT)("MC V-10g %s passa de novo pelas conferências, sem severidade nem situação", (id) => {
    expectAcceptedAgain(id);
    expect(examples.get(id)!.content.units.filter((unit) => unit.severity !== null || unit.state !== null)).toEqual([]);
  });

  it.each(DOCUMENTS)("MC V-10h %s passa de novo pelas conferências", (id) => expectAcceptedAgain(id));

  it("MC V-03i marks the cited rule panels illustrative and faithful panels literal", () => {
    const rule = examples.get("rule-code-standards")!;
    const e2e = examples.get("rule-e2e-testing")!;
    const rulePanes = literalPanes(rule.content, rule.files);
    expect(rulePanes).not.toContain("m-file:1");
    expect(rulePanes).not.toContain("m-magic:0");
    expect(rulePanes).not.toContain("m-magic:1");
    expect(rulePanes).toContain("m-blank:0");
    expect(literalPanes(e2e.content, e2e.files)).toContain("m5:0");
  });

  it("MC V-10h identifica os nove documentos, com no máximo três com imagem e sem segredos", async () => {
    const summaries = await listComprehensionExamples();
    expect(summaries.map((summary) => [summary.id, summary.hasProductEntry])).toEqual([...PRODUCT.map((id) => [id, true]), ...DOCUMENTS.map((id) => [id, false])]);
    for (const summary of summaries) {
      expect(summary.commit).toMatch(/^[0-9a-f]{40}$/u);
      expect([summary.document, summary.agent, summary.model, summary.effort].filter((value) => !value)).toEqual([]);
      expect(Number.isNaN(Date.parse(summary.generatedAt))).toBe(false);
    }
    expect([...examples.values()].filter((example) => Object.keys(example.images).length > 0).length).toBeLessThanOrEqual(3);
    for (const id of examples.keys()) {
      for (const name of (await readdir(`${ROOT}${id}`)).filter((file) => file.endsWith(".json"))) {
        const values = texts(JSON.parse(await readFile(`${ROOT}${id}/${name}`, "utf8")));
        expect(values.map((value) => value.replaceAll(REDACTED, "")).filter((value) => maskSecrets(value) !== value), `${id}/${name}`).toEqual([]);
      }
    }
  });

  it("MC V-11a compõe as duas skills com sequências de módulos diferentes", () => {
    const sequence = (id: string) => modules(id).map((module) => module.type);
    expect(sequence("skill-flow-pull-request")).not.toEqual(sequence("skill-layered-backend"));
  });

  it("MC V-11b destaca representações distintas em instrução, rule, spec e revisão", () => {
    const leads = ["instruction-root-agents", "rule-code-standards", "spec-session-task-selection", "review-work-machines"].map(leadType);
    expect(leads).not.toContain(undefined);
    expect(new Set(leads).size).toBe(4);
  });
});
