"use client";

import type { Module, Section } from "@flow-dev/api";
import type { ModuleAccess } from "../../moduleContract";
import { moreText } from "../../stepCopy";
import { ModuleBody } from "../sections/ModuleBody";
import { ModuleFrame } from "../sections/ModuleFrame";
import { useSectionSimulations } from "../sections/useSectionSimulations";

type Props = { section: Section; withMain: boolean; access: ModuleAccess };

export function StepModules({ section, withMain, access }: Props) {
  const simulations = useSectionSimulations(section);
  const main = withMain ? section.modules[0] : undefined;
  const others = section.modules.filter((module) => module !== main);
  const show = (module: Module) => <ModuleFrame key={module.id} module={module} access={access}><ModuleBody module={module} access={access} section={simulations} /></ModuleFrame>;
  return (
    <div className="min-w-0 space-y-5">
      {main ? show(main) : null}
      {others.length ? (
        <details className="min-w-0">
          <summary className="cursor-pointer text-sm font-semibold text-ink">{moreText(others.length)}</summary>
          <div className="grid grid-cols-1 items-start gap-6 pt-4">{others.map(show)}</div>
        </details>
      ) : null}
    </div>
  );
}
