import type { AutomationEventView } from "./automationContract";
import { AUTOMATION_STAGE_NAMES, AUTOMATION_STAGE_OBJECTS, roundText } from "./automationCopy";
import { dayAndMinute } from "./routeSwitchCopy";

const EVENT_TEXT: Record<string, (event: AutomationEventView) => string> = {
  accepted: (event) => event.detail ?? `Aceite ${AUTOMATION_STAGE_OBJECTS[event.stage]} pela automação`,
  fix_requested: (event) => `Correção ${AUTOMATION_STAGE_OBJECTS[event.stage]} pedida pela automação`,
  retried: (event) => `Nova tentativa ${AUTOMATION_STAGE_OBJECTS[event.stage]} pela automação`,
  paused: (event) => event.detail ?? "Automação pausada",
  resumed: () => "Automação retomada",
  config_changed: () => "Configuração alterada",
};

export function automationEventText(event: AutomationEventView): string {
  const round = event.round === null ? [] : [roundText(event.round)];
  return [EVENT_TEXT[event.kind]?.(event) ?? event.kind, AUTOMATION_STAGE_NAMES[event.stage], ...round, dayAndMinute(event.createdAt)].join(" · ");
}
