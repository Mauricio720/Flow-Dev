"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const NEAR_END_PX = 48;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export type ScrollEdges = { atStart: boolean; atEnd: boolean };

type Follow = { following: boolean; lastTop: number };

function distanceToEnd(region: HTMLElement) {
  return region.scrollHeight - region.scrollTop - region.clientHeight;
}

function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function scrollRegionToEnd(region: HTMLElement | null, smooth: boolean) {
  if (!region) return;
  const behavior = smooth && !prefersReducedMotion() ? "smooth" : "auto";
  if (typeof region.scrollTo === "function") region.scrollTo({ top: region.scrollHeight, behavior });
  else region.scrollTop = region.scrollHeight;
}

function updateFollow(follow: Follow, region: HTMLElement, atEnd: boolean) {
  const movedUp = region.scrollTop < follow.lastTop;
  follow.lastTop = region.scrollTop;
  if (atEnd) follow.following = true;
  else if (movedUp) follow.following = false;
}

export function useConversationScroll(entryCount: number) {
  const regionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLOListElement>(null);
  const follow = useRef<Follow>({ following: true, lastTop: 0 });
  const seenCount = useRef(entryCount);
  const [edges, setEdges] = useState<ScrollEdges>({ atStart: true, atEnd: true });
  const [hasUnseen, setHasUnseen] = useState(false);
  const measure = useCallback(() => {
    const region = regionRef.current;
    if (!region) return;
    const atEnd = distanceToEnd(region) <= NEAR_END_PX;
    updateFollow(follow.current, region, atEnd);
    if (follow.current.following) setHasUnseen(false);
    setEdges({ atStart: region.scrollTop <= 0, atEnd });
  }, []);
  useLayoutEffect(() => {
    const arrived = entryCount > seenCount.current;
    seenCount.current = entryCount;
    if (follow.current.following) scrollRegionToEnd(regionRef.current, false);
    else if (arrived) setHasUnseen(true);
    measure();
  }, [entryCount, measure]);
  useEffect(() => followSizeChanges({ content: contentRef.current, region: regionRef.current, follow, measure }), [measure]);
  const jumpToEnd = useCallback(() => {
    follow.current.following = true;
    scrollRegionToEnd(regionRef.current, true);
  }, []);
  return { regionRef, contentRef, edges, hasUnseen, onScroll: measure, jumpToEnd };
}

type SizeInput = { content: HTMLElement | null; region: HTMLElement | null; follow: { current: Follow }; measure: () => void };

function followSizeChanges({ content, region, follow, measure }: SizeInput) {
  if (!content || !region || typeof ResizeObserver === "undefined") return undefined;
  const observer = new ResizeObserver(() => {
    if (follow.current.following) scrollRegionToEnd(region, false);
    measure();
  });
  observer.observe(content);
  observer.observe(region);
  return () => observer.disconnect();
}
