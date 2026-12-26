import { trpc } from "@/lib/trpc/client";
import type { AutomationConfig, AutomationStartBody } from "./automationContract";
import type { TerminalScope } from "./terminalContract";

export const fetchAutomation = (scope: TerminalScope) => trpc.tasks.automation.get.query(scope);
export const startAutomation = (scope: TerminalScope, body: AutomationStartBody) => trpc.tasks.automation.start.mutate({ ...scope, ...body });
export const pauseAutomation = (scope: TerminalScope, revision: number) => trpc.tasks.automation.pause.mutate({ ...scope, revision });
export const resumeAutomation = (scope: TerminalScope, revision: number) => trpc.tasks.automation.resume.mutate({ ...scope, revision });
export const cancelAutomation = (scope: TerminalScope, revision: number) => trpc.tasks.automation.cancel.mutate({ ...scope, revision });
export const updateAutomation = (scope: TerminalScope, revision: number, config: AutomationConfig) => trpc.tasks.automation.update.mutate({ ...scope, revision, config });
