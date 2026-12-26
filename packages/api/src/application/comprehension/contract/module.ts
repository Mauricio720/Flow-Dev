import { z } from "zod";
import { casesModuleSchema } from "./modules/cases";
import { chartModuleSchema } from "./modules/chart";
import { codeModuleSchema } from "./modules/code";
import { comparisonModuleSchema } from "./modules/comparison";
import { illustrationModuleSchema } from "./modules/illustration";
import { journeyModuleSchema } from "./modules/journey";
import { mapModuleSchema } from "./modules/map";
import { screensModuleSchema } from "./modules/screens";
import { simulationModuleSchema } from "./modules/simulation";
import { storyboardModuleSchema } from "./modules/storyboard";
import { tableModuleSchema } from "./modules/table";
import { textModuleSchema } from "./modules/text";
import type { ModuleBase } from "./unit";

export type Module = z.infer<typeof moduleSchema>;
export type ModuleType = Module["type"];
export type { ModuleBase };
export const moduleSchema = z.union([textModuleSchema, tableModuleSchema, mapModuleSchema, journeyModuleSchema, simulationModuleSchema, comparisonModuleSchema, codeModuleSchema, storyboardModuleSchema, screensModuleSchema, casesModuleSchema, chartModuleSchema, illustrationModuleSchema]);
