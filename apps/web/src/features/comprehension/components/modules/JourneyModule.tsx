"use client";

import { useState } from "react";
import { flowLayout } from "../../flowLayout";
import { JOURNEY_HINT, JOURNEY_STEPS_LABEL } from "../../interactiveCopy";
import type { ModuleAccess, ModuleOf } from "../../moduleContract";
import { FLOW_ROW_HEIGHT, FlowConnectors } from "../FlowConnectors";
import { JourneyDetail } from "./JourneyDetail";
import { JourneyStep } from "./JourneyStep";
import { ScenarioPicker } from "./ScenarioPicker";
import { SenseLegend } from "./SenseLegend";

export function JourneyModule({ module, access }: { module: ModuleOf<"journey">; access: ModuleAccess }) {
  const [stepId, setStepId] = useState<string | null>(null);
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const rows = flowLayout(module.steps, module.edges);
  const scenario = module.scenarios.find((item) => item.id === scenarioId);
  const step = module.steps.find((item) => item.id === stepId);
  return (
    <div className="min-w-0 space-y-3">
      {module.scenarios.length ? <ScenarioPicker scenarios={module.scenarios} stepLabels={Object.fromEntries(module.steps.map((step) => [step.id, step.label]))} selected={scenarioId} access={access} onSelect={setScenarioId} /> : null}
      <SenseLegend senses={module.steps.map((step) => step.sense)} />
      <ol aria-label={JOURNEY_STEPS_LABEL} className="relative">
        <FlowConnectors placed={rows.flat()} edges={module.edges} />
        {rows.map((row) => (
          <li key={row[0]!.level} style={{ height: FLOW_ROW_HEIGHT }} className="relative">
            <ul className="flex">{row.map((placed) => <JourneyStep key={placed.node.id} placed={placed} selected={placed.node.id === stepId} inScenario={scenario ? scenario.stepIds.includes(placed.node.id) : null} onSelect={() => setStepId(placed.node.id)} />)}</ul>
          </li>
        ))}
      </ol>
      <div aria-live="polite" className="border-t border-line pt-3">
        {step ? <JourneyDetail module={module} step={step} access={access} /> : <p className="text-sm text-ink-3">{JOURNEY_HINT}</p>}
      </div>
    </div>
  );
}
