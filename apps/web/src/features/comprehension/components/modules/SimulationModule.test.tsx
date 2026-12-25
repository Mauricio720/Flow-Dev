import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { layeredMap, reviewJourney } from "@/test/comprehensionModules";
import { webSimulation } from "@/test/comprehensionSimulation";
import { contentV2, section, sectionsProps } from "@/test/comprehensionV2";
import { ExperienceSections } from "../ExperienceSections";

const check = (name: string) => userEvent.click(screen.getByRole("checkbox", { name }));
const result = () => within(screen.getByRole("region", { name: "Consequência" }));
const titles = () => [...screen.getByRole("region", { name: "Consequência" }).querySelectorAll("[data-outcome] > p:first-child")].map((item) => item.textContent);
const highlighted = () => [...document.querySelectorAll("button[data-result]")].map((button) => button.querySelector("span")!.textContent);
const show = (simulation = webSimulation()) => render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [layeredMap(), simulation])]))} />);

afterEach(() => vi.unstubAllGlobals());

describe("simulação", () => {
  it("MC V-08g mostra o resultado, a regra que decidiu e o que entrou e saiu", async () => {
    const conditions = [{ id: "alteracao", label: "O que vou alterar", multiple: false, options: [{ id: "frontend", label: "frontend" }, { id: "trpc", label: "cliente tRPC" }] }];
    show(webSimulation({ match: "first", conditions }));
    expect(screen.getByText("Nada é executado")).toBeDefined();
    expect(titles()).toEqual(["Leia o AGENTS.md do web"]);
    expect(result().getByText("Regra: O que vou alterar: frontend")).toBeDefined();
    await userEvent.click(screen.getByRole("radio", { name: "cliente tRPC" }));
    expect(titles()).toEqual(["Leia a skill de tRPC"]);
    expect(result().getByText("Entrou: Leia a skill de tRPC")).toBeDefined();
    expect(result().getByText("Saiu: Leia o AGENTS.md do web")).toBeDefined();
    expect(screen.getByText("Nada é executado")).toBeDefined();
  });

  it("MC V-08h reúne os resultados das duas regras e tira só o da opção desmarcada", async () => {
    show();
    await check("frontend");
    await check("cliente tRPC");
    expect(titles()).toEqual(["Leia o AGENTS.md do web", "Leia a skill de tRPC"]);
    expect(result().getByText("Regra: O que vou alterar: frontend")).toBeDefined();
    expect(result().getByText("Regra: O que vou alterar: cliente tRPC")).toBeDefined();
    await check("frontend");
    expect(titles()).toEqual(["Leia a skill de tRPC"]);
  });

  it("MC V-08i destaca no mapa da seção os nós do resultado e acompanha a escolha", async () => {
    show();
    expect(highlighted()).toEqual([]);
    await check("frontend");
    expect(highlighted()).toEqual(["Rota"]);
    await check("cliente tRPC");
    expect(highlighted()).toEqual(["Rota", "Serviço"]);
    await check("frontend");
    expect(highlighted()).toEqual(["Serviço"]);
  });

  it("MC V-08j diz que a fonte não especifica o caso, sem destacar nó", async () => {
    show();
    await check("documentos");
    expect(result().getByText("A fonte não especifica este caso")).toBeDefined();
    expect(highlighted()).toEqual([]);
  });

  it("MC V-08j mostra o resultado padrão quando a fonte o define", () => {
    show(webSimulation({ fallback: { title: "Siga a raiz", detail: "Só a raiz vale.", highlights: ["banco"], unitIds: ["u1"] } }));
    expect(titles()).toEqual(["Siga a raiz"]);
    expect(result().getByText("Resultado padrão")).toBeDefined();
    expect(highlighted()).toEqual(["Banco"]);
  });

  it("MC V-08k percorre mapa, jornada e simulação só pelo teclado, sem rede", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const conditions = [{ id: "alteracao", label: "O que vou alterar", multiple: false, options: [{ id: "frontend", label: "frontend" }, { id: "trpc", label: "cliente tRPC" }] }];
    render(<ExperienceSections {...sectionsProps(contentV2([section("s1", [layeredMap(), reviewJourney(), webSimulation({ match: "first", conditions })])]))} />);
    const tabTo = async (target: HTMLElement) => {
      for (let steps = 0; steps < 80 && document.activeElement !== target; steps += 1) await userEvent.tab();
      expect(document.activeElement).toBe(target);
    };
    await tabTo([...document.querySelectorAll<HTMLElement>("button[data-emphasis]")].find((button) => button.textContent === "Serviço")!);
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("Aplica as regras.")).toBeDefined();
    await tabTo(screen.getByRole("button", { name: "Conferir o diff" }));
    await userEvent.keyboard(" ");
    expect(within(screen.getByRole("list", { name: "Entradas" })).getByRole("listitem").textContent).toBe("diff");
    await tabTo(screen.getByRole("radio", { name: "frontend" }));
    await userEvent.keyboard("{ArrowDown}");
    expect(titles()).toEqual(["Leia a skill de tRPC"]);
    expect(highlighted()).toEqual(["Serviço"]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
