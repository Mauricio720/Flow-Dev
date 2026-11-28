import type { RouteSwitchChoice, RouteSwitchChoiceChange } from "../../terminal/routeSwitch";
import type { SessionAgent } from "../../terminal/sessionAgentCatalog";
import { requireValidChoice } from "../review/reviewStartChecks";
import type { SessionCatalogStatus } from "./sessionServiceStatus";

export type ChoiceValidation = { agents: ReadonlySet<SessionAgent>; catalog: Pick<SessionCatalogStatus, "codexStatus"> };
export type SwitchingSession = { taskId: string; agent: SessionAgent; model: string | null; effort: string | null };
type ChoiceInput = { session: SwitchingSession; choice?: RouteSwitchChoice; validation?: ChoiceValidation };

export async function routeSwitchChoiceChange({ session, choice, validation }: ChoiceInput): Promise<RouteSwitchChoiceChange> {
  const previous = { previousModel: session.model, previousEffort: session.effort };
  if (!choice) return { ...previous, chosenModel: session.model, chosenEffort: session.effort };
  if (!validation) throw new Error("route_switch_choice_validation_unavailable");
  const codex = await validation.catalog.codexStatus(session.taskId);
  requireValidChoice({ agent: session.agent, model: choice.model, effort: choice.effort }, validation.agents, codex);
  return { ...previous, chosenModel: choice.model, chosenEffort: choice.effort };
}
