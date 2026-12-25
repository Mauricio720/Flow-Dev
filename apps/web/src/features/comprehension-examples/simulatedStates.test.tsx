import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { comprehensionExample } from "@/test/comprehensionExample";
import { SimulatedStates } from "./components/SimulatedStates";

const show = () => render(<SimulatedStates example={comprehensionExample()} />);
const state = (name: string) => within(screen.getByRole("article", { name }));

describe("estados simulados", () => {
  it.each([
    ["Imagem pendente", "Em preparação"],
    ["Imagem com erro", "O agente não entregou a imagem."],
    ["Leitura parcial", "Leitura parcial: as afirmações conferidas, sem a explicação montada."],
    ["Versão anterior", "Gerada na versão anterior"],
  ])("MC V-10l identifica %s e mostra o aviso do produto", (name, notice) => {
    show();
    expect(state(name).getByText("Estado simulado")).toBeDefined();
    expect(state(name).getByText(notice)).toBeDefined();
  });
});
