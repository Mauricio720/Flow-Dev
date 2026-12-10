import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { manualTestViewOf, readyOf } from "@/test/manualTest";
import { BAR, BUTTON, OPENED_MESSAGE, barButton, manualTestGet, mountManualTestTab, openMutate, openedOf } from "@/test/manualTestTab";
import type { ManualTestOpened } from "../manualTestContract";

const FOLDER_MISSING = "A pasta do trabalho não existe mais nesta máquina.";

beforeEach(() => {
  openMutate.mockReset();
  manualTestGet.mockReset();
});

describe("ManualTestOpenAction", () => {
  it("V-10a gives the reader the steps but no button", async () => {
    await mountManualTestTab(manualTestViewOf(), true);
    expect(screen.queryByRole("button", BUTTON)).toBeNull();
    expect(screen.getByRole("list", { name: "Passos de preparo" }).textContent).toBe("pnpm installpnpm db:migratepnpm dev");
    expect(screen.queryByText(FOLDER_MISSING)).toBeNull();
  });

  it("V-10b puts the button in the bar, disabled with the folder message", async () => {
    await mountManualTestTab(manualTestViewOf({ folderAvailable: false }));
    expect(barButton().disabled).toBe(true);
    expect(within(screen.getByRole("region", BAR)).getByText(FOLDER_MISSING)).toBeTruthy();
  });

  it("V-10c tells there are no automatic steps and keeps the button enabled", async () => {
    openMutate.mockResolvedValue(openedOf({ steps: [], url: null }));
    await mountManualTestTab(manualTestViewOf({ ready: readyOf({ prepare: null }) }));
    expect(screen.getByText("As instruções não trouxeram passos de preparo automáticos.")).toBeTruthy();
    expect(barButton().disabled).toBe(false);
    await userEvent.click(barButton());
    expect(openMutate).toHaveBeenCalled();
    expect(await screen.findByText("Terminal aberto.")).toBeTruthy();
  });

  it("V-10d disables the button until the answer and allows another call after it (B-03)", async () => {
    let answer: (value: ManualTestOpened) => void = () => undefined;
    openMutate.mockReturnValueOnce(new Promise<ManualTestOpened>((resolve) => { answer = resolve; }));
    await mountManualTestTab();
    await userEvent.click(barButton());
    expect(barButton().getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(barButton());
    expect(openMutate).toHaveBeenCalledTimes(1);
    answer(openedOf());
    expect(await screen.findByText(OPENED_MESSAGE)).toBeTruthy();
    expect(barButton().disabled).toBe(false);
    openMutate.mockResolvedValueOnce(openedOf());
    await userEvent.click(barButton());
    expect(openMutate).toHaveBeenCalledTimes(2);
  });

  it("V-10e shows the steps returned by the server and its notices (B-04, B-06)", async () => {
    openMutate.mockResolvedValue(openedOf({ steps: ["pnpm install", "pnpm dev:v2"], notices: ["O VS Code não foi encontrado."] }));
    await mountManualTestTab();
    await userEvent.click(barButton());
    expect(await screen.findByText("O VS Code não foi encontrado.")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Passos de preparo" }).textContent).toBe("pnpm installpnpm dev:v2");
    expect(screen.getByText(OPENED_MESSAGE)).toBeTruthy();
  });

  it("keeps the button in the bar on the Produção sub-tab", async () => {
    await mountManualTestTab();
    await userEvent.click(screen.getByRole("tab", { name: "Produção" }));
    expect(barButton()).toBeTruthy();
  });

  it("shows the server message in the bar when the open is refused and a generic one otherwise", async () => {
    const refused = Object.assign(new Error("Não foi possível abrir um terminal nesta máquina."), { data: { code: "PRECONDITION_FAILED" } });
    openMutate.mockRejectedValueOnce(refused).mockRejectedValueOnce(new Error("boom"));
    await mountManualTestTab();
    await userEvent.click(barButton());
    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível abrir um terminal nesta máquina.");
    await userEvent.click(barButton());
    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível abrir o projeto para testar agora. Tente de novo.");
  });
});
