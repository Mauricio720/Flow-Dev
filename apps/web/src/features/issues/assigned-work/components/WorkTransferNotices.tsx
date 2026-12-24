"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { projectSettingsPath } from "@/lib/navigation/projectRoutes";
import type { TransferPreview } from "../machineContract";
import { CHECKOUT_PENDING_NOTE, SETTINGS_LINK_LABEL, missingBranchNotice, releaseNote, unavailableBranchNotice } from "../machineCopy";
import { activeWorkBlock, silentOwnerWarning, transferNotices } from "../machineModel";

const WARNING_CLASS = "rounded-lg border border-clarify/40 bg-clarify-wash px-3 py-2 text-clarify-ink";

export function SettingsShortcut({ projectId }: { projectId: string }) {
  return <Button asChild variant="outline" size="sm"><Link href={projectSettingsPath(projectId)}>{SETTINGS_LINK_LABEL}</Link></Button>;
}

function BranchNotice({ branch }: { branch: TransferPreview["branch"] }) {
  if (branch.remote === "missing") return <p className={WARNING_CLASS}>{missingBranchNotice(branch.name)}</p>;
  return branch.reason ? <p className={WARNING_CLASS}>{unavailableBranchNotice(branch.reason)}</p> : null;
}

export function WorkTransferNotices({ preview, projectId }: { preview: TransferPreview; projectId: string }) {
  const block = activeWorkBlock(preview);
  const warning = silentOwnerWarning(preview);
  return (
    <div className="space-y-3 text-sm text-ink-2">
      <ul className="list-disc space-y-1 pl-5">{transferNotices(preview).map((notice) => <li key={notice}>{notice}</li>)}</ul>
      <BranchNotice branch={preview.branch} />
      {warning && <p className={WARNING_CLASS}>{warning}</p>}
      {block && <div className={WARNING_CLASS}><p>{block}</p><p>{releaseNote(preview.owner.name)}</p></div>}
      {!preview.destination.checkoutReady && <div className="space-y-2"><p>{CHECKOUT_PENDING_NOTE}</p><SettingsShortcut projectId={projectId} /></div>}
    </div>
  );
}
