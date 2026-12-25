"use client";

import { useRef } from "react";
import type { ExperienceReportV2, SourceFile } from "@flow-dev/api";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { GENERATED_SOURCE_DESCRIPTION, SOURCE_LABEL } from "../../comprehensionCopy";
import type { ModuleAccess } from "../../moduleContract";
import { evidenceName } from "../../moduleCopy";
import { unitsOf } from "../../unitLookup";
import { EvidenceSource } from "./EvidenceSource";
import { EvidenceUnit } from "./EvidenceUnit";
import type { EvidencePanelState } from "./useEvidencePanel";

type Props = { panel: EvidencePanelState; files: SourceFile[]; access: ModuleAccess; locations: ExperienceReportV2["locations"] };

function Listing({ panel, access, locations }: Omit<Props, "files">) {
  const units = unitsOf(access.unitsById, panel.listing?.unitIds ?? []);
  return (
    <ul className="space-y-2 px-4 pb-6">
      {units.map((unit) => <EvidenceUnit key={unit.id} unit={unit} doubtful={access.doubtfulForce.has(unit.id)} locations={locations[unit.id] ?? []} onViewSource={panel.openSource} />)}
    </ul>
  );
}

export function EvidencePanel({ panel, files, access, locations }: Props) {
  const content = useRef<HTMLDivElement>(null);
  const { listing, location } = panel;
  const focusPanel = (event: Event) => { event.preventDefault(); content.current?.focus(); };
  const returnFocus = (event: Event) => { event.preventDefault(); panel.restoreFocus(); };
  return (
    <Sheet open={Boolean(listing || location)} onOpenChange={(open) => { if (!open) panel.close(); }}>
      <SheetContent ref={content} tabIndex={-1} onOpenAutoFocus={focusPanel} onCloseAutoFocus={returnFocus} className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="pr-8 [overflow-wrap:anywhere]">{location ? <>{SOURCE_LABEL}: <span className="font-mono text-[13px]">{location.path}</span></> : evidenceName(listing?.title ?? "")}</SheetTitle>
          <SheetDescription>{GENERATED_SOURCE_DESCRIPTION}</SheetDescription>
        </SheetHeader>
        {location ? <EvidenceSource files={files} location={location} onBack={listing ? panel.back : null} /> : <Listing panel={panel} access={access} locations={locations} />}
      </SheetContent>
    </Sheet>
  );
}
