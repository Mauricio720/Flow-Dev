import type { WorkMachineRecord } from "../../database/dao/workMachineDao";
import { machineName } from "./machineName";

export type MachineView = { state: "none" | "here" | "other"; name: string | null; version: number; transferable: boolean };

export function machineView(owner: WorkMachineRecord | null, hostId: string, viewerCanOperate: boolean, worktreeRemoved: boolean): MachineView {
  if (!owner) return { state: "none", name: null, version: 0, transferable: false };
  const here = owner.hostId === hostId;
  return { state: here ? "here" : "other", name: machineName(owner.hostId, here ? undefined : hostId), version: owner.version, transferable: !here && viewerCanOperate && !worktreeRemoved };
}
