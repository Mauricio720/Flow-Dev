"use client";

import { useEffect } from "react";
import type { QaTab } from "../hooks/useQaTab";
import { QA_BUGS_HEADING, QA_BUGS_LOADING, QA_CONTENT_FAILED, QA_NO_BUGS_YET, QA_NO_CYCLE_BUGS } from "../qaCopy";
import { QaBugCard } from "./QaBugCard";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { bugs: QaTab["bugs"] };

const Note = ({ children, role }: { children: string; role?: "status" | "alert" }) => <p role={role} className="text-sm text-ink-2">{children}</p>;

function BugListBody({ bugs }: Props) {
  if (!bugs.hasVerdict) return <Note>{QA_NO_BUGS_YET}</Note>;
  if (bugs.failed) return <Note role="alert">{QA_CONTENT_FAILED}</Note>;
  if (!bugs.view) return <LoadingSkeleton label={QA_BUGS_LOADING} shape="rows" />;
  if (bugs.view.bugs.length === 0) return <Note>{QA_NO_CYCLE_BUGS}</Note>;
  return (
    <ul aria-label={QA_BUGS_HEADING} className="space-y-2">
      {bugs.view.bugs.map((bug) => <li key={bug.id}><QaBugCard bug={bug} /></li>)}
    </ul>
  );
}

export function QaBugList({ bugs }: Props) {
  const { open } = bugs;
  useEffect(() => open(), [open]);
  return <BugListBody bugs={bugs} />;
}
