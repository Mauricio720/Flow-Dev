"use client";

import { useEffect, useState } from "react";
import type { RouterOutputs } from "@flow-dev/api";
import { trpc } from "@/lib/trpc/client";

type Options = RouterOutputs["mapGuides"]["options"];

export function useGuideOptions(projectId: string) {
  const [read, setRead] = useState<{ data: Options | null; failed: boolean }>({ data: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    void trpc.mapGuides.options.query({ projectId }).then(
      (data) => { if (current) setRead({ data, failed: false }); },
      () => { if (current) setRead({ data: null, failed: true }); },
    );
    return () => { current = false; };
  }, [projectId, attempt]);
  function retry() {
    setRead({ data: null, failed: false });
    setAttempt((known) => known + 1);
  }
  return { ...read, retry };
}
