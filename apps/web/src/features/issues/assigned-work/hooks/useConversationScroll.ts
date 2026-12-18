"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { followSizeChanges, scrollRegionToEnd } from "./conversationScrollDom";

const NEAR_END_PX = 48;

export type ScrollEdges = { atStart: boolean; atEnd: boolean };

type Follow = { following: boolean; lastTop: number };

function distanceToEnd(region: HTMLElement) {
  return region.scrollHeight - region.scrollTop - region.clientHeight;
}

function useEndTracking(regionRef: RefObject<HTMLDivElement | null>) {
  const followingRef = useRef(true);
  const lastTop = useRef(0);
  const [edges, setEdges] = useState<ScrollEdges>({ atStart: true, atEnd: true });
  const [hasUnseen, setHasUnseen] = useState(false);
  const measure = useCallback(() => {
    const region = regionRef.current;
    if (!region) return;
    const atEnd = distanceToEnd(region) <= NEAR_END_PX;
    if (atEnd) followingRef.current = true;
    else if (region.scrollTop < lastTop.current) followingRef.current = false;
    lastTop.current = region.scrollTop;
    if (atEnd) setHasUnseen(false);
    setEdges({ atStart: region.scrollTop <= 0, atEnd });
  }, [regionRef]);
  return { followingRef, edges, hasUnseen, setHasUnseen, measure };
}

export function useConversationScroll(entryCount: number, followRequest = 0) {
  const regionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLOListElement>(null);
  const seenCount = useRef(entryCount);
  const seenRequest = useRef(followRequest);
  const { followingRef, edges, hasUnseen, setHasUnseen, measure } = useEndTracking(regionRef);
  useLayoutEffect(() => {
    const arrived = entryCount > seenCount.current;
    seenCount.current = entryCount;
    if (followRequest !== seenRequest.current) followingRef.current = true;
    seenRequest.current = followRequest;
    if (followingRef.current) scrollRegionToEnd(regionRef.current, false);
    else if (arrived) setHasUnseen(true);
    measure();
  }, [entryCount, followRequest, followingRef, measure, setHasUnseen]);
  useEffect(() => followSizeChanges({ elements: [contentRef.current, regionRef.current], region: regionRef.current, following: followingRef, measure }), [followingRef, measure]);
  const jumpToEnd = useCallback(() => {
    followingRef.current = true;
    scrollRegionToEnd(regionRef.current, true);
  }, [followingRef]);
  return { regionRef, contentRef, edges, hasUnseen, onScroll: measure, jumpToEnd };
}
