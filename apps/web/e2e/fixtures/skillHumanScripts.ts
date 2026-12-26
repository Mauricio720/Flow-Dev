import { solidPng } from "./pngImage";
import { skillHumanComposition } from "./skillHumanComposition";

export const SKILL_PATH = ".claude/skills/revisar/SKILL.md";
export const TEST_RULE = "Sempre rode os testes antes de concluir.";
export const PENDING_RULE = "Com tasks pendentes e sem revisão parcial, interrompa a revisão.";
export const SKILL_TEXT = `---\nname: revisar\ndescription: Revisa a feature contra a spec.\n---\n\n# Revisar\n\n${TEST_RULE}\n${PENDING_RULE}\n`;
export const ILLUSTRATION_ALT = "Funil com achados virando um veredito";

const IMAGE_SIDE = 64;
// Cada etapa precisa durar mais que a consulta da tela, de 3 s, para aparecer.
const STAGE_DELAY_MS = 4_000;

function unit(id: string, statement: string) {
  return { id, role: "rules", statement, kind: "rule", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "SKILL.md", excerpt: statement }], severity: null, state: null };
}

const stage = (value: unknown) => ({ mode: "answer", value, delayMs: STAGE_DELAY_MS });

export function skillHumanAnswers() {
  return { match: TEST_RULE, reading: stage({ units: [unit("u1", TEST_RULE), unit("u2", PENDING_RULE)] }), composing: stage(skillHumanComposition()) };
}

export function illustrationAnswer() {
  const png = solidPng(IMAGE_SIDE, IMAGE_SIDE).toString("base64");
  return { mode: "image", value: { altText: ILLUSTRATION_ALT, png } };
}
