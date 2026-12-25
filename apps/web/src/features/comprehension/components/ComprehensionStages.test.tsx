import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { contentV2, reportV2, unitV2 } from "@/test/comprehensionV2";
import { comprehensionView, experienceView, requestView, SOURCE_TEXT } from "@/test/comprehensionView";
import { ComprehensionPanel } from "./ComprehensionPanel";

const viewQuery = vi.mocked(trpc.comprehension.view.query);
const panel = (view: ReturnType<typeof comprehensionView>) => <ComprehensionPanel projectId="p1" sourceType="project-guide" sourceRef="item-1" initial={view} />;
const actions = () => within(screen.getByRole("region", { name: "Estado e ações da experiência" }));
const summary = () => screen.getByRole("heading", { level: 3, name: "Resumo" });
const running = (stage: "reading" | "composing") => comprehensionView({ state: "generating", request: requestView({ state: "running", stage }) });

describe("etapas, falhas e versões", () => {
  it("MC V-09h mostra Na fila com Cancelar e depois as duas etapas, sem recarregar", async () => {
    vi.useFakeTimers();
    viewQuery.mockResolvedValueOnce(running("reading")).mockResolvedValue(running("composing"));
    render(panel(comprehensionView({ state: "generating", request: requestView() })));
    expect(actions().getByText("Na fila")).toBeDefined();
    expect(actions().getByRole("button", { name: "Cancelar" })).toBeDefined();
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    expect(actions().getByText("Lendo a fonte")).toBeDefined();
    expect(actions().queryByRole("button")).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    expect(actions().getByText("Montando a explicação")).toBeDefined();
    expect(actions().queryByText("Lendo a fonte")).toBeNull();
  });

  it("MC V-09i mostra a leitura parcial com as afirmações, a etapa, o motivo e Tentar de novo", () => {
    const content = contentV2([], { units: [unitV2("u1", { statement: "Sempre leia a spec." })] });
    const experience = experienceView({ content, report: reportV2(), origin: "partial" });
    render(panel(comprehensionView({ state: "failed", experience, request: requestView({ state: "failed", stage: "composing", reason: "composition_invalid" }) })));
    expect(screen.getByRole("note").textContent).toBe("Leitura parcial: as afirmações conferidas, sem a explicação montada.");
    const units = screen.getByRole("list", { name: "Tudo o que a fonte diz" });
    expect(units.closest("details")!.open).toBe(true);
    expect(within(units).getByText("Sempre leia a spec.")).toBeDefined();
    expect(screen.queryByText(/não aparece/)).toBeNull();
    expect(actions().getByRole("alert").textContent).toBe("Ao montar a explicação: A explicação montada não passou na conferência.");
    expect(actions().getByRole("button", { name: "Tentar de novo" })).toBeDefined();
    expect(actions().queryByText("Pronta")).toBeNull();
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
  });

  it.each([
    ["composing", "usage_limit", "Ao montar a explicação: O limite de uso da assinatura acabou."],
    ["reading", "timeout", "Na leitura da fonte: A geração passou do tempo máximo."],
  ] as const)("MC V-09j mantém a experiência quando a falha é em %s", (stage, reason, text) => {
    render(panel(comprehensionView({ state: "ready", experience: experienceView(), request: requestView({ state: "failed", stage, reason }) })));
    expect(summary()).toBeDefined();
    expect(actions().getByRole("alert").textContent).toBe(text);
    expect(actions().getByRole("button", { name: "Tentar de novo" })).toBeDefined();
  });

  it("MC V-06h avisa a versão anterior, oferece Gerar de novo e mantém a leitura", () => {
    render(panel(comprehensionView({ state: "ready", experience: experienceView({ origin: "legacy" }) })));
    expect(screen.getByRole("note").textContent).toBe("Gerada na versão anterior");
    expect(actions().getByRole("button", { name: "Gerar de novo" })).toBeDefined();
    expect(summary()).toBeDefined();
  });

  it("MC V-06h avisa a versão mais nova, oferece Gerar de novo e mostra a fonte aberta", () => {
    const experience = experienceView({ readable: false, content: null, report: null, origin: null });
    render(panel(comprehensionView({ state: "ready", experience })));
    expect(actions().getByText("Gerada em uma versão mais nova do Flow Dev")).toBeDefined();
    expect(actions().getByRole("button", { name: "Gerar de novo" })).toBeDefined();
    expect(screen.queryByRole("region", { name: "Experiência" })).toBeNull();
    const source = screen.getByRole("region", { name: "Fonte" });
    expect(source.querySelector("details")!.open).toBe(true);
    expect(source.textContent).toContain(SOURCE_TEXT.split("\n")[2]!);
  });
});
