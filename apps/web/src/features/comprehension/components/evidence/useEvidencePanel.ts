"use client";

import { useRef, useState } from "react";
import type { EvidenceLocation } from "./EvidenceUnit";

export type EvidenceListing = { title: string; unitIds: string[] };

export function useEvidencePanel() {
  const [listing, setListing] = useState<EvidenceListing | null>(null);
  const [location, setLocation] = useState<EvidenceLocation | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const remember = () => { opener.current = document.activeElement as HTMLElement | null; };
  return {
    listing,
    location,
    openEvidence: (title: string, unitIds: string[]) => { remember(); setLocation(null); setListing({ title, unitIds }); },
    openSource: (target: EvidenceLocation) => { if (!listing) remember(); setLocation(target); },
    back: () => setLocation(null),
    close: () => { setListing(null); setLocation(null); },
    restoreFocus: () => opener.current?.focus(),
  };
}

export type EvidencePanelState = ReturnType<typeof useEvidencePanel>;
