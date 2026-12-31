import { expect, it } from "vitest";
import { planMapChanges } from "./planMapChanges";
import type { MapEntity, MapSnapshot } from "./mapTypes";

const entity = (id: string, name: string, removedAt: string | null): MapEntity => ({ id, parentId: null, type: "backend", name, technology: null, responsibility: null, state: "planned", codeRefs: [], version: 1, removedAt });

it("V-01h names removed entities and connections in all refusals and preserves unknown aliases", () => {
  const entities = [entity("id-parent", "Pedidos", "2026-12-30"), entity("id-active", "Backend", null)];
  const connections: MapSnapshot["connections"] = [{ id: "id-edge", sourceId: "id-parent", targetId: "id-active", type: "calls", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: "2026-12-30" }];
  const snapshot: MapSnapshot = { revision: 0, layout: 0, entities, connections, positions: [] };
  const references = [{ alias: "e1", kind: "entity" as const, id: "id-parent", version: 1 }, { alias: "e2", kind: "entity" as const, id: "id-active", version: 1 }, { alias: "c1", kind: "connection" as const, id: "id-edge", version: 1 }, { alias: "ghost", kind: "entity" as const, id: "missing-id", version: 1 }];
  const result = planMapChanges({ snapshot, references, operations: [
    { op: "create_entity", ref: "new", parent: "e1", fields: { type: "backend", name: "Nova", technology: null, responsibility: null, state: null, codeRefs: [] } },
    { op: "update_entity", target: "e1", set: { name: "Outro" }, clear: [] },
    { op: "update_entity", target: "e2", set: { parentId: "e1" }, clear: [] },
    { op: "update_connection", target: "c1", set: { protocol: "HTTP" }, clear: [] },
    { op: "remove", target: "e1" }, { op: "remove", target: "c1" },
    { op: "update_entity", target: "ausente", set: { name: "X" }, clear: [] },
    { op: "update_connection", target: "c-ausente", set: { protocol: "HTTP" }, clear: [] },
    { op: "update_entity", target: "e2", set: { parentId: "pai-ausente" }, clear: [] },
    { op: "remove", target: "ghost" },
    { op: "update_entity", target: "e2", set: { name: "Atualizado" }, clear: [] },
  ] });
  expect(result.refused).toEqual([
    { label: "Nova", reason: "A entidade de referência Pedidos não foi encontrada." },
    { label: "Pedidos", reason: "A entidade não foi encontrada ou está removida." },
    { label: "Backend", reason: "A entidade de referência Pedidos não foi encontrada." },
    { label: "Pedidos → Backend", reason: "A conexão não foi encontrada ou está removida." },
    { label: "ausente", reason: "A entidade não foi encontrada ou está removida." },
    { label: "c-ausente", reason: "A conexão não foi encontrada ou está removida." },
    { label: "Backend", reason: "A entidade de referência pai-ausente não foi encontrada." },
    { label: "Pedidos", reason: "O item não foi encontrado ou já está removido." },
    { label: "Pedidos → Atualizado", reason: "O item não foi encontrado ou já está removido." },
    { label: "ghost", reason: "O item não foi encontrado ou já está removido." },
  ]);
  expect(result.changes).toMatchObject([{ action: "updated", id: "id-active", after: { name: "Atualizado" } }]);
});

it("V-01h refuses an empty parent reference instead of treating it as the root", () => {
  const parent = entity("parent", "Pai", null);
  const child = { ...entity("child", "Filha", null), parentId: parent.id };
  const snapshot: MapSnapshot = { revision: 0, layout: 0, entities: [parent, child], connections: [], positions: [] };
  const references = [{ alias: "e1", kind: "entity" as const, id: child.id, version: 1 }];
  const result = planMapChanges({ snapshot, references, operations: [
    { op: "create_entity", ref: "new", parent: "", fields: { type: "backend", name: "Nova", technology: null, responsibility: null, state: null, codeRefs: [] } },
    { op: "update_entity", target: "e1", set: { parentId: "" }, clear: [] },
  ] });
  expect(result.changes).toEqual([]);
  expect(result.refused).toEqual([{ label: "Nova", reason: "A entidade de referência  não foi encontrada." }, { label: "Filha", reason: "A entidade de referência  não foi encontrada." }]);
});

it("V-01h names known items used as the wrong kind and refused creations", () => {
  const entities = [entity("id-source", "Pedidos", null), entity("id-target", "Banco", null)];
  const connections: MapSnapshot["connections"] = [{ id: "id-edge", sourceId: "id-source", targetId: "id-target", type: "writes", direction: "forward", protocol: null, evidence: null, version: 1, removedAt: null }];
  const snapshot: MapSnapshot = { revision: 0, layout: 0, entities, connections, positions: [] };
  const references = [{ alias: "e1", kind: "entity" as const, id: "id-source", version: 1 }, { alias: "c1", kind: "connection" as const, id: "id-edge", version: 1 }];
  const fields = { type: "backend" as const, name: "Nova", technology: null, responsibility: null, state: null, codeRefs: [] };
  const result = planMapChanges({ snapshot, references, operations: [
    { op: "create_entity", ref: "child", parent: "c1", fields },
    { op: "update_entity", target: "c1", set: { name: "X" }, clear: [] },
    { op: "update_connection", target: "e1", set: { protocol: "HTTP" }, clear: [] },
    { op: "create_connection", ref: "edge", source: "c1", target: "e1", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } },
    { op: "update_entity", target: "child", set: { name: "X" }, clear: [] },
    { op: "remove", target: "child" },
  ] });
  expect(result.changes).toEqual([]);
  expect(result.refused).toEqual([
    { label: "Nova", reason: "A entidade de referência Pedidos → Banco não foi encontrada." },
    { label: "Pedidos → Banco", reason: "A entidade não foi encontrada ou está removida." },
    { label: "Pedidos", reason: "A conexão não foi encontrada ou está removida." },
    { label: "Pedidos → Banco → Pedidos", reason: "A conexão depende de referência recusada ou desconhecida: Pedidos → Banco." },
    { label: "Nova", reason: "A entidade não foi encontrada ou está removida." },
    { label: "Nova", reason: "A referência não foi encontrada." },
  ]);
});
