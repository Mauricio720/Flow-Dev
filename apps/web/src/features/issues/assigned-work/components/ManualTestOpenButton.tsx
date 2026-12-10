"use client";

import { Button } from "@/components/ui/button";
import type { ManualTestOpenState } from "../hooks/useManualTestOpen";
import { OPEN_FOR_TEST_LABEL } from "../manualTestCopy";

type Props = { openState: ManualTestOpenState; folderAvailable: boolean };

export function ManualTestOpenButton({ openState, folderAvailable }: Props) {
  const { pending, open } = openState;
  return <Button type="button" size="sm" className="aria-disabled:opacity-40" disabled={!folderAvailable} aria-disabled={pending || undefined} aria-busy={pending} onClick={() => void open()}>{OPEN_FOR_TEST_LABEL}</Button>;
}
