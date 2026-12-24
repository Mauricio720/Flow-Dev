import type { RouterInputs, RouterOutputs } from "@flow-dev/api";

export type MachineView = RouterOutputs["assignedIssues"]["byTask"]["machine"];
export type TransferPreview = RouterOutputs["tasks"]["machine"]["preview"];
export type TransferInput = RouterInputs["tasks"]["machine"]["transfer"];
export type TransferBlocker = TransferPreview["blockers"][number];
export type TransferConfirmation = "force" | "withoutRemote";
export type TransferFailure = { reason: string | null; message: string };
