import type { SessionScriptStep } from "./sessionScript";

const REPORT_PROMPT_PREFIX = "Relatório: ";
const FALLBACK_REPORT_PATH = ".flow-spec/mapa/proposta.json";

export const BACKEND_EXPLANATION = "O Backend passou a guardar o cupom.";
export const STORE_EXPLANATION = "A Loja passou a usar o cupom.";
export const STORE_ADJUSTED_EXPLANATION = "A Loja apenas exibe o cupom guardado.";

type Change = { target: string; explanation: string; set: Record<string, string> };

const proposalTarget = ({ target, explanation, set }: Change) => ({ target, outcome: "changed", explanation, operations: [{ op: "update_entity", target, set, clear: null }] });

function proposalScript(changes: Change[]): SessionScriptStep[] {
  const content = JSON.stringify({ targets: changes.map(proposalTarget), notes: [] });
  return [
    { kind: "text", text: "Proposta de mapa pronta." },
    { kind: "write_file", path: FALLBACK_REPORT_PATH, pathFromPrompt: REPORT_PROMPT_PREFIX, content, shell: true },
    { kind: "end_turn" },
  ];
}

const BACKEND_CHANGE = { target: "t1", explanation: BACKEND_EXPLANATION, set: { responsibility: "Guardar o cupom" } };

export const BACKEND_PROPOSAL_SCRIPT = proposalScript([BACKEND_CHANGE]);
export const TWO_TARGET_PROPOSAL_SCRIPT = proposalScript([BACKEND_CHANGE, { target: "t2", explanation: STORE_EXPLANATION, set: { technology: "React" } }]);
export const ADJUSTED_PROPOSAL_SCRIPT = proposalScript([{ target: "t2", explanation: STORE_ADJUSTED_EXPLANATION, set: { responsibility: "Exibir o cupom" } }]);
