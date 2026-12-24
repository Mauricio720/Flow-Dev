"use client";

import { useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { useWorkTransfer } from "../hooks/useWorkTransfer";
import type { TransferConfirmation, TransferPreview } from "../machineContract";
import { TRANSFER_CANCEL_LABEL, TRANSFER_CHECKING_NOTE, TRANSFER_CONFIRM_LABEL, TRANSFER_DIALOG_TITLE, TRANSFER_SENDING_LABEL, TRANSFER_SENDING_NOTE, WITHOUT_REMOTE_CONFIRMATION, forceConfirmation } from "../machineCopy";
import { canConfirmTransfer, requiredConfirmations } from "../machineModel";
import type { TerminalScope } from "../terminalContract";
import { StartFormDialog } from "./StartFormDialog";
import { SettingsShortcut, WorkTransferNotices } from "./WorkTransferNotices";

const CHECKOUT_REFUSALS = ["checkout_missing", "checkout_invalid"];

type Props = { scope: TerminalScope; trigger: RefObject<HTMLButtonElement | null>; refresh: () => Promise<void>; onClose: () => void };
type BodyProps = { transfer: ReturnType<typeof useWorkTransfer>; projectId: string; onCancel: () => void };
type ConfirmationsProps = { preview: TransferPreview; accepted: TransferConfirmation[]; onChange: (accepted: TransferConfirmation[]) => void };

function Confirmations({ preview, accepted, onChange }: ConfirmationsProps) {
  const labels = { force: forceConfirmation(preview.owner.name), withoutRemote: WITHOUT_REMOTE_CONFIRMATION };
  const toggle = (confirmation: TransferConfirmation, checked: boolean) => onChange(checked ? [...accepted, confirmation] : accepted.filter((item) => item !== confirmation));
  return requiredConfirmations(preview).map((confirmation) => (
    <label key={confirmation} className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-0.5 size-4" checked={accepted.includes(confirmation)} onChange={(event) => toggle(confirmation, event.target.checked)} />
      {labels[confirmation]}
    </label>
  ));
}

function TransferBody({ transfer, projectId, onCancel }: BodyProps) {
  const [accepted, setAccepted] = useState<TransferConfirmation[]>([]);
  const { preview, failure, sending } = transfer;
  const ready = preview !== null && canConfirmTransfer(preview, accepted) && !sending;
  return (
    <>
      {!preview && !failure && <p role="status" className="text-sm text-ink-2">{TRANSFER_CHECKING_NOTE}</p>}
      {preview && <WorkTransferNotices preview={preview} projectId={projectId} />}
      {preview && <Confirmations preview={preview} accepted={accepted} onChange={setAccepted} />}
      {sending && <p role="status" className="text-sm text-ink-2">{TRANSFER_SENDING_NOTE}</p>}
      {failure && <p role="alert" className="text-sm text-destructive [overflow-wrap:anywhere]">{failure.message}</p>}
      {failure?.reason && CHECKOUT_REFUSALS.includes(failure.reason) && <SettingsShortcut projectId={projectId} />}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={sending} onClick={onCancel}>{TRANSFER_CANCEL_LABEL}</Button>
        <Button type="button" disabled={!ready} onClick={() => void transfer.transfer()}>{sending ? TRANSFER_SENDING_LABEL : TRANSFER_CONFIRM_LABEL}</Button>
      </div>
    </>
  );
}

export function WorkTransferDialog({ scope, trigger, refresh, onClose }: Props) {
  const transfer = useWorkTransfer(scope, refresh);
  return (
    <StartFormDialog title={TRANSFER_DIALOG_TITLE} trigger={trigger} busy={transfer.sending} onClose={onClose}>
      {(close) => <TransferBody transfer={transfer} projectId={scope.projectId} onCancel={close} />}
    </StartFormDialog>
  );
}
