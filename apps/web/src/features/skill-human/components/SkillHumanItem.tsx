"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ComprehensionPanel, type Relation } from "@/features/comprehension";
import { projectSkillHumanItemPath, projectSkillHumanPath } from "@/lib/navigation/projectRoutes";
import type { CatalogLoad, GuideItemView } from "../skillHumanContract";
import { BACK_TO_LIST, PROJECT_GUIDE_SOURCE_TYPE, TITLE } from "../skillHumanCopy";
import { CheckoutNotice } from "./CheckoutNotice";
import { GuideItemDetails } from "./GuideItemDetails";
import { GuideItemNav } from "./GuideItemNav";

type LiveItemState = { ref: string; state: GuideItemView["state"] };
type Props = { projectId: string; itemKey: string; initial: CatalogLoad };

export function SkillHumanItem({ projectId, itemKey, initial }: Props) {
  const router = useRouter();
  const [live, setLive] = useState<LiveItemState | null>(null);
  const catalog = initial.kind === "loaded" && initial.catalog.kind === "ready" ? initial.catalog : null;
  const item = catalog?.groups.flatMap((group) => group.items).find((candidate) => candidate.ref === itemKey) ?? null;
  const problem = initial.kind === "loaded" && initial.catalog.kind !== "ready" ? initial.catalog.kind : null;
  const renderRelation = (relation: Relation) => <Link href={projectSkillHumanItemPath(projectId, relation.ref)} className="underline">{relation.title}</Link>;
  const leave = () => router.replace(`${projectSkillHumanPath(projectId)}?ausente=1`);
  return (
    <div className="flex min-h-0 flex-1">
      <GuideItemNav projectId={projectId} catalog={catalog} currentRef={itemKey} currentState={live?.ref === itemKey ? live.state : null} />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-6 sm:px-8 sm:py-8">
          <Link href={projectSkillHumanPath(projectId)} className="inline-block text-sm text-ink-2 underline">{BACK_TO_LIST}</Link>
          <header className="max-w-3xl space-y-2">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">{item?.name ?? TITLE}</h1>
            {item ? <GuideItemDetails projectId={projectId} item={item} /> : null}
          </header>
          {problem ? <CheckoutNotice projectId={projectId} problem={problem} /> : <ComprehensionPanel key={itemKey} projectId={projectId} sourceType={PROJECT_GUIDE_SOURCE_TYPE} sourceRef={itemKey} renderRelation={renderRelation} onSourceMissing={leave} onStateChange={(state) => setLive({ ref: itemKey, state })} />}
        </div>
      </main>
    </div>
  );
}
