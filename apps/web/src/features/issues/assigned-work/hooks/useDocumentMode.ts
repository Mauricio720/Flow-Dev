"use client";

import { useState } from "react";
import type { AutomaticComprehension } from "@/features/comprehension";
import { isExperienceReady, openingMode, type DocumentMode } from "../documentReadingModel";

type Opening = { mode: DocumentMode; ready: boolean };

export function useDocumentMode({ view, failure }: Pick<AutomaticComprehension, "view" | "failure">, awaitsExperience = false) {
  const [opening, setOpening] = useState<Opening | null>(null);
  const [picked, pick] = useState<DocumentMode | null>(null);
  const ready = isExperienceReady(view);
  if (opening === null && (view || failure)) setOpening({ mode: openingMode(view, awaitsExperience), ready });
  const mode = picked ?? opening?.mode ?? null;
  const arrived = opening !== null && !opening.ready && mode === "text" && ready;
  return { mode, pick, arrived };
}
