import { automationConfigSchema } from "../../../schemas/automation";
import { TaskError } from "../tasks/taskErrors";
import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationConfig } from "./automationTypes";

const INVALID_CONFIG_MESSAGE = "A configuração da automação é inválida.";

export function parseAutomationConfig(config: unknown): AutomationConfig {
  const parsed = automationConfigSchema.safeParse(config);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  const field = issue?.path.join(".") || "config";
  const message = field === "publication.baseBranch" && issue ? issue.message : INVALID_CONFIG_MESSAGE;
  throw new TaskError("automation_config_invalid", { field, message });
}

export function requireStageShape(route: AutomationSituation["route"], config: AutomationConfig) {
  if (route === "direct" && config.review !== null) throw new TaskError("automation_config_invalid", { field: "review", message: "A Revisão não se aplica à Execução direta." });
  if (route === "plan" && config.review === null) throw new TaskError("automation_config_invalid", { field: "review", message: "Escolha quem revisa a feature." });
}
