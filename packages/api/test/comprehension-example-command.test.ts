import { afterEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { exampleWorld, put, readExample, runExample, scenario, sourceText } from "./comprehension-example-support";

const worlds: Awaited<ReturnType<typeof exampleWorld>>[] = [];
afterEach(async () => { await Promise.all(worlds.splice(0).map((world) => world.close())); });

describe("comprehension example command", () => {
  it("MC V-10c writes source, content, report, and run identity metadata", async () => {
    const world = await exampleWorld(); worlds.push(world);
    const result = await runExample(world, ["--id", "rule-code-standards"]);
    expect(result.status).toBe(0);
    const meta = await readExample(world.folder, "rule-code-standards", "meta.json");
    expect(meta).toMatchObject({ id: "rule-code-standards", document: ".agents/rules/code-standards.md", agent: "claude", model: "sonnet", effort: "low", hasProductEntry: true, attempts: 1, modulesByType: { text: 1 } });
    expect(await readExample(world.folder, "rule-code-standards", "source.json")).toMatchObject({ files: [{ path: "code-standards.md" }] });
    expect((await readFile(join(world.folder, "packages/api/resources/comprehension-examples/rule-code-standards/content.json"), "utf8"))).toContain("Execute os testes.");
    expect((await readFile(join(world.folder, "packages/api/resources/comprehension-examples/rule-code-standards/report.json"), "utf8"))).toContain("discardedModules");
    expect((await readFile(join(world.folder, "packages/api/resources/comprehension-examples/rule-code-standards/source.json"), "utf8"))).not.toContain("ghp_12345678901234567890");
  });

  it("MC V-10c accepts provider, model, and effort and records the selected choice", async () => {
    const world = await exampleWorld(); worlds.push(world);
    const result = await runExample(world, ["--id", "rule-code-standards", "--provider", "claude", "--model", "opus", "--effort", "high"]);
    expect(result.status, result.stderr).toBe(0);
    expect(await readExample(world.folder, "rule-code-standards", "meta.json")).toMatchObject({ agent: "claude", model: "opus", effort: "high" });
  });

  it("MC V-10c rejects an unsupported provider model before invoking the fake CLI", async () => {
    const world = await exampleWorld(); worlds.push(world);
    const result = await runExample(world, ["--id", "rule-code-standards", "--provider", "codex", "--model", "unknown", "--effort", "low"]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("Combinação inválida");
    expect(await readFile(join(world.home, "claude-record.json"), "utf8").catch(() => "")).toBe("");
    expect(await readFile(join(world.home, "codex-record.json"), "utf8").catch(() => "")).toBe("");
  });

  it("MC V-10d leaves an existing example intact when composition fails", async () => {
    const world = await exampleWorld(); worlds.push(world);
    expect((await runExample(world, ["--id", "rule-code-standards"])).status).toBe(0);
    const old = await readFile(join(world.folder, "packages/api/resources/comprehension-examples/rule-code-standards/content.json"), "utf8");
    await scenario(world.home, { composeFailure: true });
    expect((await runExample(world, ["--id", "rule-code-standards"])).status).not.toBe(0);
    expect(await readFile(join(world.folder, "packages/api/resources/comprehension-examples/rule-code-standards/content.json"), "utf8")).toBe(old);
  });

  it("MC V-10e rejects unknown and dirty documents before invoking the CLI", async () => {
    const world = await exampleWorld(); worlds.push(world);
    expect((await runExample(world, ["--id", "missing"])).status).not.toBe(0);
    await put(world.folder, ".agents/rules/code-standards.md", `${sourceText()}Alterado.\n`);
    expect((await runExample(world, ["--id", "rule-code-standards"])).status).not.toBe(0);
    expect(await readFile(join(world.home, "claude-record.json"), "utf8").catch(() => "")).toBe("");
  });

  it("MC V-10f sends only illustration purpose and scene to Codex and saves its PNG", async () => {
    const world = await exampleWorld(); worlds.push(world);
    await scenario(world.home, { illustration: true });
    const result = await runExample(world, ["--id", "rule-code-standards", "--images"]);
    expect(result.status, result.stderr).toBe(0);
    const request = JSON.parse(await readFile(join(world.home, "codex-record.json"), "utf8")) as { stdin: string };
    expect(request.stdin).toContain("Objetivo: Ensinar orientação");
    expect(request.stdin).toContain("Cena: Um farol ilumina barcos no mar.");
    expect(request.stdin).not.toContain("Deve executar os testes.");
    expect(await readFile(join(world.folder, "packages/api/resources/comprehension-examples/rule-code-standards/farol.png"))).toHaveLength(8);
  });
});
