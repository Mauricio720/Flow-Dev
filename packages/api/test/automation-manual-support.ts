import { createPlanRunController } from "../src/infra/planRunComposition";
import { createPublicationController } from "../src/infra/publicationComposition";
import { createQaController } from "../src/infra/qaComposition";
import { createRegressionController } from "../src/infra/regressionComposition";
import { createReviewController } from "../src/infra/reviewComposition";
import type { composedStepWorld } from "./automation-composed-step-support";
import { AGENT, HOME_MACHINE } from "./automation-world-support";
import { workAuthorizationFor } from "./terminal-harness";

type World = Pick<Awaited<ReturnType<typeof composedStepWorld>>, "setup" | "harness" | "actor" | "scope">;
type Stage = "review" | "qa" | "regression";

export function manualControllers(world: World) {
  const { database, repositoryAccess } = world.setup;
  const { workAuthorization } = workAuthorizationFor(world.setup);
  const host = { hostId: HOME_MACHINE, env: world.harness.env, tools: { has: async () => true } };
  const plan = createPlanRunController(database, { ...host, authorization: workAuthorization });
  const review = createReviewController(database, { ...host, authorization: workAuthorization, repositories: repositoryAccess });
  const qa = createQaController(database, HOME_MACHINE, workAuthorization);
  const regression = createRegressionController(database, HOME_MACHINE, workAuthorization);
  const publication = createPublicationController(database, { ...host, workAuthorization, context: world.harness.context });
  return { plan, review, qa, regression, publication };
}

export function manualCalls(world: World) {
  const { plan, review, qa, regression, publication } = manualControllers(world);
  const input = () => ({ ...world.scope, requestKey: crypto.randomUUID() });
  const change = { ...world.scope, revision: 1 };
  const starts = {
    "plan.start": () => plan.start(world.actor, input()),
    "plan.resume": () => plan.resume(world.actor, change),
    "review.start": () => review.start(world.actor, { ...input(), reviewer: AGENT, fixes: { default: AGENT, byType: [] }, partial: false, allowOpenSessions: true }),
    "qa.start": () => qa.start(world.actor, { ...input(), qa: AGENT, executor: AGENT, confirmOpenSessions: true }),
    "regression.start": () => regression.start(world.actor, { ...input(), runner: AGENT, executor: AGENT, confirmOpenSessions: true }),
    "publication.start": () => publication.start(world.actor, { ...input(), choice: AGENT, baseBranch: "main" }),
  };
  const request = (stage: Stage, action: "accept" | "fix" | "retry" | "stop", cycle = { id: crypto.randomUUID(), revision: 1 }) => ({ review, qa, regression })[stage].request(world.actor, { ...world.scope, cycleId: cycle.id, revision: cycle.revision, action });
  const stages: Stage[] = ["review", "qa", "regression"];
  const requests = Object.fromEntries(stages.flatMap((stage) => (["accept", "fix", "retry"] as const).map((action) => [`${stage}.${action}`, () => request(stage, action)])));
  return { plan, review, qa, regression, request, refusable: { ...starts, ...requests } as Record<string, () => Promise<unknown>> };
}
