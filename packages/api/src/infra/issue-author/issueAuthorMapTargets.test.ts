import { describe, expect, it } from "vitest";
import { aliasedMessages } from "./issueAuthorMapTargets";

const ENTITY = "00000000-0000-4000-8000-000000000001";
const REMOVED = "00000000-0000-4000-8000-000000000002";
const PROPOSAL = "00000000-0000-4000-8000-000000000003";
const references = [{ alias: "e1", kind: "entity" as const, id: ENTITY, version: 1 }];
const linked = (itemId: string, kind = "entity") => ({ kind, itemId, operation: "change", intent: "Ajustar", baseRevision: 2, name: "API", type: "backend" });
const proposal = { kind: "new_entity", proposalId: PROPOSAL, intent: "Criar", name: "Fila", type: "queue", parentId: ENTITY, technology: null, responsibility: null };
const assistant = (content: string) => ({ role: "assistant" as const, content });
const sentTargets = (mapTargets: unknown) => JSON.parse(aliasedMessages([assistant(JSON.stringify({ title: "Rascunho", mapTargets }))], references)[0]!.content);

describe("Issue Author history map targets", () => {
  it("replaces item, proposal, and parent IDs with aliases in a stored draft", () => {
    expect(sentTargets([linked(ENTITY), proposal])).toEqual({ title: "Rascunho", mapTargets: [{ kind: "entity", alias: "e1", operation: "change", intent: "Ajustar" }, { kind: "new_entity", intent: "Criar", name: "Fila", type: "queue", parentAlias: "e1", technology: null, responsibility: null }] });
  });

  it("drops targets without an alias instead of sending their IDs", () => {
    expect(sentTargets([linked(REMOVED), linked(ENTITY, "connection")]).mapTargets).toEqual([]);
    expect(sentTargets([{ ...proposal, parentId: REMOVED }]).mapTargets).toMatchObject([{ parentAlias: null }]);
    expect(sentTargets([{ itemId: ENTITY }]).mapTargets).toEqual([]);
    expect(sentTargets(ENTITY).mapTargets).toEqual([]);
  });

  it("keeps questions, drafts without targets, and user messages byte for byte", () => {
    const messages = [assistant("Qual botão?"), assistant(""), assistant("null"), assistant('{ "title": "Antigo" }'), { role: "user" as const, content: JSON.stringify({ mapTargets: [linked(ENTITY)] }) }];
    expect(aliasedMessages(messages, references)).toEqual(messages);
  });
});
