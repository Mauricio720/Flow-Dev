import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { P, T } from "@/test/tasks";
import { WorkMachineNotice } from "@/features/issues/assigned-work/components/WorkMachineNotice";
import type { TransferPreview } from "@/features/issues/assigned-work/machineContract";

export const TRANSFER_SCOPE = { projectId: P, taskId: T };
export const previewGet = vi.mocked(trpc.tasks.machine.preview.query);
export const transferMutate = vi.mocked(trpc.tasks.machine.transfer.mutate);
export const confirmButton = () => screen.getByRole("button", { name: "Trazer o trabalho" }) as HTMLButtonElement;
export const box = (name: string) => screen.getByRole("checkbox", { name });

export function refusalOf(reason: string, message: string) {
  return Object.assign(new Error(message), { data: { reason } });
}

export function previewOf(patch: Partial<TransferPreview> = {}): TransferPreview {
  const owner = { name: "casa", online: true, lastSeenAt: "2026-12-24T13:30:00.000Z" };
  const branch = { name: "flow/issue-42", remote: "found" as const, reason: null, localExists: false };
  return { owner, destination: { name: "notebook", checkoutReady: true }, blockers: [], forceable: false, branch, notices: [], version: 3, ...patch };
}

export async function openTransfer(preview?: TransferPreview, input: "pointer" | "keyboard" = "pointer", refresh = async () => undefined as void) {
  if (preview) previewGet.mockResolvedValue(preview);
  if (!transferMutate.getMockImplementation()) transferMutate.mockResolvedValue({ state: "here", name: "notebook", version: 4, transferable: false });
  render(<WorkMachineNotice machine={{ state: "other", name: "casa", version: 3, transferable: true }} scope={TRANSFER_SCOPE} refresh={refresh} />);
  const trigger = screen.getByRole("button", { name: "Trazer para esta máquina" });
  if (input === "pointer") await userEvent.click(trigger);
  if (input === "keyboard") await userEvent.tab();
  if (input === "keyboard") await userEvent.keyboard("{Enter}");
  await act(async () => undefined);
  return trigger;
}
