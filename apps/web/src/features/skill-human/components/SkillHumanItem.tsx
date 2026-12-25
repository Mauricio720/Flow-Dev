"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ComprehensionPanel, type Relation } from "@/features/comprehension";
import { projectSkillHumanItemPath, projectSkillHumanPath } from "@/lib/navigation/projectRoutes";
import type { CatalogLoad } from "../skillHumanContract";
import { BACK_TO_LIST, PROJECT_GUIDE_SOURCE_TYPE, TITLE } from "../skillHumanCopy";
import { CheckoutNotice } from "./CheckoutNotice";
import { GuideItemDetails } from "./GuideItemDetails";

type Props = { projectId: string; itemKey: string; initial: CatalogLoad };

function findItem(initial: CatalogLoad, itemKey: string) {
  if (initial.kind !== "loaded" || initial.catalog.kind !== "ready") return null;
  return initial.catalog.groups.flatMap((group) => group.items).find((item) => item.ref === itemKey) ?? null;
}

export function SkillHumanItem({ projectId, itemKey, initial }: Props) {
  const router = useRouter();
  const item = findItem(initial, itemKey);
  const problem = initial.kind === "loaded" && initial.catalog.kind !== "ready" ? initial.catalog.kind : null;
  const renderRelation = (relation: Relation) => <Link href={projectSkillHumanItemPath(projectId, relation.ref)} className="underline">{relation.title}</Link>;
  const leave = () => router.replace(`${projectSkillHumanPath(projectId)}?ausente=1`);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
        <Link href={projectSkillHumanPath(projectId)} className="text-sm text-ink-2 underline">{BACK_TO_LIST}</Link>
        <header className="max-w-3xl space-y-2">
          <h1 className="text-xl font-semibold text-ink [overflow-wrap:anywhere]">{item?.name ?? TITLE}</h1>
          {item ? <GuideItemDetails projectId={projectId} item={item} /> : null}
        </header>
        {problem ? <CheckoutNotice projectId={projectId} problem={problem} /> : <ComprehensionPanel key={itemKey} projectId={projectId} sourceType={PROJECT_GUIDE_SOURCE_TYPE} sourceRef={itemKey} renderRelation={renderRelation} onSourceMissing={leave} />}
      </div>
    </main>
  );
}
