import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TRANSFER_SCOPE, box, confirmButton, openTransfer, previewGet, previewOf, transferMutate } from "@/test/machine";
import { formatMoment } from "@/lib/tasks/formatMoment";

const UNCOMMITTED = "Alterações sem commit ou sem push em casa não serão trazidas.";
const SITUATIONAL = ["A sessão interrompida será encerrada.", "Este trabalho passará a usar uma worktree.", "A conta de IA de outra máquina voltará ao login padrão."];
const SESSION = { kind: "session" as const, label: "uma sessão rodando" };
const LAST_SEEN = "2026-12-24T13:30:00.000Z";
const SILENT = { name: "casa", online: false, lastSeenAt: LAST_SEEN };

describe("WorkTransferDialog", () => {
  it("V-11e warns before confirming that uncommitted and unpushed changes stay behind", async () => {
    await openTransfer(previewOf());
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([UNCOMMITTED]);
    expect(transferMutate).not.toHaveBeenCalled();
  });

  it.each([["interrupted_sessions", 0], ["switches_to_worktree", 1], ["accounts_reset", 2]] as const)("V-11e adds the %s warning only when it applies", async (notice, index) => {
    await openTransfer(previewOf({ notices: [notice] }));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([UNCOMMITTED, SITUATIONAL[index]]);
  });

  it("V-11e sends the plain transfer with the previewed version", async () => {
    await openTransfer(previewOf());
    await userEvent.click(confirmButton());
    expect(transferMutate).toHaveBeenCalledExactlyOnceWith({ ...TRANSFER_SCOPE, version: 3, force: false, withoutRemote: false });
  });

  it("V-11f asks for a second confirmation when the branch is not on GitHub", async () => {
    await openTransfer(previewOf({ branch: { name: "flow/issue-42", remote: "missing", reason: null, localExists: false } }));
    expect(screen.getByText(/A branch flow\/issue-42 não está no GitHub\./)).toBeInstanceOf(HTMLElement);
    expect(confirmButton().disabled).toBe(true);
    await userEvent.click(box("Trazer sem a branch do GitHub"));
    await userEvent.click(confirmButton());
    expect(transferMutate).toHaveBeenCalledExactlyOnceWith({ ...TRANSFER_SCOPE, version: 3, force: false, withoutRemote: true });
  });

  it("V-11g names the silent owner and its last signal and forces only after its own confirmation", async () => {
    await openTransfer(previewOf({ owner: SILENT, blockers: [SESSION], forceable: true }));
    expect(screen.getByText(`casa está sem sinal desde ${formatMoment(LAST_SEEN)}. Se ela ainda estiver ligada e sem rede, o agente pode continuar alterando arquivos lá até reconectar.`)).toBeInstanceOf(HTMLElement);
    expect(confirmButton().disabled).toBe(true);
    await userEvent.click(box("Trazer mesmo com casa sem sinal"));
    await userEvent.click(confirmButton());
    expect(transferMutate).toHaveBeenCalledExactlyOnceWith({ ...TRANSFER_SCOPE, version: 3, force: true, withoutRemote: false });
  });

  it("V-11h blocks the confirmation while the owner with signal has an open session", async () => {
    await openTransfer(previewOf({ blockers: [SESSION] }));
    expect(screen.getByText("Há uma sessão aberta em casa. Encerre-a antes de trazer o trabalho.")).toBeInstanceOf(HTMLElement);
    expect(screen.getByText("Se casa estiver desligada, a troca é liberada depois de 2 min sem sinal.")).toBeInstanceOf(HTMLElement);
    expect(confirmButton().disabled).toBe(true);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("shows progress and ignores a second submit while the branch is fetched", async () => {
    transferMutate.mockReturnValue(new Promise(() => undefined) as never);
    await openTransfer(previewOf());
    await userEvent.click(confirmButton());
    await userEvent.click(screen.getByRole("button", { name: "Trazendo o trabalho…" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("status").textContent).toBe("Buscando a branch no GitHub. Pode levar até um minuto.");
    expect(transferMutate).toHaveBeenCalledOnce();
    expect(screen.getByRole("dialog")).toBeInstanceOf(HTMLElement);
  });

  it("V-11k opens, confirms and cancels with the keyboard only, returning the focus to the button", async () => {
    previewGet.mockResolvedValue(previewOf({ branch: { name: "flow/issue-42", remote: "missing", reason: null, localExists: true } }));
    const trigger = await openTransfer(undefined, "keyboard");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Trazer o trabalho para esta máquina" }));
    await userEvent.tab();
    await userEvent.keyboard(" ");
    expect(confirmButton().disabled).toBe(false);
    await userEvent.keyboard("{Escape}");
    await act(async () => void await new Promise(requestAnimationFrame));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("V-11k confirms with the keyboard only", async () => {
    previewGet.mockResolvedValue(previewOf({ branch: { name: "flow/issue-42", remote: "missing", reason: null, localExists: true } }));
    await openTransfer(undefined, "keyboard");
    await userEvent.tab();
    await userEvent.keyboard(" ");
    await userEvent.tab();
    await userEvent.tab();
    expect(document.activeElement).toBe(confirmButton());
    await userEvent.keyboard("{Enter}");
    expect(transferMutate).toHaveBeenCalledExactlyOnceWith({ ...TRANSFER_SCOPE, version: 3, force: false, withoutRemote: true });
  });
});
