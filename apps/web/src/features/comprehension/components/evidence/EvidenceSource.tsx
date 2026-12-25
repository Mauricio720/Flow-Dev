import type { SourceFile } from "@flow-dev/api";
import { Button } from "@/components/ui/button";
import { BACK_LABEL } from "../../moduleCopy";
import { SourceText } from "../SourceText";
import type { EvidenceLocation } from "./EvidenceUnit";

type Props = { files: SourceFile[]; location: EvidenceLocation; onBack: (() => void) | null };

const reveal = (element: HTMLElement | null) => element?.scrollIntoView?.({ block: "center" });

export function EvidenceSource({ files, location, onBack }: Props) {
  const file = files.find((candidate) => candidate.path === location.path);
  return (
    <div className="space-y-2 px-4 pb-6">
      {onBack ? <Button type="button" variant="outline" size="sm" onClick={onBack}>{BACK_LABEL}</Button> : null}
      {file ? <SourceText text={file.text} range={location} markRef={reveal} /> : null}
    </div>
  );
}
