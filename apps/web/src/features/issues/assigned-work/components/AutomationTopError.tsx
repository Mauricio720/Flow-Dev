import type { AutomationFailure } from "../hooks/useAutomationForm";

const FIELDS_WITH_OWN_MESSAGE = ["review.reviewer", "review.fixes", "qa.qa", "qa.executor", "regression.runner", "regression.executor", "publication.choice", "publication.baseBranch"];

export function AutomationTopError({ failure }: { failure: AutomationFailure | null }) {
  if (!failure || !failure.message || FIELDS_WITH_OWN_MESSAGE.includes(failure.field ?? "")) return null;
  return <p role="alert" className="text-sm text-destructive">{failure.message}</p>;
}
