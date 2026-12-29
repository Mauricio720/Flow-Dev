"use client";

import { useCallback, useState, type CSSProperties } from "react";

const HEIGHT_VARIABLE = "--stage-fixed-height";

export function useFixedAreaHeight() {
  const [height, setHeight] = useState(0);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element, { box: "border-box" });
    return () => observer.disconnect();
  }, []);
  const style = { [HEIGHT_VARIABLE]: `${height}px` } as CSSProperties;
  return { ref, style };
}
