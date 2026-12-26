import type { Module } from "@flow-dev/api";
import type { ModuleAccess } from "../../moduleContract";
import { CasesModule } from "../modules/CasesModule";
import { ChartModule } from "../modules/ChartModule";
import { CodeModule } from "../modules/CodeModule";
import { ComparisonModule } from "../modules/ComparisonModule";
import { IllustrationModule } from "../modules/IllustrationModule";
import { JourneyModule } from "../modules/JourneyModule";
import { MapModule } from "../modules/MapModule";
import { ScreensModule } from "../modules/ScreensModule";
import { SimulationModule } from "../modules/SimulationModule";
import { StoryboardModule } from "../modules/StoryboardModule";
import { TableModule } from "../modules/TableModule";
import { TextModule } from "../modules/TextModule";
import type { SectionSimulations } from "./useSectionSimulations";

export type ModuleBodyProps = { module: Module; access: ModuleAccess; section: SectionSimulations };

const unhandled = (module: never) => module;

export function ModuleBody({ module, access, section }: ModuleBodyProps) {
  if (module.type === "map") return <MapModule module={module} access={access} results={section.resultsFor(module.id)} />;
  if (module.type === "simulation") return <SimulationModule module={module} access={access} selection={section.selections[module.id]} onChange={section.select(module.id)} />;
  if (module.type === "journey") return <JourneyModule module={module} access={access} />;
  if (module.type === "comparison") return <ComparisonModule module={module} access={access} />;
  if (module.type === "code") return <CodeModule module={module} access={access} />;
  if (module.type === "text") return <TextModule module={module} />;
  if (module.type === "table") return <TableModule module={module} access={access} />;
  if (module.type === "chart") return <ChartModule module={module} access={access} />;
  if (module.type === "storyboard") return <StoryboardModule module={module} access={access} />;
  if (module.type === "screens") return <ScreensModule module={module} access={access} />;
  if (module.type === "cases") return <CasesModule module={module} access={access} />;
  if (module.type === "illustration") return <IllustrationModule module={module} access={access} />;
  return unhandled(module);
}
