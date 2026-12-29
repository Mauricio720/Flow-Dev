import type { AgentChoice, AgentOption } from "./terminalContract";

export function choiceNeedsAttention(agents: AgentOption[], choice: AgentChoice) {
  const agent = agents.find((candidate) => candidate.agent === choice.agent);
  if (!agent?.available || !agent.models.includes(choice.model)) return true;
  const efforts = agent.modelOptions?.find((model) => model.id === choice.model)?.efforts ?? agent.efforts;
  return !efforts.includes(choice.effort);
}
