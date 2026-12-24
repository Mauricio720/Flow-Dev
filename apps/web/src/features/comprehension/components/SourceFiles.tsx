import { useId } from "react";
import { SOURCE_LABEL, SOURCE_PANEL_DESCRIPTION } from "../comprehensionCopy";
import { SourceText } from "./SourceText";

export function SourceFiles({ files, open }: { files: { path: string; text: string }[]; open: boolean }) {
  const headingId = useId();
  if (!files.length) return null;
  return (
    <section aria-labelledby={headingId} className="space-y-2">
      <h2 id={headingId} className="text-[15px] font-semibold text-ink">{SOURCE_LABEL}</h2>
      <p className="text-xs text-ink-3">{SOURCE_PANEL_DESCRIPTION}</p>
      {files.map((file) => (
        <details key={file.path} open={open} className="space-y-2">
          <summary className="cursor-pointer font-mono text-[13px] text-ink-2 [overflow-wrap:anywhere]">{file.path}</summary>
          <SourceText text={file.text} />
        </details>
      ))}
    </section>
  );
}
