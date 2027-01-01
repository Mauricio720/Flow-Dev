import { describe, expect, it } from "vitest";
import { renderMapTargetsSection } from "./mapTargetSection";
import { renderIssueBody } from "../tasks/draftRules";
import type { IssueDraft } from "../tasks/taskContracts";
import type { MapTarget } from "./mapTargetContracts";

const operations = ["create", "change", "remove", "investigate"] as const;
const labels = ["Criar", "Alterar", "Remover", "Investigar"];
const targets: MapTarget[] = operations.map((operation, index) => ({ kind: "entity", itemId: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`, operation, intent: `Intenção ${index + 1}`, baseRevision: 2, name: `Item ${index + 1}`, type: "database" }));

describe("map target section", () => {
  it("leaves drafts without targets byte-for-byte unchanged and omits proposals", () => {
    expect(renderMapTargetsSection([])).toBe("");
    expect(renderMapTargetsSection([{ kind: "new_entity", proposalId: "p1", intent: "Criar", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null }])).toBe("");
  });

  it("V-01b renders one line per operation right after the objective in the issue body", () => {
    const draft: IssueDraft = { title: "Cupom", context: "Contexto atual", objective: "Guardar cupom", constraints: ["Sem downtime"], relevantContext: [], productConsiderations: [], references: [], priorityPoints: null, labels: [], mapTargets: targets };
    expect(renderIssueBody(draft)).toBe("## Contexto\n\nContexto atual\n\n## Objetivo\n\nGuardar cupom\n\n## Alvos no mapa\n\n- **Criar** `Item 1` (Banco de dados): `Intenção 1`\n- **Alterar** `Item 2` (Banco de dados): `Intenção 2`\n- **Remover** `Item 3` (Banco de dados): `Intenção 3`\n- **Investigar** `Item 4` (Banco de dados): `Intenção 4`\n\n## Restrições\n\n- Sem downtime");
  });

  it("V-01c keeps backticks, mentions, and line breaks inert inside one line of code", () => {
    const section = renderMapTargetsSection([{ ...targets[0]!, name: "`Banco`", intent: "Validar `@ana`\r\ncom segurança" }]);
    expect(section).toBe("## Alvos no mapa\n\n- **Criar** `` `Banco` `` (Banco de dados): ``Validar `@ana` com segurança``");
  });

  it("renders only linked targets when a proposal is also present", () => {
    expect(renderMapTargetsSection([targets[0]!, { kind: "new_entity", proposalId: "p2", intent: "Criar", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null }])).toContain("Item 1");
    expect(renderMapTargetsSection([targets[0]!, { kind: "new_entity", proposalId: "p2", intent: "Criar", name: "Fila", type: "queue", parentId: null, technology: null, responsibility: null }])).not.toContain("Fila");
  });

  it("uses the stored name after the map item is renamed", () => {
    expect(renderMapTargetsSection([{ ...targets[1]!, name: "Nome da revisão base" }])).toContain("`Nome da revisão base`");
  });
});
