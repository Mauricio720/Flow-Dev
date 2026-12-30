import type { SessionLog } from "../../application/services/terminal/sessionLog";
import type { RuntimeHandlers } from "../../application/terminal/agentSessionRuntime";
import type { PermissionMode } from "../../application/terminal/sessionInteraction";
import type { SlotPool } from "../machine/heavySlots";

export type AgentSdkSetup = { sessionId: string; cwd: string; contextDir: string; permissionMode: PermissionMode; handlers: RuntimeHandlers; firstMessage: string; resumeId?: string; model?: string; effort?: string; credentialHome?: string };
export type AgentSdkDeps = { locate: () => Promise<string | null>; env: NodeJS.ProcessEnv; log: SessionLog; heavySlots?: SlotPool };
