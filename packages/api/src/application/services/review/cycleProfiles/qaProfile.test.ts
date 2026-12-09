import { describe, expect, it } from "vitest";
import { qaProfile } from "./qaProfile";
import type { QaStageReadInput } from "./qaStageValidation";

const FOLDER = "docs/specs/x";
const DOCUMENT = `${FOLDER}/qa/etapa.md`;
const REPORT = "docs/qa/reports/2026-11-29-login.md";
const SESSION = "qa-session";
const START = new Date("2026-11-29T10:00:00Z");
const LATER = new Date("2026-11-29T10:01:00Z");

function input(role: QaStageReadInput["role"], stage: string, overrides: Partial<QaStageReadInput> & { reportPath?: string; reason?: string } = {}): QaStageReadInput {
  const reportPath = overrides.reportPath ?? (["execute", "aprovada", "ressalvas"].includes(stage) ? REPORT : null);
  const edits = overrides.edits ?? [{ sessionId: SESSION, path: DOCUMENT, at: LATER }, ...(reportPath ? [{ sessionId: SESSION, path: reportPath, at: LATER }] : [])];
  const content = overrides.content ?? `etapa: ${stage}\n${reportPath ? `relatorio: ${reportPath}\n` : ""}${overrides.reason ? `motivo: ${overrides.reason}\n` : ""}extra: ignorada`;
  return { role, folder: FOLDER, stepStartedAt: START, sessionId: SESSION, edits, modifiedAt: {}, content, previousReportPaths: [], ...overrides };
}

describe("QA cycle profile", () => {
  it("V-01a maps each stage value to its QA turn", () => {
    expect(qaProfile.kind).toBe("qa");
    expect(qaProfile.stageDocumentPath(FOLDER)).toBe(DOCUMENT);
    expect(qaProfile.readStage(input("qa_plan", "plano"))).toMatchObject({ ok: true, stage: "plano" });
    for (const stage of ["execute", "aprovada", "ressalvas"]) expect(qaProfile.readStage(input("qa", stage))).toMatchObject({ ok: true, stage, reportPath: REPORT });
    expect(qaProfile.readStage(input("execute", "qa"))).toMatchObject({ ok: true, stage: "qa", reportPath: null });
    expect(qaProfile.readStage(input("qa_plan", "execute"))).toMatchObject({ ok: false });
  });

  it("V-01b requires a fresh document edit by the session of the current turn", () => {
    expect(qaProfile.readStage(input("qa_plan", "plano", { edits: [{ sessionId: SESSION, path: DOCUMENT, at: START }] }))).toMatchObject({ ok: false, reason: `A sessão de QA terminou sem atualizar ${DOCUMENT}.` });
    expect(qaProfile.readStage(input("qa_plan", "plano", { edits: [{ sessionId: "other", path: DOCUMENT, at: LATER }] }))).toMatchObject({ ok: false });
  });

  it("V-01c requires a same-turn report edit in docs/qa/reports with an md extension", () => {
    const documentOnly = [{ sessionId: SESSION, path: DOCUMENT, at: LATER }];
    expect(qaProfile.readStage(input("qa", "execute", { edits: documentOnly }))).toMatchObject({ ok: false, reason: `O relatório indicado em ${DOCUMENT} não é novo.` });
    expect(qaProfile.readStage(input("qa", "execute", { reportPath: "docs/qa/reports/result.txt" }))).toMatchObject({ ok: false });
    expect(qaProfile.readStage(input("qa", "execute", { reportPath: "docs/specs/x/report.md" }))).toMatchObject({ ok: false });
  });

  it("V-01c accepts a report written outside the edit tools when the file changed during the turn", () => {
    const documentOnly = [{ sessionId: SESSION, path: DOCUMENT, at: LATER }];
    expect(qaProfile.readStage(input("qa", "execute", { edits: documentOnly, modifiedAt: { [REPORT]: LATER } }))).toMatchObject({ ok: true, stage: "execute", reportPath: REPORT });
    expect(qaProfile.readStage(input("qa", "execute", { edits: documentOnly, modifiedAt: { [REPORT]: START } }))).toMatchObject({ ok: false });
  });

  it("V-01d refuses absolute, traversing, and previously used report paths", () => {
    for (const reportPath of ["/tmp/report.md", "docs/qa/reports/../report.md", REPORT]) {
      expect(qaProfile.readStage(input("qa", "execute", { reportPath, previousReportPaths: [REPORT] }))).toMatchObject({ ok: false, reason: `O relatório indicado em ${DOCUMENT} não é novo.` });
    }
  });

  it("V-01e preserves the blocking reason or uses the defined fallback", () => {
    expect(qaProfile.readStage(input("qa", "bloqueada", { reason: "browser indisponível" }))).toMatchObject({ ok: true, reason: "browser indisponível" });
    expect(qaProfile.readStage(input("qa_plan", "bloqueada"))).toMatchObject({ ok: true, reason: "motivo não informado" });
  });

  it("V-01f ignores additional fields while reading the known QA keys", () => {
    expect(qaProfile.readStage(input("qa_plan", "plano", { content: "extra: x\netapa: plano\nunknown: y" }))).toMatchObject({ ok: true, stage: "plano" });
  });
});
