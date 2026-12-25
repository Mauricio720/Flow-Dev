"use client";

import { useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ALL_CONNECTIONS_LABEL } from "../../interactiveCopy";
import type { Selection } from "../../mapSelection";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { ConnectionList } from "./ConnectionList";
import { MapDetail } from "./MapDetail";
import { MapDrawing } from "./MapDrawing";
import { MapList } from "./MapList";

export const NARROW_QUERY = "(max-width: 767px)";

type Props = { module: ModuleOf<"map">; access: ModuleAccess; results: string[] };

export function MapModule({ module, access, results }: Props) {
  const [selection, setSelection] = useState<Selection>(null);
  const narrow = useMediaQuery(NARROW_QUERY);
  if (narrow) return <MapList module={module} results={results} access={access} />;
  return (
    <div className="min-w-0 space-y-3">
      <MapDrawing module={module} selection={selection} results={results} onSelect={setSelection} />
      <MapDetail module={module} selection={selection} access={access} onSelect={setSelection} />
      <details>
        <summary className="cursor-pointer text-sm text-ink-2">{ALL_CONNECTIONS_LABEL}</summary>
        <ConnectionList module={module} indexes={module.edges.map((_edge, index) => index)} access={access} selected={selection?.kind === "edge" ? selection.index : null} onSelect={(index) => setSelection({ kind: "edge", index })} />
      </details>
    </div>
  );
}
