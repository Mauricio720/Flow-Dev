import { describe, expect, it } from "vitest";
import { readIntegrationReport } from "./integrationReport";

const files = ["src/a.ts", "src/b.ts"];
const firstFile = files[0]!;
const table = "## Conflitos\n| Arquivo | Decisão | Motivo |\n|---|---|---|\n";

describe("readIntegrationReport", () => {
  it("V-04b requires one decision for every conflicted file", () => {
    expect(readIntegrationReport({ files, content: `${table}| src/a.ts | base | preserva regra |` })).toMatchObject({ ok: false, reason: expect.stringContaining("src/b.ts") });
  });
  it("V-04c rejects unsupported decisions with the file name", () => {
    expect(readIntegrationReport({ files: [firstFile], content: `${table}| src/a.ts | ambos | mistura |` })).toMatchObject({ ok: false, reason: expect.stringContaining('"ambos" para src/a.ts') });
  });
  it("V-04g rejects paths outside the calculated conflict list", () => {
    expect(readIntegrationReport({ files: [firstFile], content: `${table}| src/a.ts | trabalho | preservado |\n| src/extra.ts | base | divergência |` })).toMatchObject({ ok: false, reason: expect.stringContaining("src/extra.ts") });
  });
});
