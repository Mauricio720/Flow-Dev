import { trpc } from "@/lib/trpc/client";
import type { TransferInput } from "./machineContract";
import type { TerminalScope } from "./terminalContract";

export function fetchTransferPreview(scope: TerminalScope) {
  return trpc.tasks.machine.preview.query(scope);
}

export function transferWork(input: TransferInput) {
  return trpc.tasks.machine.transfer.mutate(input);
}
