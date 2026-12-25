import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { contentV2, moduleBase, reportV2, section } from "@/test/comprehensionV2";
import { comprehensionView, experienceView, requestView, SOURCE_TEXT, sourceView, summaryModule } from "@/test/comprehensionView";
import { ComprehensionPanel } from "./ComprehensionPanel";

const panel = (view: ReturnType<typeof comprehensionView>) => <ComprehensionPanel projectId="p1" sourceType="project-guide" sourceRef="item-1" initial={view} renderRelation={(relation) => <a href={`/itens/${relation.ref}`}>{relation.title}</a>} />;

describe("Fidelity and relations in the panel", () => {
  it("V-11j shows discarded claims, uncovered sections, unread references and missing elements", async () => {
    const report = reportV2({ discardedUnits: 2, missingRoles: ["limits"], unread: [{ path: "../fora.md", reason: "outside" as const }], uncovered: [{ path: "SKILL.md", heading: "Revisão", start: 0, end: 9 }] });
    render(panel(comprehensionView({ state: "ready", experience: experienceView({ report }) })));
    expect(screen.getByText("2 afirmações descartadas").tagName).toBe("P");
    expect(screen.getByRole("list", { name: "Referências não lidas" }).textContent).toBe("../fora.md: está fora do projeto");
    expect(screen.getByRole("list", { name: "Não encontrado" }).textContent).toBe("limites: A análise não encontrou isto na fonte");
    await userEvent.setup().click(within(screen.getByRole("list", { name: "Não coberto" })).getByRole("button", { name: "Revisão" }));
    expect(screen.getByRole("dialog").querySelector("mark")?.textContent).toBe(SOURCE_TEXT.slice(0, 9));
  });

  it("V-11j uses the singular for one discarded claim", () => {
    render(panel(comprehensionView({ state: "ready", experience: experienceView({ report: reportV2({ discardedUnits: 1 }) }) })));
    expect(screen.getByText("1 afirmação descartada").tagName).toBe("P");
  });

  it("explains when a skill reference stays outside the skill folder", () => {
    const report = reportV2({ unread: [{ path: "AGENTS.md", reason: "outside_skill" }] });
    render(panel(comprehensionView({ state: "ready", experience: experienceView({ report }) })));
    expect(screen.getByRole("list", { name: "Referências não lidas" }).textContent).toBe("AGENTS.md: está fora da pasta da skill");
  });

  it("V-11k lists both directions with the citing line, reachable by keyboard", async () => {
    const cites = { direction: "cites" as const, ref: "a", type: "rule", title: "padrao", path: "SKILL.md", line: 4 };
    const citedBy = { direction: "cited_by" as const, ref: "b", type: "instruction", title: "AGENTS.md", path: "AGENTS.md", line: 42 };
    render(panel(comprehensionView({ source: sourceView({ files: [], relations: [cites, citedBy] }) })));
    expect(screen.getByRole("list", { name: "Cita" }).textContent).toBe("padraoSKILL.md:4");
    expect(screen.getByRole("list", { name: "Citado por" }).textContent).toBe("AGENTS.mdAGENTS.md:42");
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "padrao" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "AGENTS.md" }));
  });

  it("V-11l reads the experience while illustrations are prepared and keeps the image when redoing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const illustration = { ...moduleBase("desenho", "Funil de achados"), type: "illustration" as const, key: "funil", purpose: "Mostrar como os achados viram veredito", scene: "Um funil com cartões", analogy: [] };
    const preparing = experienceView({ content: contentV2([section("s1", [summaryModule, illustration])]), illustrations: [{ key: "funil", imageId: null, altText: null, request: requestView({ kind: "illustration" }) }] });
    const ready = { key: "funil", imageId: "image-1", altText: "Um funil", request: null };
    const waiting = render(panel(comprehensionView({ state: "ready", experience: preparing })));
    expect(screen.getByRole("heading", { name: "Resumo" }).textContent).toBe("Resumo");
    expect(screen.getByRole("region", { name: "Experiência" }).textContent).toContain("Em preparação");
    waiting.unmount();
    vi.mocked(trpc.comprehension.redoIllustration.mutate).mockResolvedValue(requestView({ kind: "illustration" }));
    vi.mocked(trpc.comprehension.view.query).mockResolvedValue(comprehensionView({ state: "ready", experience: { ...preparing, illustrations: [{ ...ready, request: requestView({ kind: "illustration" }) }] } }));
    render(panel(comprehensionView({ state: "ready", experience: { ...preparing, illustrations: [ready] } })));
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(screen.getByRole("button", { name: "Gerar outra" }));
    await act(async () => undefined);
    expect(trpc.comprehension.redoIllustration.mutate).toHaveBeenCalledWith({ projectId: "p1", experienceId: "experience-1", key: "funil" });
    expect(screen.getByRole("img", { name: "Um funil" }).getAttribute("src")).toBe("/api/comprehension-images/image-1");
  });
});
