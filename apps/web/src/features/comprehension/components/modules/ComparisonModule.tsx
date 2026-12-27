"use client";

import { useState } from "react";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { AspectPicker, type Aspect } from "./AspectPicker";
import { CodePane } from "./CodePane";

export const markedLines = (aspects: Aspect[], selected: string | null, pane: number) => aspects.find((aspect) => aspect.id === selected)?.marks.filter((mark) => mark.pane === pane).flatMap((mark) => mark.lines) ?? [];

export function ComparisonModule({ module, access }: { module: ModuleOf<"comparison">; access: ModuleAccess }) {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className="@container min-w-0 space-y-3">
      <AspectPicker aspects={module.aspects} selected={selected} access={access} onSelect={setSelected} />
      <div className="grid gap-3 @2xl:grid-cols-2">
        {module.panes.map((pane, index) => <CodePane key={index} pane={pane} literal={access.literalPanes.has(`${module.id}:${index}`)} marked={markedLines(module.aspects, selected, index)} access={access} />)}
      </div>
    </div>
  );
}
