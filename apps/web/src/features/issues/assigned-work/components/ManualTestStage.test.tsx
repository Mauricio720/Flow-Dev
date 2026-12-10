import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { failedOf, generatingOf, manualTestViewOf, READY_WHEN } from "@/test/manualTest";
import { useManualTestOpen } from "../hooks/useManualTestOpen";
import { manualTestSubTabs } from "./ManualTestStage";
import { StageSubTabs } from "./StageSubTabs";
import type { ManualTestView } from "../manualTestContract";

const scope = { projectId: "00000000-0000-4000-8000-000000000001", taskId: "00000000-0000-4000-8000-000000000002" };
function Subject({ view }: { view: ManualTestView }) {
  const openState = useManualTestOpen(scope);
  return <StageSubTabs {...manualTestSubTabs({ view, openState })} />;
}

const mount = (view: ManualTestView) => render(<Subject view={view} />);

describe("ManualTestStage", () => {
  it("V-09b says the instructions are not ready while generating without a previous version", () => {
    mount(generatingOf({ ready: null }));
    expect(screen.getByText("As instruções ainda não estão prontas.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Preparar" })).toBeNull();
  });

  it("V-09d shows the previous version with the regeneration notice", () => {
    mount(generatingOf());
    expect(screen.getByText("Gerando uma nova versão das instruções")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Como testar" })).toBeTruthy();
  });

  it("V-09e shows the previous version with the failure reason and its date", () => {
    mount(failedOf("Sessão interrompida", {}));
    expect(screen.getByText(`A última geração falhou: Sessão interrompida. Mostrando a versão de ${READY_WHEN}.`)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "O que testar" })).toBeTruthy();
  });

  it("V-09f tells when the next generation happens after a failure without a version", () => {
    mount(failedOf("A sessão terminou sem as instruções.", { ready: null }));
    expect(screen.getByText("A geração falhou: A sessão terminou sem as instruções. As instruções serão geradas de novo depois da próxima correção na Revisão ou no QA, ou quando a execução for concluída de novo.")).toBeTruthy();
  });

  it("V-09g opens Teste local with the three sections and Produção with the four parts", async () => {
    mount(manualTestViewOf());
    expect(screen.getByRole("tab", { name: "Teste local" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual(["Preparar", "O que testar", "Como testar"]);
    expect(screen.getByRole("list", { name: "Passos de preparo" }).textContent).toBe("pnpm installpnpm db:migratepnpm dev");
    await userEvent.click(screen.getByRole("tab", { name: "Produção" }));
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual(["Variáveis de ambiente", "Migrations", "Pacotes", "Outros"]);
    expect(screen.getByText("RESEND_API_KEY").tagName).toBe("CODE");
    expect(screen.getByText("Nada")).toBeTruthy();
  });

  it("V-09g writes Nada in a section missing from the content", async () => {
    mount(manualTestViewOf({ ready: { ...manualTestViewOf().ready!, content: "## Preparar\n## O que testar\n## Como testar\n## Produção" } }));
    await userEvent.click(screen.getByRole("tab", { name: "Produção" }));
    expect(screen.getAllByText("Nada")).toHaveLength(4);
  });
});
