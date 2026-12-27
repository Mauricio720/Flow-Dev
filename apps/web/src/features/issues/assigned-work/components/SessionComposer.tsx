"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ActionResult } from "../sessionContract";
import { COMPOSER_HINT, MAX_MESSAGE_LENGTH, MESSAGE_LIMIT_MESSAGE, SENDING_LABEL, SEND_LABEL, composerLabelFor, lengthCounter } from "../sessionCopy";
import { COLLAPSE_COMPOSER_LABEL } from "../sessionWorkspaceCopy";

type Props = { busy: boolean; agent?: string; onSend: (content: string, requestKey: string) => Promise<ActionResult>; controls?: ReactNode; compact?: boolean };

const FIELD_ID = "session-message";
const HINT_ID = "session-message-hint";
const COLLAPSED_FIELD = "h-10 min-h-10 flex-1 basis-40 resize-none overflow-hidden py-2";

function useCollapsible(compact: boolean) {
  const [expanded, setExpanded] = useState(false);
  if (!compact && expanded) setExpanded(false);
  return { collapsed: compact && !expanded, expand: () => setExpanded(compact), collapse: () => setExpanded(false) };
}

export function SessionComposer({ busy, agent = "claude", onSend, controls, compact = false }: Props) {
  const [content, setContent] = useState("");
  const { collapsed, expand, collapse } = useCollapsible(compact);
  const [failure, setFailure] = useState<string | null>(null);
  const requestKey = useRef(crypto.randomUUID());
  const tooLong = content.length > MAX_MESSAGE_LENGTH;
  const blocked = busy || content.trim().length === 0 || tooLong;
  const write = (text: string) => {
    setContent(text);
    expand();
  };
  async function submit() {
    if (blocked) return;
    const result = await onSend(content, requestKey.current);
    setFailure(result);
    if (result !== null) return;
    setContent("");
    requestKey.current = crypto.randomUUID();
  }
  return (
    <div className={cn("shrink-0 rounded-xl border border-line bg-raised p-3", collapsed ? "flex flex-wrap items-center gap-2 py-2" : "space-y-2 shadow-raised")}>
      <div className={collapsed ? "sr-only" : "flex items-center justify-between gap-2"}>
        <label htmlFor={FIELD_ID} className="text-sm font-medium text-ink">{composerLabelFor(agent)}</label>
        {compact && !collapsed && <Button type="button" variant="ghost" size="sm" onClick={collapse}>{COLLAPSE_COMPOSER_LABEL}</Button>}
      </div>
      <Textarea id={FIELD_ID} rows={collapsed ? 1 : undefined} value={content} disabled={busy} placeholder={collapsed ? composerLabelFor(agent) : undefined} aria-invalid={tooLong ? true : undefined} aria-describedby={HINT_ID} onFocus={expand} onClick={expand} onChange={(event) => write(event.target.value)} onKeyDown={(event) => submitOnShortcut(event, submit)} className={collapsed ? COLLAPSED_FIELD : "max-h-32 min-h-14"} />
      <div id={HINT_ID} className={collapsed ? "sr-only" : "flex flex-wrap justify-between gap-2 text-xs text-ink-3"}>
        <span className={tooLong ? "text-destructive" : undefined}>{tooLong ? MESSAGE_LIMIT_MESSAGE : COMPOSER_HINT}</span>
        <span>{lengthCounter(content.length, MAX_MESSAGE_LENGTH)}</span>
      </div>
      {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">{controls}</div>
        {!collapsed && <Button type="button" disabled={blocked} onClick={() => void submit()}>{busy ? SENDING_LABEL : SEND_LABEL}</Button>}
      </div>
    </div>
  );
}

function submitOnShortcut(event: KeyboardEvent<HTMLTextAreaElement>, submit: () => Promise<void>) {
  if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
  event.preventDefault();
  void submit();
}
