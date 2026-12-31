"use client";

import { useId } from "react";
import type { Plan, Section } from "@flow-dev/api";
import { cn } from "@/lib/utils";
import type { ModuleAccess } from "../../moduleContract";
import { ModuleBody } from "./ModuleBody";
import { ModuleFrame } from "./ModuleFrame";
import { Opening } from "./Opening";
import { useSectionSimulations } from "./useSectionSimulations";

const LAYOUT_CLASS: Record<Section["layout"], string> = { wide: "grid-cols-1", split: "grid-cols-1 @7xl:grid-cols-2", columns: "grid-cols-1 @2xl:grid-cols-2 @5xl:grid-cols-3" };

type Props = { section: Section; opening: Plan | null; access: ModuleAccess };

export function SectionView({ section, opening, access }: Props) {
  const headingId = useId();
  const simulations = useSectionSimulations(section);
  return (
    <section aria-labelledby={section.title ? headingId : undefined} data-layout={section.layout} className="@container min-w-0 space-y-4">
      {opening ? <Opening plan={opening} access={access} /> : null}
      {section.title ? <h2 id={headingId} className="text-xl font-semibold text-ink [overflow-wrap:anywhere]">{section.title}</h2> : null}
      <div className={cn("grid items-start gap-6", LAYOUT_CLASS[section.layout])}>
        {section.modules.map((module) => (
          <ModuleFrame key={module.id} module={module} access={access}>
            <ModuleBody module={module} access={access} section={simulations} />
          </ModuleFrame>
        ))}
      </div>
    </section>
  );
}
