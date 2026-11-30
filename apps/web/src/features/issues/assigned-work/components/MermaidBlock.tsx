"use client";

import { useEffect, useId, useState } from "react";
import { drawDiagram } from "../qaMermaid";
import { DIAGRAM_CODE_LABEL, DIAGRAM_DRAWING, DIAGRAM_FAILED, diagramLabel } from "../qaDiagramCopy";

type Props = { code: string; documentName: string };
type Drawing = { svg: string | null; failed: boolean };

const PENDING: Drawing = { svg: null, failed: false };

export function MermaidBlock({ code, documentName }: Props) {
  const codeId = useId();
  const [drawing, setDrawing] = useState<{ code: string; result: Drawing } | null>(null);
  useEffect(() => {
    let active = true;
    const settle = (result: Drawing) => {
      if (active) setDrawing({ code, result });
    };
    drawDiagram(code).then((svg) => settle({ svg, failed: false }), () => settle({ svg: null, failed: true }));
    return () => {
      active = false;
    };
  }, [code]);
  const { svg, failed } = drawing?.code === code ? drawing.result : PENDING;
  return (
    <figure className="space-y-2">
      {svg ? <div role="img" aria-label={diagramLabel(documentName)} aria-describedby={codeId} className="overflow-x-auto rounded-md border border-line bg-surface p-3" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
      {failed ? <p role="note" className="text-sm text-ink-2">{DIAGRAM_FAILED}</p> : null}
      {!svg && !failed ? <p role="status" className="text-sm text-ink-2">{DIAGRAM_DRAWING}</p> : null}
      <details open={failed} className="rounded-md border border-line bg-surface">
        <summary className="cursor-pointer px-3 py-2 text-xs text-ink-3 select-none hover:text-ink">{DIAGRAM_CODE_LABEL}</summary>
        <pre id={codeId} className="overflow-x-auto border-t border-line px-3 py-2 font-mono text-xs"><code>{code}</code></pre>
      </details>
    </figure>
  );
}
