const BLOCKING_BUG_ID = "BUG-20261209-entrar-nao-responde";
const FRICTION_BUG_ID = "BUG-20261209-rodape-colado";
const REPORT_IMAGE_PATH = "docs/qa/evidence/login.png";
const BUG_IMAGE_PATH = "docs/qa/evidence/botao.png";

export const BLOCKING_BUG_TITLE = "O botão de entrar não responde";
export const FRICTION_BUG_TITLE = "Os links do rodapé aparecem colados";
export const REPORT_CAPTURE_ALT = "Tela de login";
export const BUG_CAPTURE_ALT = "Botão sem resposta";
export const OVERVIEW_TEXT = "Testei o login de ponta a ponta. A tela abre, mas o botão de entrar não funciona.";
export const OPERATOR_TEXT = "Conferir o login num celular de verdade.";
export const REPORT_ONE_PATH = "docs/qa/reports/2026-12-09-login-rodada-1.md";
const REPORT_TWO_PATH = "docs/qa/reports/2026-12-09-login-rodada-2.md";

type BugInput = { id: string; title: string; impact: string; status: string; evidence: string };

const bugDocument = ({ id, title, impact, status, evidence }: BugInput) => ({
  path: `docs/qa/bugs/${id}.md`,
  markdown: [`# ${id}: ${title}`, "", `- **Status:** ${status}`, `- **Impact (user-side):** ${impact}`, "- **Persona Affected:** Marina", "- **Journey Step:** J-login, passo 2", "", "## Summary", "", "Marina não consegue concluir a tarefa.", "", "## Reproduction", "", "1. Abrir a tela de login.", "", "**Expected:** a tela responde.", "**Actual:** nada acontece.", "", "## Evidence", "", evidence].join("\n"),
});

const blockingBug = (status: string) => bugDocument({ id: BLOCKING_BUG_ID, title: BLOCKING_BUG_TITLE, impact: "Blocks-Completion", status, evidence: `- ![${BUG_CAPTURE_ALT}](../evidence/botao.png)` });
const frictionBug = bugDocument({ id: FRICTION_BUG_ID, title: FRICTION_BUG_TITLE, impact: "Friction", status: "open", evidence: "- Visto no HTML da página." });
const FIRST_REPORT = ["# Relatório de QA — rodada 1", "", "## Resumo", "", OVERVIEW_TEXT, "", "## O que depende de você", "", OPERATOR_TEXT, "", "## Achados", "", `- ${BLOCKING_BUG_ID}`, `- ${FRICTION_BUG_ID}`, "", `![${REPORT_CAPTURE_ALT}](../evidence/login.png)`].join("\n");
const SECOND_REPORT = ["# Relatório de QA — rodada 2", "", "## Resumo", "", "O botão voltou a funcionar no reteste.", "", "## Achados", "", `- ${BLOCKING_BUG_ID}`].join("\n");

export const SEEDED_QA_ROUNDS = [
  { number: 1, verdict: "rejected", capturedAt: new Date("2026-12-09T09:55:00Z"), reviewedAt: new Date("2026-12-09T10:00:00Z"), report: { path: REPORT_ONE_PATH, markdown: FIRST_REPORT }, bugs: [blockingBug("open"), frictionBug], imagePaths: [REPORT_IMAGE_PATH, BUG_IMAGE_PATH] },
  { number: 2, verdict: "approved", capturedAt: new Date("2026-12-09T10:55:00Z"), reviewedAt: new Date("2026-12-09T11:00:00Z"), report: { path: REPORT_TWO_PATH, markdown: SECOND_REPORT }, bugs: [blockingBug("verified")], imagePaths: [BUG_IMAGE_PATH] },
];
