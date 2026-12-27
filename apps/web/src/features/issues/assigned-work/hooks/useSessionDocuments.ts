"use client";

import { useState } from "react";
import type { SessionDocument } from "../sessionDocumentsModel";

type Seen = Record<string, string>;

const revisionsOf = (documents: SessionDocument[]): Seen => Object.fromEntries(documents.map((item) => [item.id, item.revision]));

export function useSessionDocuments(documents: SessionDocument[]) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [seen, setSeen] = useState<Seen>(() => revisionsOf(documents));
  const active = documents.find((item) => item.id === pickedId) ?? documents[0] ?? null;
  if (active && seen[active.id] !== active.revision) setSeen({ ...seen, [active.id]: active.revision });
  const isNew = (item: SessionDocument) => item.id !== active?.id && seen[item.id] !== item.revision;
  return { documents, active, pick: setPickedId, isNew };
}

export type SessionDocumentsState = ReturnType<typeof useSessionDocuments>;
