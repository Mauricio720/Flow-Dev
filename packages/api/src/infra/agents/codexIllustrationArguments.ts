import type { AgentChoice } from "../../application/agents/agentTypes";

const DISABLED_FEATURES = ["shell_tool", "unified_exec", "multi_agent", "multi_agent_v2", "apps", "browser_use", "browser_use_external", "computer_use", "view_image", "skill_search", "plugins", "hooks", "goals", "memories", "tool_suggest", "sleep_tool", "shell_snapshot"];

export function codexIllustrationArguments(input: { choice: AgentChoice; workDirectory: string; schemaPath: string }) {
  return ["exec", "--ephemeral", "--skip-git-repo-check", "--ignore-user-config", "--ignore-rules", "-C", input.workDirectory, "-s", "read-only", "--output-schema", input.schemaPath, "--json", "-m", input.choice.model, "-c", `model_reasoning_effort=${input.choice.effort}`, "-c", 'web_search="disabled"', "--enable", "image_generation", ...DISABLED_FEATURES.flatMap((feature) => ["--disable", feature]), "-"];
}
