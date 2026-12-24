import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TRANSFER_SCOPE, confirmButton, openTransfer, previewGet, previewOf, refusalOf, transferMutate } from "@/test/machine";

describe("WorkTransferDialog refusals", () => {
  it("V-11i shows the shortcut to the settings when this machine has no project folder", async () => {
    await openTransfer(previewOf({ destination: { name: "notebook", checkoutReady: false } }));
    expect(screen.getByRole("link", { name: "Configurar a pasta nas Configurações" }).getAttribute("href")).toBe(`/projects/${TRANSFER_SCOPE.projectId}/settings`);
    expect(confirmButton().disabled).toBe(true);
  });

  it("V-11i shows the reason when GitHub cannot be reached before confirming", async () => {
    await openTransfer(previewOf({ branch: { name: "flow/issue-42", remote: "unavailable", reason: "sem rede", localExists: false } }));
    expect(screen.getByText("Não foi possível consultar a branch no GitHub: sem rede.")).toBeInstanceOf(HTMLElement);
  });

  it.each([
    ["machine_branch_diverged", "A pasta /work/shop/flow-issue-42 não pode ser atualizada: ela divergiu do GitHub ou tem mudanças sem commit."],
    ["machine_remote_unavailable", "Não foi possível consultar a branch no GitHub: tempo esgotado."],
  ])("V-11i shows the %s refusal and keeps the dialog open", async (reason, message) => {
    transferMutate.mockRejectedValue(refusalOf(reason, message));
    await openTransfer(previewOf());
    await userEvent.click(confirmButton());
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("V-11i offers the settings shortcut when the folder is refused at transfer time", async () => {
    transferMutate.mockRejectedValue(refusalOf("checkout_invalid", "A pasta vinculada não é mais um clone válido."));
    await openTransfer(previewOf());
    await userEvent.click(confirmButton());
    expect(screen.getByRole("link", { name: "Configurar a pasta nas Configurações" })).toBeInstanceOf(HTMLAnchorElement);
  });

  it("V-11i shows the current owner and reads the work again when it changed", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    transferMutate.mockRejectedValue(refusalOf("machine_changed", "O trabalho agora está em estudio. Confira e tente de novo."));
    await openTransfer(previewOf(), "pointer", refresh);
    previewGet.mockResolvedValue(previewOf({ owner: { name: "estudio", online: true, lastSeenAt: null }, version: 4 }));
    await userEvent.click(confirmButton());
    expect(screen.getByRole("alert").textContent).toBe("O trabalho agora está em estudio. Confira e tente de novo.");
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.getByRole("listitem").textContent).toBe("Alterações sem commit ou sem push em estudio não serão trazidas.");
  });
});
