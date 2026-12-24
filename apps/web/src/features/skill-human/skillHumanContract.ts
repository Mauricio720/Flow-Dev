import type { RouterOutputs } from "@flow-dev/api";

export type SkillHumanCatalog = RouterOutputs["skillHuman"]["catalog"];
export type GuideGroup = Extract<SkillHumanCatalog, { kind: "ready" }>["groups"][number];
export type GuideType = GuideGroup["type"];
export type GuideItemView = GuideGroup["items"][number];
export type CheckoutProblem = Exclude<SkillHumanCatalog["kind"], "ready">;
export type CatalogLoad = { kind: "loaded"; catalog: SkillHumanCatalog } | { kind: "failed" };
