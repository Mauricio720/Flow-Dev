"use client";

import { useState } from "react";
import { PROTOTYPE_NOTICE } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { StoryboardFrame } from "./StoryboardFrame";
import { StoryboardNav } from "./StoryboardNav";

export function StoryboardModule({ module, access }: { module: ModuleOf<"storyboard">; access: ModuleAccess }) {
  const [current, setCurrent] = useState(0);
  return (
    <div className="min-w-0 space-y-3">
      <p className="text-xs text-ink-3">{PROTOTYPE_NOTICE}</p>
      <StoryboardNav frames={module.frames} current={current} onSelect={setCurrent} />
      <div aria-live="polite">
        <StoryboardFrame frame={module.frames[current]!} access={access} />
      </div>
    </div>
  );
}
