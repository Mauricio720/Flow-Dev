import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ADJUSTED_AT, APPROVED_AT, APPROVE_CRITERIA, REQUEST_ADJUSTMENT, showCriteriaCard } from "@/test/criteriaCard";
import { documentApi } from "@/test/documentReading";
import type { CriteriaView } from "../sessionContract";

const ARTIFACT_CAPTURE_LIMIT_BYTES = 1_048_576;

describe("CriteriaCard", () => {
  it("V-12a shows the content and both decisions to the session owner of a pending proposal", async () => {
    const { onApprove } = showCriteriaCard();
    expect(screen.getByRole("region", { name: "Critérios de aceite" })).toBeTruthy();
    expect(screen.getByText("CA-01: o link expira em 15 minutos.")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", APPROVE_CRITERIA));
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", REQUEST_ADJUSTMENT)).toBeTruthy();
  });

  it("V-12a shows a pending proposal to a reader with the content, the waiting note and no actions", () => {
    showCriteriaCard({}, { canDecide: false });
    expect(screen.getByText("CA-01: o link expira em 15 minutos.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Aguardando a pessoa operadora decidir os critérios");
  });

  it.each<Partial<CriteriaView>>([
    { state: "approved", decidedBy: "Ana", decidedAt: APPROVED_AT },
    { state: "adjust_requested", decidedBy: "Ana", decidedAt: ADJUSTED_AT, adjustment: "inclua o caso de e-mail inválido" },
    { state: "expired" },
  ])("V-12a gives the owner no actions on a $state proposal", (patch) => {
    showCriteriaCard(patch);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each<{ patch: Partial<CriteriaView>; note: string }>([
    { patch: { state: "approved", decidedBy: "Ana", decidedAt: APPROVED_AT }, note: "Aprovados por Ana em 27/11 14:10" },
    { patch: { state: "adjust_requested", decidedBy: "Ana", decidedAt: ADJUSTED_AT, adjustment: "inclua o caso de e-mail inválido" }, note: "Ajuste pedido por Ana em 27/11 14:05: inclua o caso de e-mail inválido" },
    { patch: { state: "expired" }, note: "Proposta expirada: a sessão terminou antes da decisão." },
  ])("V-12b shows the exact note $note", ({ patch, note }) => {
    showCriteriaCard(patch);
    expect(screen.getByRole("status").textContent).toBe(note);
  });

  it("V-12b shows the captured version it receives, not another copy of the file", () => {
    showCriteriaCard({ version: 2, markdown: "- CA-01: versão capturada" });
    expect(screen.getByText("docs/specs/login-sem-senha/criterios.md · versão 2")).toBeTruthy();
    expect(screen.getByText("CA-01: versão capturada")).toBeTruthy();
    expect(screen.queryByText("CA-01: o link expira em 15 minutos.")).toBeNull();
  });

  it("V-12b shows a file at the artifact capture limit whole, since the capture limit has no cut marker", () => {
    const content = "a".repeat(ARTIFACT_CAPTURE_LIMIT_BYTES);
    showCriteriaCard({ markdown: content });
    expect(screen.getByText(content).textContent?.length).toBe(ARTIFACT_CAPTURE_LIMIT_BYTES);
  });

  it("CA-21 keeps the text and the decisions without asking for the experience", async () => {
    const { onApprove } = showCriteriaCard();
    expect(screen.getByText("CA-01: o link expira em 15 minutos.")).toBeTruthy();
    expect(screen.queryByRole("tablist", { name: "Forma de leitura" })).toBeNull();
    expect((screen.getByRole("button", APPROVE_CRITERIA) as HTMLButtonElement).disabled).toBe(false);
    await userEvent.click(screen.getByRole("button", APPROVE_CRITERIA));
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(documentApi.view.query).not.toHaveBeenCalled();
    expect(documentApi.ensure.mutate).not.toHaveBeenCalled();
  });
});
