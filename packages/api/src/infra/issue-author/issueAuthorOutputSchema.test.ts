import { describe, expect, it } from "vitest";
import { issueAuthorJsonSchema, parseIssueAuthorOutput } from "./issueAuthorOutputSchema";

const base = { title: "Criar notificações", context: "Contexto", objective: "Notificar clientes", constraints: [], relevantContext: [], productConsiderations: [], references: [] };

describe("issue author map output schema", () => {
  it("reads map target aliases and new entity proposals", () => {
    const result = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...base, mapTargets: [{ kind: "entity", alias: "e1", operation: "change", intent: "Persistir notificações" }], newMapEntities: [{ intent: "Criar notificações", name: "Notificações", type: "worker", parentAlias: null, technology: null, responsibility: "Entrega notificações" }] } });
    expect(result).toMatchObject({ status: "draft_ready", draft: { mapTargets: [{ kind: "entity", itemId: "e1", operation: "change" }, { kind: "new_entity", proposalId: expect.any(String), parentId: null }] } });
  });

  it("rejects an operation outside the allowed list", () => {
    expect(parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...base, mapTargets: [{ kind: "entity", alias: "e1", operation: "delete", intent: "Remover" }] } })).toBeNull();
  });

  it("normalizes empty and long intents and preserves the combined list", () => {
    const target = (i: number, intent: string) => ({ kind: "entity", alias: `e${i}`, operation: "change", intent });
    const proposal = { intent: " ", name: "Fila", type: "queue", parentAlias: null, technology: null, responsibility: null };
    for (const targets of [[target(1, "x".repeat(600))], [target(1, "")], Array.from({ length: 25 }, (_, i) => target(i + 1, "ok"))]) {
      const result = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...base, mapTargets: targets, newMapEntities: [] } });
      expect(result?.status).toBe("draft_ready");
      if (result?.status !== "draft_ready") throw new Error("missing draft");
      expect(result.draft.mapTargets).toHaveLength(targets.length);
      expect(result.draft.mapTargets[0]?.intent).toBe(targets[0]!.intent ? targets[0]!.intent.slice(0, 500) : base.title);
    }
    const mixed = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...base, mapTargets: Array.from({ length: 15 }, (_, i) => target(i + 1, "ok")), newMapEntities: Array.from({ length: 10 }, () => proposal) } });
    expect(mixed?.status === "draft_ready" && mixed.draft.mapTargets).toHaveLength(25);
    if (mixed?.status === "draft_ready") expect(mixed.draft.mapTargets[15]?.intent).toBe(base.title);
  });

  it("cuts a long proposal intent to 500 characters and keeps a 500-character one", () => {
    const proposal = (intent: string) => ({ intent, name: "Fila", type: "queue", parentAlias: null, technology: null, responsibility: null });
    const long = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...base, mapTargets: [], newMapEntities: [proposal("y".repeat(600))] } });
    const exact = parseIssueAuthorOutput({ status: "draft_ready", question: null, draft: { ...base, mapTargets: [], newMapEntities: [proposal("y".repeat(500))] } });
    expect(long?.status === "draft_ready" && long.draft.mapTargets[0]).toMatchObject({ kind: "new_entity", intent: "y".repeat(500) });
    expect(exact?.status === "draft_ready" && exact.draft.mapTargets[0]).toMatchObject({ kind: "new_entity", intent: "y".repeat(500) });
  });

  it("keeps generated JSON Schema within ten levels", () => {
    const schema = issueAuthorJsonSchema();
    const depth = (value: unknown, current = 0): number => {
      if (!value || typeof value !== "object") return current;
      const schema = value as Record<string, unknown>;
      const nested = [schema.properties, schema.items, schema.anyOf, schema.oneOf, schema.allOf].filter(Boolean);
      return Math.max(current, ...nested.map((child) => depth(child, current + 1)), ...Object.values(schema.properties ?? {}).map((child) => depth(child, current + 1)));
    };
    expect(depth(schema)).toBeLessThanOrEqual(10);
  });
});
