import type { SessionLog } from "../application/services/terminal/sessionLog";
import type { AgentSessionRuntime } from "../application/terminal/agentSessionRuntime";
import { heavySlotDirectory } from "./machine/heavySlots";
import { heavyCommandLimit } from "./machine/machineCapacity";
import { AgentSdkSessionRuntime } from "./terminal/agentSdkSessionRuntime";
import { PathToolLocator } from "./terminal/pathToolLocator";
import { ScriptedSessionRuntime } from "./terminal/scriptedSessionRuntime";
import { scriptFromEnvironment } from "./terminal/scriptedSessionSteps";

export function selectRuntime(env: NodeJS.ProcessEnv, log: SessionLog): AgentSessionRuntime {
  const script = scriptFromEnvironment(env);
  const heavySlots = { directory: heavySlotDirectory(), limit: heavyCommandLimit(env) };
  return script ? new ScriptedSessionRuntime({ script }) : new AgentSdkSessionRuntime({ locator: new PathToolLocator(env), env, log, heavySlots });
}
