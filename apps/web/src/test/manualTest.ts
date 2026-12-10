import type { ManualTestReady, ManualTestView } from "@/features/issues/assigned-work/manualTestContract";

export const MANUAL_TEST_SESSION_ID = "00000000-0000-4000-8000-0000000000b1";
export const MANUAL_TEST_URL = "http://localhost:3000/settings";
export const READY_AT = new Date(2026, 11, 9, 14, 32).toISOString();
export const READY_WHEN = "09/12 14:32";

export const MANUAL_TEST_CONTENT = [
  "# Teste manual — Issue #41",
  "## Preparar",
  "```flow-dev-teste-manual",
  `url: ${MANUAL_TEST_URL}`,
  "- pnpm install",
  "```",
  "## O que testar",
  "Abra a tela de configurações e confira o novo campo.",
  "## Como testar",
  "1. Clique em Salvar. Resultado: aparece a confirmação.",
  "## Produção",
  "### Variáveis de ambiente",
  "`RESEND_API_KEY` usada pelo envio de e-mails.",
  "### Migrations",
  "0066_manual_test_guides",
  "### Pacotes",
  "Nada",
  "### Outros",
  "Reiniciar o worker de sessões.",
].join("\n");

export function readyOf(patch: Partial<ManualTestReady> = {}): ManualTestReady {
  return { id: "00000000-0000-4000-8000-0000000000b2", finishedAt: READY_AT, content: MANUAL_TEST_CONTENT, prepare: { url: MANUAL_TEST_URL, steps: ["pnpm install", "pnpm db:migrate", "pnpm dev"] }, ...patch };
}

export function manualTestViewOf(patch: Partial<ManualTestView> = {}): ManualTestView {
  const latest = { id: "00000000-0000-4000-8000-0000000000b2", state: "ready" as const, reason: null, sessionId: MANUAL_TEST_SESSION_ID };
  return { latest, ready: readyOf(), folderAvailable: true, ...patch };
}

export const generatingOf = (patch: Partial<ManualTestView> = {}) => manualTestViewOf({ latest: { id: "00000000-0000-4000-8000-0000000000b3", state: "generating", reason: null, sessionId: MANUAL_TEST_SESSION_ID }, ...patch });
export const failedOf = (reason: string, patch: Partial<ManualTestView> = {}) => manualTestViewOf({ latest: { id: "00000000-0000-4000-8000-0000000000b3", state: "failed", reason, sessionId: MANUAL_TEST_SESSION_ID }, ...patch });
