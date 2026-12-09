"use client";

import { useId, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";

type Props = ComponentProps<typeof Button> & { disabledReason?: string };

export function BarAction({ disabledReason, disabled, ...props }: Props) {
  const reasonId = useId();
  if (!disabledReason) return <Button disabled={disabled} {...props} />;
  return (
    <span className="flex flex-col gap-1">
      <Button {...props} disabled aria-describedby={reasonId} />
      <span id={reasonId} className="text-xs text-ink-2">{disabledReason}</span>
    </span>
  );
}
