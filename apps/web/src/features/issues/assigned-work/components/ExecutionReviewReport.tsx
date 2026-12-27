"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fetchArtifactContent } from "../artifactClient";
import { splitFrontmatter } from "../artifactMarkdown";
import type { ExecutionReviewRound } from "../executionReviewContract";
import { HIDE_REPORT_LABEL, REPORT_FAILED_NOTE, REPORT_LOADING_NOTE, VIEW_REPORT_LABEL } from "../executionReviewCopy";
import type { TerminalScope } from "../terminalContract";
import { RoundDocument } from "./RoundDocument";
import { ReviewMarkdown } from "./ReviewMarkdown";

type Props = { scope: TerminalScope; round: ExecutionReviewRound };
type Report = { phase: "closed" | "loading" | "failed" } | { phase: "open"; content: string };

export function ExecutionReviewReport({ scope, round }: Props) {
  const [report, setReport] = useState<Report>({ phase: "closed" });
  async function show() {
    setReport({ phase: "loading" });
    try {
      const artifact = await fetchArtifactContent(scope, { artifactId: round.reportArtifactId, version: round.reportVersion });
      setReport({ phase: "open", content: artifact.content });
    } catch {
      setReport({ phase: "failed" });
    }
  }
  const open = report.phase === "open";
  return (
    <div className="contents">
      <Button type="button" size="sm" variant="outline" disabled={report.phase === "loading"} aria-expanded={open} onClick={() => (open ? setReport({ phase: "closed" }) : void show())}>{open ? HIDE_REPORT_LABEL : VIEW_REPORT_LABEL}</Button>
      {report.phase === "loading" && <p role="status" className="basis-full text-sm text-ink-2">{REPORT_LOADING_NOTE}</p>}
      {report.phase === "failed" && <p role="alert" className="basis-full text-sm text-destructive">{REPORT_FAILED_NOTE}</p>}
      {report.phase === "open" && (
        <div className="min-w-0 basis-full">
          <RoundDocument scope={scope} reportVersionId={round.reportVersionId}><ReviewMarkdown source={splitFrontmatter(report.content).body} /></RoundDocument>
        </div>
      )}
    </div>
  );
}
