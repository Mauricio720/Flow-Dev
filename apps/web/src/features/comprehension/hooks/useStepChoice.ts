"use client";

import { useEffect, useRef, useState } from "react";
import type { StepChoice } from "../moduleContract";

export function useStepChoice(controlled?: StepChoice) {
  const [own, setOwn] = useState(0);
  const { index, select } = controlled ?? { index: own, select: setOwn };
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    headingRef.current?.focus();
  }, [index]);
  const go = (target: number) => {
    if (target === index) return headingRef.current?.focus();
    moved.current = true;
    select(target);
  };
  return { index, go, headingRef };
}
