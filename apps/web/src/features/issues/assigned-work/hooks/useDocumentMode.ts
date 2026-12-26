"use client";

import { useState } from "react";
import type { AutomaticComprehension } from "@/features/comprehension";
import { isExperienceReady, openingMode, type DocumentMode } from "../documentReadingModel";

export function useDocumentMode({ view, failure }: Pick<AutomaticComprehension, "view" | "failure">) {
  const [opening, setOpening] = useState<DocumentMode | null>(null);
  const [picked, pick] = useState<DocumentMode | null>(null);
  if (opening === null && (view || failure)) setOpening(openingMode(view));
  const mode = picked ?? opening;
  const arrived = opening === "text" && mode === "text" && isExperienceReady(view);
  return { mode, pick, arrived };
}
