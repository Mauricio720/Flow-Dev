"use client";

import { useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { SIDE_QUERY } from "../mapCopy";

export function useMapOverlays() {
  const side = useMediaQuery(SIDE_QUERY);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [issueText, setIssueText] = useState<string | null>(null);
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
  function openIssue(text: string) {
    setAdjustOpen(false);
    setIssueText(text);
  }
  return {
    uncoverCanvas,
    drawer: { open: drawerOpen, onOpenChange: setDrawerOpen },
    chatPanel: { open: chatOpen, onOpenChange: changeChat },
    adjust: { open: adjustOpen, onOpenChange: setAdjustOpen },
    issue: { text: issueText, open: openIssue, close: () => setIssueText(null) },
  };
}
