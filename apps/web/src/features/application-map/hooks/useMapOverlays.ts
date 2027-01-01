"use client";

import { useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { IssueOrigin } from "../adjust/issueOrigin";
import { SIDE_QUERY } from "../mapCopy";

type IssueDraftStart = { text: string; origin: IssueOrigin | null };

export function useMapOverlays() {
  const side = useMediaQuery(SIDE_QUERY);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [issue, setIssue] = useState<IssueDraftStart | null>(null);
  function uncoverCanvas() {
    if (side) return;
    setDrawerOpen(false);
    setChatOpen(false);
    setAdjustOpen(false);
  }
  function changeChat(open: boolean) {
    uncoverCanvas();
    setChatOpen(open);
  }
  function openIssue(start: IssueDraftStart) {
    setAdjustOpen(false);
    setIssue(start);
  }
  return {
    uncoverCanvas,
    drawer: { open: drawerOpen, onOpenChange: setDrawerOpen },
    chatPanel: { open: chatOpen, onOpenChange: changeChat },
    adjust: { open: adjustOpen, onOpenChange: setAdjustOpen },
    issue: { start: issue, open: openIssue, close: () => setIssue(null) },
  };
}
