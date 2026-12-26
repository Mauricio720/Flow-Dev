import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { AutomationConfig, AutomationStage } from "./automationTypes";

export type AutomationChoiceEntry = { stage: AutomationStage; field: string; choice: AgentChoice; type?: string };

export function automationChoiceEntries(config: AutomationConfig, locked: AutomationStage[]) {
  const regression: AutomationChoiceEntry[] = [{ stage: "regression", field: "regression.runner", choice: config.regression.runner }, { stage: "regression", field: "regression.executor", choice: config.regression.executor }];
  const publication: AutomationChoiceEntry = { stage: "publication", field: "publication.choice", choice: config.publication.choice };
  return [...reviewEntries(config), ...qaEntries(config), ...regression, publication].filter((entry) => !locked.includes(entry.stage));
}

function reviewEntries({ review }: AutomationConfig): AutomationChoiceEntry[] {
  if (!review) return [];
  const fixes = [{ type: "Padrão", choice: review.fixes.default }, ...review.fixes.byType];
  return [{ stage: "review", field: "review.reviewer", choice: review.reviewer }, ...fixes.map(({ type, choice }) => ({ stage: "review" as const, field: "review.fixes", type, choice }))];
}

function qaEntries({ qa }: AutomationConfig): AutomationChoiceEntry[] {
  if (!qa) return [];
  return [{ stage: "qa", field: "qa.qa", choice: qa.qa }, { stage: "qa", field: "qa.executor", choice: qa.executor }];
}
