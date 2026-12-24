"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { MachineView } from "../machineContract";
import { MACHINE_NOTICE_LABEL, TRANSFER_ACTION_LABEL, otherMachineNotice } from "../machineCopy";
import { workElsewhere } from "../machineModel";
import type { TerminalScope } from "../terminalContract";
import { WorkTransferDialog } from "./WorkTransferDialog";

type Props = { machine: MachineView; scope: TerminalScope; refresh: () => Promise<void> };

export function WorkMachineNotice({ machine, scope, refresh }: Props) {
  const [transferring, setTransferring] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!workElsewhere(machine)) return null;
  return (
    <>
      <section aria-label={MACHINE_NOTICE_LABEL} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink-2">
        <p>{otherMachineNotice(machine.name ?? "")}</p>
        {machine.transferable && <Button ref={trigger} type="button" variant="outline" size="sm" onClick={() => setTransferring(true)}>{TRANSFER_ACTION_LABEL}</Button>}
      </section>
      {transferring && <WorkTransferDialog scope={scope} trigger={trigger} refresh={refresh} onClose={() => setTransferring(false)} />}
    </>
  );
}
