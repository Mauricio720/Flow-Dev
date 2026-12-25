"use client";

import { useState } from "react";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { AspectPicker } from "./AspectPicker";
import { CodePane } from "./CodePane";
import { markedLines } from "./ComparisonModule";

export function CodeModule({ module, access }: { module: ModuleOf<"code">; access: ModuleAccess }) {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className="min-w-0 space-y-3">
      <AspectPicker aspects={module.aspects} selected={selected} access={access} onSelect={setSelected} />
      <CodePane pane={module.pane} literal={access.literalPanes.has(`${module.id}:0`)} marked={markedLines(module.aspects, selected, 0)} access={access} />
    </div>
  );
}
