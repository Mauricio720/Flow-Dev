"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MapView } from "@/features/application-map/mapContract";
import { searchMapItems, type MapSearchResult } from "./searchMapItems";
import { ALREADY_CHOSEN, NOTHING_FOUND, RESULTS_LABEL, SEARCH_LABEL, resultsCount } from "./targetCopy";
import type { TargetKind } from "./targetModel";

export type ChosenItem = { kind: TargetKind; itemId: string | null };

const MAX_VISIBLE_RESULTS = 20;

type Props = { map: MapView; chosen: ChosenItem[]; autoFocus: boolean; onPick: (result: MapSearchResult) => void };

function Result({ result, taken, onPick }: { result: MapSearchResult; taken: boolean; onPick: () => void }) {
  return (
    <li>
      <Button type="button" variant="ghost" size="chip" disabled={taken} onClick={onPick} className="w-full flex-wrap justify-start gap-x-2 rounded-md py-1.5 text-left whitespace-normal text-ink">
        <span className="font-medium">{result.name}</span>
        <span className="text-xs text-ink-3">{result.typeLabel} · {result.path}{taken ? ` · ${ALREADY_CHOSEN}` : ""}</span>
      </Button>
    </li>
  );
}

export function MapSearch({ map, chosen, autoFocus, onPick }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const results = searchMapItems(map, query);
  const visible = results.slice(0, MAX_VISIBLE_RESULTS);
  const taken = (result: MapSearchResult) => chosen.some((item) => item.kind === result.kind && item.itemId === result.itemId);
  const announcement = results.length ? resultsCount(results.length, visible.length) : NOTHING_FOUND;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs text-ink-3">{SEARCH_LABEL}</label>
      <Input id={id} type="search" autoComplete="off" autoFocus={autoFocus} value={query} onChange={(event) => setQuery(event.target.value)} />
      <p role="status" aria-label={RESULTS_LABEL} className="text-xs text-ink-3">{query.trim() ? announcement : ""}</p>
      {visible.length > 0 && <ul className="max-h-64 space-y-0.5 overflow-y-auto">{visible.map((result) => <Result key={`${result.kind}:${result.itemId}`} result={result} taken={taken(result)} onPick={() => onPick(result)} />)}</ul>}
    </div>
  );
}
