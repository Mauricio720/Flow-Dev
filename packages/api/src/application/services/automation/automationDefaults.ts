import type { AutomationConfig } from "./automationTypes";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { FixChoices } from "../review/reviewFixChoices";

type DefaultSources = {
  route: "tech_spec" | "direct_execution";
  review: Promise<{ reviewer: AgentChoice; fixes: FixChoices }>;
  regression: Promise<{ runner: AgentChoice; executor: AgentChoice }>;
  publication: Promise<{ choice: AgentChoice; baseBranch: string }>;
  previous?: AutomationConfig | null;
};

export async function automationDefaults(input: DefaultSources): Promise<AutomationConfig> {
  const [review, regression, publication] = await Promise.all([input.review, input.regression, input.publication]);
  return {
    roundLimit: input.previous?.roundLimit ?? 3,
    acceptCaveats: input.previous?.acceptCaveats ?? false,
    review: input.route === "direct_execution" ? null : input.previous?.review ?? review,
    qa: input.previous?.qa ?? null,
    regression: input.previous?.regression ?? regression,
    publication: input.previous?.publication ?? { choice: publication.choice, baseBranch: publication.baseBranch || "main" },
  };
}
