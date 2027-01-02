import { describe, expect, it } from "vitest";
import { scopeProposals, type ProposalTarget } from "./proposalScope";
import type { MapSnapshot } from "../../application-map/mapTypes";
import { connection, operationsOf, report, world } from "./proposalScopeFixtures";

const targets: ProposalTarget[] = [
  { alias: "t1", kind: "entity", id: "entity-1", linkId: "link-1", operation: "change", intent: "Ajustar" },
  { alias: "t2", kind: "entity", id: "entity-2", linkId: "link-2", operation: "change", intent: "Ajustar" },
  { alias: "t3", kind: "connection", id: "connection-1", linkId: "link-3", operation: "change", intent: "Ajustar" },
];
const snapshot: MapSnapshot = { revision: 1, layout: 1, entities: [{ id: "entity-1", parentId: null, type: "backend", name: "API", technology: null, responsibility: null, state: "identified", codeRefs: [], version: 1, removedAt: null }, { id: "entity-2", parentId: null, type: "database", name: "DB", technology: null, responsibility: null, state: "identified", codeRefs: [], version: 1, removedAt: null }], connections: [{ id: "connection-1", sourceId: "entity-1", targetId: "entity-2", type: "writes", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: null }], positions: [] };
const references = [{ alias: "t1", kind: "entity" as const, id: "entity-1", version: 1 }, { alias: "t2", kind: "entity" as const, id: "entity-2", version: 1 }, { alias: "t3", kind: "connection" as const, id: "connection-1", version: 1 }];
const base = { targets, references, snapshot, existingFiles: ["src/api.ts"], report: { targets: [], notes: [] } };

describe("scopeProposals", () => {
  it("keeps only changes inside the target and assigns a shared connection to its source", () => {
    const result = scopeProposals({ ...base, report: { notes: [], targets: [{ target: "t1", outcome: "changed", explanation: "Atualizado", operations: [{ op: "create_connection", ref: "c1", source: "t1", target: "t2", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } }, { op: "update_entity", target: "other", set: { name: "Fora" }, clear: [] }] }] } });
    expect(result.proposals[0]?.operations).toHaveLength(1);
    expect(result.notes).toContain('Mudança fora do alcance de "API": alterar "other" (nome).');
  });
  it("discards absent files, marks existing evidence identified and absent evidence inferred", () => {
    const report = { notes: [], targets: [{ target: "t1", outcome: "created" as const, explanation: "Nova", operations: [{ op: "create_entity" as const, ref: "t1", parent: null, fields: { type: "backend" as const, name: "API", technology: null, responsibility: null, state: null, codeRefs: [{ path: "src/api.ts", symbol: null }, { path: "missing.ts", symbol: null }] } }] }, { target: "t2", outcome: "changed" as const, explanation: "Sem prova", operations: [{ op: "create_entity" as const, ref: "t2", parent: null, fields: { type: "backend" as const, name: "API", technology: null, responsibility: null, state: null, codeRefs: [{ path: "missing.ts", symbol: null }] } }] } ] };
    const result = scopeProposals({ ...base, report });
    expect(result.proposals.map((proposal) => proposal.state)).toEqual(["identified", "inferred"]);
    expect(result.proposals[0]?.operations[0]).toMatchObject({ fields: { codeRefs: [{ path: "src/api.ts" }] } });
  });
  it("returns no proposal for omitted targets and records unknown targets as notes", () => {
    const result = scopeProposals({ ...base, report: { notes: [], targets: [{ target: "unknown", outcome: "changed", explanation: "Extra", operations: [] }] } });
    expect(result.proposals).toEqual([]);
    expect(result.notes).toContain("O alvo unknown não existe nesta sessão e foi registrado como observação.");
  });
  it("assigns a new connection to its source target only", () => {
    const operation = { op: "create_connection" as const, ref: "c1", source: "t1", target: "t2", fields: { type: "calls" as const, direction: "forward" as const, protocol: null, evidence: null } };
    const result = scopeProposals({ ...base, report: { notes: [], targets: [{ target: "t1", outcome: "changed", explanation: "Conexão", operations: [operation] }, { target: "t2", outcome: "changed", explanation: "Conexão", operations: [operation] }] } });
    expect(result.proposals.map((proposal) => proposal.operations.length)).toEqual([1, 0]);
  });
  it("keeps a planned entity unchanged when the report has no target entry", () => {
    const planned = { ...snapshot, entities: [...snapshot.entities, { ...snapshot.entities[0]!, id: "planned-1", name: "Cupons", state: "planned" as const }] };
    const result = scopeProposals({ ...base, targets: [{ ...targets[0]!, id: "planned-1", alias: "planned", operation: "create" }], snapshot: planned, report: { notes: [], targets: [] } });
    expect(result.proposals).toMatchObject([{ target: "planned", outcome: "unchanged", state: "planned", operations: [] }]);
  });
  it("turns operations outside target bounds into observations", () => {
    const operation = { op: "create_entity" as const, ref: "new", parent: null, fields: { type: "backend" as const, name: "Extra", technology: null, responsibility: null, state: null, codeRefs: [] } };
    const result = scopeProposals({ ...base, report: { notes: [], targets: [{ target: "t1", outcome: "changed", explanation: "Extra", operations: [operation] }] } });
    expect(result.proposals[0]?.operations).toEqual([]);
    expect(result.notes).toContain('Mudança fora do alcance de "API": criar a entidade "Extra".');
  });
  it("V-06f keeps a new connection that leaves the target or arrives at it, by either alias", () => {
    for (const ends of [["t1", "e3"], ["e3", "t1"], ["e1", "e3"], ["e3", "e1"]] as const) {
      const result = scopeProposals({ ...world, report: report({ t1: [connection(ends[0], ends[1])] }) });
      expect(operationsOf(result, "t1"), ends.join(" → ")).toEqual([connection(ends[0], ends[1])]);
      expect(result.notes).toEqual([]);
    }
  });
  it("V-06f leaves out a new connection that touches no target", () => {
    const result = scopeProposals({ ...world, report: report({ t1: [connection("e3", "e4")] }) });
    expect(operationsOf(result, "t1")).toEqual([]);
    expect(result.notes).toEqual(['Mudança fora do alcance de "API": criar a conexão "Fila → Cache".']);
  });
  it("V-06g shows an existing connection between two targets only at its source, once", () => {
    const update = { op: "update_connection" as const, target: "c1", set: { protocol: "HTTP" }, clear: [] };
    const both = scopeProposals({ ...world, report: report({ t1: [update], t2: [update] }) });
    const destinationOnly = scopeProposals({ ...world, report: report({ t1: [], t2: [update] }, "unchanged") });
    const removal = scopeProposals({ ...world, report: report({ t1: [], t2: [{ op: "remove", target: "c1" }] }) });
    expect([operationsOf(both, "t1"), operationsOf(both, "t2"), both.notes]).toEqual([[update], [], []]);
    expect([operationsOf(destinationOnly, "t1"), operationsOf(destinationOnly, "t2")]).toEqual([[update], []]);
    expect(destinationOnly.proposals.map((proposal) => proposal.outcome)).toEqual(["changed", "unchanged"]);
    expect([operationsOf(removal, "t1").length, operationsOf(removal, "t2").length]).toEqual([1, 0]);
  });
  it("V-06g does not hand the shared connection to the destination when only it is being proposed again", () => {
    const result = scopeProposals({ ...world, targets: [world.allTargets[1]!], report: report({ t2: [connection("t1", "t2")] }) });
    expect(operationsOf(result, "t2")).toEqual([]);
    expect(result.notes).toEqual(['Mudança fora do alcance de "Banco": criar a conexão "API → Banco".']);
  });
  it("V-06g lets a connection target own its connection and nothing else", () => {
    const link = { alias: "t3", kind: "connection" as const, id: "connection-1", linkId: "link-3", operation: "change", intent: "Ajustar" };
    const targets = [...world.allTargets, link];
    const update = { op: "update_connection" as const, target: "t3", set: { protocol: "HTTP" }, clear: [] };
    const other = { op: "update_entity" as const, target: "t1", set: { technology: "Go" }, clear: [] };
    const result = scopeProposals({ ...world, targets, allTargets: targets, report: report({ t1: [update], t2: [], t3: [update, other] }) });
    expect([operationsOf(result, "t1"), operationsOf(result, "t3")]).toEqual([[], [update]]);
    expect(result.notes).toEqual(['Mudança fora do alcance de "API → Banco": alterar "API" (tecnologia).']);
  });
  it("V-06g notes a shared connection when its source has no report item, even if it is unbuilt", () => {
    const planned = { ...world.snapshot, entities: world.snapshot.entities.map((entity) => entity.id === "entity-1" ? { ...entity, state: "planned" as const } : entity) };
    const targets = [{ ...world.allTargets[0]!, operation: "create" }, world.allTargets[1]!];
    for (const input of [world, { ...world, snapshot: planned, targets, allTargets: targets }]) {
      const result = scopeProposals({ ...input, report: report({ t2: [connection("t1", "t2")] }) });
      expect([operationsOf(result, "t1"), operationsOf(result, "t2")]).toEqual([[], []]);
      expect(result.notes).toEqual(['Mudança fora do alcance de "Banco": criar a conexão "API → Banco".']);
    }
  });
  it("V-06h turns restores, new entities and changes to other items into named observations", () => {
    const created = { op: "create_entity" as const, ref: "n1", parent: null, fields: { type: "worker" as const, name: "Cupom\n worker", technology: null, responsibility: null, state: null, codeRefs: [] } };
    const result = scopeProposals({ ...world, report: report({ t1: [{ op: "restore", target: "t1" }, created, connection("t1", "n1"), { op: "update_entity", target: "e3", set: { technology: "Redis", name: null }, clear: ["responsibility"] }, { op: "remove", target: "e4" }] }) });
    expect(operationsOf(result, "t1")).toEqual([]);
    expect(result.notes).toEqual(['restaurar "API"', 'criar a entidade "Cupom worker"', 'criar a conexão "API → Cupom worker"', 'alterar "Fila" (tecnologia, responsabilidade)', 'remover "Cache"'].map((change) => `Mudança fora do alcance de "API": ${change}.`));
  });
});
