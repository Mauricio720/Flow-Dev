"use client";

import { useCallback, useRef, useState } from "react";
import { trpcCode } from "@/lib/trpc/error";
import { openManualTest } from "../manualTestClient";
import type { ManualTestOpened, ManualTestScope } from "../manualTestContract";
import { MANUAL_TEST_OPEN_FAILED } from "../manualTestCopy";

type OpenState = { pending: boolean; opened: ManualTestOpened | null; error: string | null };

const IDLE: OpenState = { pending: false, opened: null, error: null };
const SERVER_MESSAGE_CODES = ["PRECONDITION_FAILED", "FORBIDDEN"];

function failureMessage(error: unknown) {
  const code = trpcCode(error);
  const explained = typeof code === "string" && SERVER_MESSAGE_CODES.includes(code) && error instanceof Error;
  return explained ? error.message : MANUAL_TEST_OPEN_FAILED;
}

export function useManualTestOpen({ projectId, taskId }: ManualTestScope) {
  const [state, setState] = useState<OpenState>(IDLE);
  const busy = useRef(false);
  const open = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState({ pending: true, opened: null, error: null });
    try {
      setState({ pending: false, opened: await openManualTest({ projectId, taskId }), error: null });
    } catch (error) {
      setState({ pending: false, opened: null, error: failureMessage(error) });
    } finally {
      busy.current = false;
    }
  }, [projectId, taskId]);
  return { ...state, open };
}

export type ManualTestOpenState = ReturnType<typeof useManualTestOpen>;
