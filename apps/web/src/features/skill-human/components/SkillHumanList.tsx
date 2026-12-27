"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc/client";
import type { CatalogLoad } from "../skillHumanContract";
import { FILE_MISSING, LOAD_FAILED, LOADING_LIST, RETRY_LOAD, SUBTITLE, TITLE } from "../skillHumanCopy";
import { CheckoutNotice } from "./CheckoutNotice";
import { GuideGroupSection } from "./GuideGroupSection";

type Props = { projectId: string; initial: CatalogLoad; missing?: boolean };

function useCatalog(projectId: string, initial: CatalogLoad) {
  const [load, setLoad] = useState(initial);
  const [busy, setBusy] = useState(false);
  const reload = async () => {
    setBusy(true);
    try {
      setLoad({ kind: "loaded", catalog: await trpc.skillHuman.catalog.query({ projectId }) });
    } catch {
      setLoad({ kind: "failed" });
    } finally {
      setBusy(false);
    }
  };
  return { load, busy, reload };
}

export function SkillHumanList({ projectId, initial, missing = false }: Props) {
  const { load, busy, reload } = useCatalog(projectId, initial);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1600px] space-y-8 px-4 py-6 sm:px-8 sm:py-8">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">{TITLE}</h1>
          <p className="max-w-[65ch] text-sm text-ink-2">{SUBTITLE}</p>
        </header>
        {missing ? <p role="alert" className="text-sm text-destructive">{FILE_MISSING}</p> : null}
        {load.kind === "failed" ? (
          <div className="space-y-2">
            <p role="alert" className="text-sm text-destructive">{busy ? LOADING_LIST : LOAD_FAILED}</p>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void reload()}>{RETRY_LOAD}</Button>
          </div>
        ) : load.catalog.kind === "ready" ? (
          load.catalog.groups.map((group) => <GuideGroupSection key={group.type} projectId={projectId} group={group} />)
        ) : <CheckoutNotice projectId={projectId} problem={load.catalog.kind} />}
      </div>
    </main>
  );
}
