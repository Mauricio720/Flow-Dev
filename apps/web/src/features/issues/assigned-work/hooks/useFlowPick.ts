"use client";

import { useState } from "react";

type Pick = { id: string; flowId: string };

export function useFlowPick(flowId: string): [string, (id: string) => void] {
  const [pick, setPick] = useState<Pick | null>(null);
  const picked = pick?.flowId === flowId ? pick.id : flowId;
  return [picked, (id) => setPick({ id, flowId })];
}
