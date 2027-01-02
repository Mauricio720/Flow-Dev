"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGuideOptions } from "../../hooks/useGuideOptions";
import type { EntityGuide, GuideOption } from "../../hooks/useEntityGuides";
import { RETRY } from "../../mapCopy";
import { GUIDE_KIND_LABELS, GUIDE_NO_FOLDER, GUIDE_OPTIONS_FAILED, GUIDE_OPTIONS_LOADING, GUIDE_SEARCH_EMPTY, GUIDE_SEARCH_LABEL, guideResults } from "./inspectorCopy";

const MAX_VISIBLE_RESULTS = 20;

type Props = { projectId: string; linked: EntityGuide[]; busy: boolean; onPick: (option: GuideOption) => void };

function matching(items: GuideOption[], linked: EntityGuide[], query: string) {
  const taken = new Set(linked.map((guide) => `${guide.kind}:${guide.path}`));
  const wanted = query.trim().toLocaleLowerCase("pt-BR");
  return items.filter((item) => !taken.has(`${item.kind}:${item.path}`) && `${item.name} ${item.path}`.toLocaleLowerCase("pt-BR").includes(wanted));
}

function Results({ items, busy, onPick }: { items: GuideOption[]; busy: boolean; onPick: Props["onPick"] }) {
  return (
    <ul className="max-h-64 space-y-0.5 overflow-y-auto">
      {items.map((item) => (
        <li key={`${item.kind}:${item.path}`}>
          <Button type="button" variant="ghost" size="chip" disabled={busy} onClick={() => onPick(item)} className="w-full flex-wrap justify-start gap-x-2 rounded-md py-1.5 text-left whitespace-normal text-ink">
            <span className="font-medium">{item.name}</span>
            <span className="text-xs break-all text-ink-3">{GUIDE_KIND_LABELS[item.kind]} · {item.path}</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}

function Search({ items, linked, busy, onPick }: Omit<Props, "projectId"> & { items: GuideOption[] }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const results = matching(items, linked, query);
  const visible = results.slice(0, MAX_VISIBLE_RESULTS);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs text-ink-3">{GUIDE_SEARCH_LABEL}</label>
      <Input id={id} type="search" autoComplete="off" autoFocus value={query} onChange={(event) => setQuery(event.target.value)} />
      <p role="status" className="text-xs text-ink-3">{results.length ? guideResults(results.length, visible.length) : GUIDE_SEARCH_EMPTY}</p>
      <Results items={visible} busy={busy} onPick={onPick} />
    </div>
  );
}

export function GuidePicker({ projectId, ...props }: Props) {
  const { data, failed, retry } = useGuideOptions(projectId);
  if (failed) return (
    <div role="alert" className="space-y-1">
      <p className="text-sm text-state-error-ink">{GUIDE_OPTIONS_FAILED}</p>
      <Button type="button" variant="outline" size="sm" onClick={retry}>{RETRY}</Button>
    </div>
  );
  if (!data) return <p role="status" className="text-sm text-ink-2">{GUIDE_OPTIONS_LOADING}</p>;
  if (data.kind !== "ready") return <p role="status" className="text-sm text-ink-2">{GUIDE_NO_FOLDER[data.kind]}</p>;
  return <Search items={data.items} {...props} />;
}
