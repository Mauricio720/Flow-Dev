import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { awaitingSessionBar } from "../stageBarCopy";
import type { StageTab } from "../stageTabs";
import { BarAction } from "./BarAction";
import { StageTabs } from "./StageTabs";

const PLANNING_FRAME_TAB: StageTab = {
  id: "planning",
  label: "Planejamento",
  state: "current",
  panel: <p>Corpo do planejamento</p>,
  bar: {
    headline: "Planejamento em análise",
    detail: <span>Detalhe da barra</span>,
    primary: <button type="button">Ação principal</button>,
    secondary: <button type="button">Ação secundária</button>,
  },
};

const OTHER_TAB: StageTab = { id: "tasks", label: "Tarefas", state: "pending", panel: <p>Corpo das tarefas</p>, bar: { headline: "Nenhuma tarefa gerada ainda." } };

describe("StageBar inside StageTabs", () => {
  it("V-15a draws a region with the live headline and the actions in the same fixed area as the tab list", () => {
    render(<StageTabs tabs={[PLANNING_FRAME_TAB, OTHER_TAB]} current="planning" canAct />);
    const region = screen.getByRole("region", { name: "Estado e ações da etapa" });
    const headline = within(region).getByText("Planejamento em análise");
    expect(headline.getAttribute("aria-live")).toBe("polite");
    expect(within(region).getByText("Detalhe da barra")).toBeDefined();
    expect(within(region).getByRole("button", { name: "Ação principal" })).toBeDefined();
    expect(within(region).getByRole("button", { name: "Ação secundária" })).toBeDefined();
    const fixedArea = screen.getByTestId("stage-fixed-area");
    expect(fixedArea.contains(region)).toBe(true);
    expect(fixedArea.contains(screen.getByRole("tablist", { name: "Etapas do trabalho" }))).toBe(true);
  });

  it("shows the bar of the selected tab only", () => {
    render(<StageTabs tabs={[PLANNING_FRAME_TAB, OTHER_TAB]} current="tasks" canAct />);
    const region = screen.getByRole("region", { name: "Estado e ações da etapa" });
    expect(within(region).getByText("Nenhuma tarefa gerada ainda.")).toBeDefined();
    expect(screen.queryByText("Planejamento em análise")).toBeNull();
  });

  it("names the stage in text beside its color in the tab and in the bar", () => {
    render(<StageTabs tabs={[PLANNING_FRAME_TAB, OTHER_TAB]} current="planning" canAct />);
    expect(within(screen.getByRole("region", { name: "Estado e ações da etapa" })).getByText("Planejamento")).toBeDefined();
    expect(screen.getByRole("tab", { name: /Planejamento.*Em andamento/ })).toBeDefined();
    expect(screen.getByRole("tab", { name: /Tarefas.*Pendente/ })).toBeDefined();
  });
});

describe("BarAction", () => {
  it("keeps an action without a reason enabled", () => {
    render(<BarAction>Iniciar sessão</BarAction>);
    expect(screen.getByRole("button", { name: "Iniciar sessão" }).hasAttribute("disabled")).toBe(false);
  });

  it("V-15b keeps a blocked action disabled with the reason as visible text", () => {
    render(<BarAction disabledReason="Escolha onde trabalhar antes de iniciar">Iniciar sessão</BarAction>);
    const button = screen.getByRole("button", { name: "Iniciar sessão" });
    const reason = screen.getByText("Escolha onde trabalhar antes de iniciar");
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(button.getAttribute("aria-describedby")).toBe(reason.id);
  });
});

describe("awaitingSessionBar", () => {
  it("V-15c names the operator in the headline for the person who operates and the reader variant otherwise", () => {
    expect(awaitingSessionBar(false).headline).toBe("Sessão aguardando sua resposta");
    expect(awaitingSessionBar(true).headline).toBe("Aguardando a pessoa operadora");
  });
});
