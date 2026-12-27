"use client";

import { useEffect, useRef } from "react";

const TAB_MARGIN_PX = 8;

function revealInside(list: HTMLElement, tab: HTMLElement) {
  const start = tab.offsetLeft - TAB_MARGIN_PX;
  const end = tab.offsetLeft + tab.offsetWidth + TAB_MARGIN_PX;
  if (start < list.scrollLeft) list.scrollLeft = start;
  else if (end > list.scrollLeft + list.clientWidth) list.scrollLeft = end - list.clientWidth;
}

export function useRevealedTab(tabDomId: string, tabCount: number) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tab = document.getElementById(tabDomId);
    if (list.current && tab) revealInside(list.current, tab);
  }, [tabDomId, tabCount]);
  return list;
}
