"use client";

import { useCallback, useState } from "react";
import type { StageFocus } from "../components/StageTabs";

export function useStageFocus() {
  const [focus, setFocus] = useState<StageFocus | null>(null);
  const focusTab = useCallback((id: string) => setFocus((previous) => ({ id, nonce: (previous?.nonce ?? 0) + 1 })), []);
  return { focus, focusTab };
}
