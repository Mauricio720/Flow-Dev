import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { comprehensionView, experienceView, requestView, sourceView } from "@/test/comprehensionView";
import { EXPERIENCE_TEXT, documentApi, openedMode, readyView, serveDocument } from "@/test/documentReading";
import { P, T } from "@/test/tasks";
import { MANIFEST_ID } from "@/test/taskSet";
import { PLAN_NOTICE } from "../documentReadingCopy";
import { DocumentReading } from "./DocumentReading";

const TEXT = "Texto da spec";
const POLL_MS = 3_000;
const SOURCE = { projectId: P, sourceType: "work-document", ref: `spec:${T}:${MANIFEST_ID}` };
const FORBIDDEN_BUTTONS = /^(Gerar|Gerar de novo|Gerar outra|Atualizar|Cancelar)$/;
const failedRequest = requestView({ state: "failed", reason: "usage_limit" });
const reading = (version = "v1", notice?: string) => <DocumentReading projectId={P} document={{ kind: "spec", taskId: T, id: MANIFEST_ID }} version={version} notice={notice}><p>{TEXT}</p></DocumentReading>;
const modeOf = async () => (await openedMode()).textContent;
const generationButtons = () => screen.queryAllByRole("button", { name: FORBIDDEN_BUTTONS });
const settle = () => act(async () => undefined);

afterEach(() => { vi.useRealTimers(); });

describe("DocumentReading: modo de leitura", () => {
  it("CA-12 abre na experiência quando ela está pronta e não pede outra", async () => {
    serveDocument(readyView());
    render(reading());
    expect(await modeOf()).toBe("Experiência");
    expect(screen.getByText(EXPERIENCE_TEXT)).toBeTruthy();
    expect(screen.queryByText(TEXT)).toBeNull();
    expect(documentApi.view.query).toHaveBeenCalledWith(SOURCE);
    expect(documentApi.ensure.mutate).not.toHaveBeenCalled();
    expect(generationButtons()).toHaveLength(0);
  });

  it("CA-12 abre no texto com o andamento e continua nele quando a experiência fica pronta", async () => {
    vi.useFakeTimers();
    serveDocument(comprehensionView({ request: requestView({ state: "running", stage: "reading" }) }));
    render(reading());
    await settle();
    expect(screen.getByText(TEXT)).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("Lendo a fonte");
    serveDocument(readyView());
    await act(async () => void vi.advanceTimersByTime(POLL_MS));
    expect(screen.getByText(TEXT)).toBeTruthy();
    expect(screen.queryByText(EXPERIENCE_TEXT)).toBeNull();
    expect(screen.getByText("A experiência ficou pronta.")).toBeTruthy();
  });

  it("CA-12 alterna pelo teclado e leva o foco para a opção escolhida", async () => {
    serveDocument(readyView());
    render(reading());
    (await openedMode()).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByText(TEXT)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Texto" }));
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByText(EXPERIENCE_TEXT)).toBeTruthy();
  });

  it("CA-13 mantém a experiência anterior disponível com A fonte mudou enquanto a nova é gerada", async () => {
    serveDocument(comprehensionView({ experience: experienceView({ outdated: true }), request: requestView() }));
    render(reading());
    expect(await modeOf()).toBe("Texto");
    expect(screen.getByText("A fonte mudou")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Experiência" }));
    expect(screen.getByText(EXPERIENCE_TEXT)).toBeTruthy();
    expect(documentApi.ensure.mutate).not.toHaveBeenCalled();
  });

  it("CA-05 avisa que a experiência explica o plano", async () => {
    serveDocument(readyView());
    render(reading("v1", PLAN_NOTICE));
    await openedMode();
    expect(screen.getByRole("note").textContent).toBe("Esta experiência explica o plano. A situação atual está na lista de tarefas.");
  });
});

describe("DocumentReading: geração automática", () => {
  it("CA-07 abrir sem experiência pede a geração uma única vez, sem nenhum botão", async () => {
    const { rerender } = render(reading());
    expect(await modeOf()).toBe("Texto");
    await settle();
    rerender(reading());
    await settle();
    expect(documentApi.ensure.mutate).toHaveBeenCalledTimes(1);
    expect(documentApi.ensure.mutate).toHaveBeenCalledWith(SOURCE);
    expect(documentApi.view.query).toHaveBeenCalledTimes(2);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("CA-04 relê quando sai uma versão nova e pede a dela se ninguém pediu", async () => {
    serveDocument(readyView());
    const { rerender } = render(reading("v1"));
    await openedMode();
    serveDocument(comprehensionView({ experience: experienceView({ outdated: true }) }));
    rerender(reading("v2"));
    expect(await screen.findByText("A fonte mudou")).toBeTruthy();
    await settle();
    expect(documentApi.ensure.mutate).toHaveBeenCalledTimes(1);
    expect(screen.getByText(EXPERIENCE_TEXT)).toBeTruthy();
  });

  it("CA-09 em geração não oferece botão", async () => {
    serveDocument(comprehensionView({ request: requestView() }));
    render(reading());
    await openedMode();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(documentApi.ensure.mutate).not.toHaveBeenCalled();
  });

  it("CA-09 na falha mostra o motivo e só Tentar de novo, sem disparar outra ao abrir", async () => {
    serveDocument(comprehensionView({ request: failedRequest }));
    render(reading());
    await openedMode();
    expect(screen.getByRole("alert").textContent).toBe("O limite de uso da assinatura acabou.");
    expect(documentApi.ensure.mutate).not.toHaveBeenCalled();
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Tentar de novo"]);
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(documentApi.generate.mutate).toHaveBeenCalledWith(SOURCE);
  });

  it("CA-02 mostra o motivo e o texto quando o documento passa do limite, sem pedir", async () => {
    serveDocument(comprehensionView({ source: sourceView({ blocked: "too_large" }) }));
    render(reading());
    await openedMode();
    expect(screen.getByText(/^Este arquivo passa de 200 KB\./)).toBeTruthy();
    expect(screen.getByText(TEXT)).toBeTruthy();
    expect(documentApi.ensure.mutate).not.toHaveBeenCalled();
  });

  it("CA-08 mantém o texto e oferece Tentar de novo quando a leitura da experiência falha", async () => {
    documentApi.view.query.mockRejectedValueOnce(new Error("falhou"));
    render(reading());
    expect(await modeOf()).toBe("Texto");
    expect(screen.getByText(TEXT)).toBeTruthy();
    serveDocument(readyView());
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("A experiência ficou pronta.")).toBeTruthy();
    expect(within(document.body).queryByRole("alert")).toBeNull();
  });
});
