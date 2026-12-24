import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { comprehensionView, experienceView, requestView, sourceView } from "@/test/comprehensionView";
import { deferred } from "@/test/projects";
import { FAILURE_TEXT } from "../comprehensionCopy";
import { ComprehensionPanel } from "./ComprehensionPanel";

const viewQuery = vi.mocked(trpc.comprehension.view.query);
const generate = vi.mocked(trpc.comprehension.generate.mutate);
const panel = (initial = comprehensionView(), sourceRef = "item-1") => <ComprehensionPanel projectId="p1" sourceType="project-guide" sourceRef={sourceRef} initial={initial} />;
const actions = () => within(screen.getByRole("region", { name: "Estado e ações da experiência" }));
const experience = () => within(screen.getByRole("region", { name: "Experiência" }));
describe("ComprehensionPanel", () => {
  it("V-11a shows source, relations and Gerar, and moves to Em geração without reloading", async () => {
    const relation = { direction: "cites" as const, ref: "r", type: "rule", title: "padrao", path: "SKILL.md", line: 3 };
    const initial = comprehensionView({ source: sourceView({ relations: [relation] }) });
    generate.mockResolvedValue(requestView());
    viewQuery.mockResolvedValue(comprehensionView({ state: "generating", request: requestView() }));
    render(panel(initial));
    expect(screen.getByRole("region", { name: "Fonte" }).textContent).toContain("Depois leia o diff.");
    expect(screen.getByRole("list", { name: "Cita" }).textContent).toBe("padraoSKILL.md:3");
    await userEvent.setup().click(actions().getByRole("button", { name: "Gerar" }));
    expect(generate).toHaveBeenCalledExactlyOnceWith({ projectId: "p1", sourceType: "project-guide", ref: "item-1" });
    expect(actions().getByText("Em geração").textContent).toBe("Em geração");
    expect(actions().queryByRole("button", { name: "Gerar" })).toBeNull();
  });

  it("V-11b offers Cancelar only while queued and warns about a stopped service", async () => {
    vi.mocked(trpc.comprehension.cancel.mutate).mockResolvedValue(requestView({ state: "cancelled" }));
    viewQuery.mockResolvedValue(comprehensionView());
    const queued = render(panel(comprehensionView({ state: "generating", request: requestView({ stalledMachine: "notebook" }) })));
    expect(screen.getByText("O serviço de agentes da máquina notebook pode estar parado").tagName).toBe("P");
    await userEvent.setup().click(actions().getByRole("button", { name: "Cancelar" }));
    expect(trpc.comprehension.cancel.mutate).toHaveBeenCalledWith({ projectId: "p1", sourceType: "project-guide", ref: "item-1", requestId: "request-1" });
    queued.unmount();
    render(panel(comprehensionView({ state: "generating", request: requestView({ state: "running" }) })));
    expect(actions().queryByRole("button")).toBeNull();
  });

  it("V-11c explains each of the eight failures and offers Tentar de novo", () => {
    const reasons = ["agent_unavailable", "usage_limit", "timeout", "invalid_output", "low_fidelity", "provider_failed", "interrupted", "image_missing"] as const;
    expect(new Set(reasons.map((reason) => FAILURE_TEXT[reason])).size).toBe(8);
    for (const reason of reasons) {
      const view = render(panel(comprehensionView({ state: "failed", request: requestView({ state: "failed", reason }) })));
      expect(actions().getByRole("alert").textContent).toBe(FAILURE_TEXT[reason]);
      expect(actions().getByRole("button", { name: "Tentar de novo" }).textContent).toBe("Tentar de novo");
      view.unmount();
    }
    expect(FAILURE_TEXT.low_fidelity).toBe("A análise não ficou fiel à fonte");
  });

  it("V-11d keeps the previous experience when the source changed, also after a failed update", () => {
    const changed = comprehensionView({ state: "outdated", experience: experienceView({ outdated: true }) });
    const view = render(panel(changed));
    expect(actions().getByText("A fonte mudou").textContent).toBe("A fonte mudou");
    expect(actions().getByRole("button", { name: "Atualizar" }).textContent).toBe("Atualizar");
    expect(experience().getByRole("heading", { name: "Resumo" }).textContent).toBe("Resumo");
    view.unmount();
    render(panel({ ...changed, request: requestView({ state: "failed", reason: "usage_limit" }) }));
    expect(experience().getByRole("heading", { name: "Resumo" }).textContent).toBe("Resumo");
    expect(actions().getByRole("alert").textContent).toBe("O limite de uso da assinatura acabou.");
    expect(actions().getByRole("button", { name: "Tentar de novo" }).textContent).toBe("Tentar de novo");
  });

  it("V-11e offers Gerar de novo for an experience of an older version", () => {
    render(panel(comprehensionView({ state: "ready", experience: experienceView({ readable: false, content: null, report: null }) })));
    expect(actions().getByText("Gerada em uma versão anterior do Skill Human").tagName).toBe("P");
    expect(actions().getByRole("button", { name: "Gerar de novo" }).textContent).toBe("Gerar de novo");
    expect(screen.queryByRole("region", { name: "Experiência" })).toBeNull();
  });

  it("V-11f asks again every three seconds only while there is an active request", async () => {
    vi.useFakeTimers();
    viewQuery.mockResolvedValueOnce(comprehensionView({ state: "generating", request: requestView({ state: "running" }) })).mockResolvedValue(comprehensionView({ state: "ready", experience: experienceView() }));
    render(panel(comprehensionView({ state: "generating", request: requestView() })));
    await act(() => vi.advanceTimersByTimeAsync(2_999));
    expect(viewQuery).toHaveBeenCalledTimes(0);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(viewQuery).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    expect(viewQuery).toHaveBeenCalledTimes(2);
    await act(() => vi.advanceTimersByTimeAsync(9_000));
    expect(viewQuery).toHaveBeenCalledTimes(2);
  });

  it("V-11f ignores a late answer of the item that was open before", async () => {
    vi.useFakeTimers();
    const late = deferred<ReturnType<typeof comprehensionView>>();
    viewQuery.mockReturnValueOnce(late.promise as never).mockResolvedValue(comprehensionView({ source: sourceView({ files: [{ path: "B.md", text: "texto do item B" }] }) }));
    const view = render(panel(comprehensionView({ state: "generating", request: requestView() })));
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    view.rerender(panel(null as never, "item-2"));
    await act(() => vi.advanceTimersByTimeAsync(1));
    await act(async () => late.resolve(comprehensionView({ state: "ready", experience: experienceView() })));
    expect(screen.getByRole("region", { name: "Fonte" }).textContent).toContain("texto do item B");
    expect(screen.queryByRole("region", { name: "Experiência" })).toBeNull();
  });
});
