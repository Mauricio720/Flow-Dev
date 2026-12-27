// Type-only entry: safe to import from client code. Runtime lives in "@flow-dev/api/server".
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "./routers/index";

export type { AppRouter };
export type { IssueContextRequest } from "./application/github/scopedContextGateway";
export type { ManualTestView } from "./controllers/manualTestController";
export type { ExperienceContent, Unit, Block } from "./application/comprehension/experienceContent";
export type { ExperienceReport } from "./application/comprehension/experienceReport";
export type { UnitV2, Sense, Claim, Aspect, Pane, ModuleBase } from "./application/comprehension/contract/unit";
export type { Module, ModuleType } from "./application/comprehension/contract/module";
export type { Plan, Question } from "./application/comprehension/contract/plan";
export type { Goal } from "./application/comprehension/contract/steps";
export type { ReadingStep } from "./application/comprehension/readingSteps";
export type { ExperienceContentV2, Section } from "./application/comprehension/contract/content";
export type { ExperienceReportV2 } from "./application/comprehension/contract/report";
export type { SourceFile } from "./application/comprehension/comprehensionSource";
export type { ExampleSummary, ComprehensionExample } from "./application/comprehension/examples/exampleTypes";
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
