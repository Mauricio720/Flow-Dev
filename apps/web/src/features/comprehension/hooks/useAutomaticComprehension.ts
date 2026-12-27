"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import type { ComprehensionView, SourceRef } from "../comprehensionModel";
import { useComprehension } from "./useComprehension";

function isMissing({ experience, request, source }: ComprehensionView) {
  if (request || source.blocked) return false;
  return !experience || experience.outdated;
}

export function useAutomaticComprehension(source: SourceRef, version: string) {
  const { view, failure, busy, reload, ensure, generate, redoIllustration } = useComprehension(source, null);
  const requested = useRef<string | null>(null);
  const read = useRef(version);
  const requestMissing = useEffectEvent(() => {
    if (!view || requested.current === version || !isMissing(view)) return;
    requested.current = version;
    void ensure();
  });
  const readNewVersion = useEffectEvent(() => {
    if (read.current === version) return;
    read.current = version;
    void reload();
  });
  useEffect(() => requestMissing(), [view, version]);
  useEffect(() => readNewVersion(), [version]);
  const reformatting = useRef(false);
  const reformat = () => {
    reformatting.current = true;
    return generate();
  };
  const retry = () => {
    if (view?.request?.state === "failed" || (reformatting.current && view?.oldFormat)) return generate();
    return view ? ensure() : reload();
  };
  return { view, failure, busy, retry, reformat, redoIllustration };
}

export type AutomaticComprehension = ReturnType<typeof useAutomaticComprehension>;
