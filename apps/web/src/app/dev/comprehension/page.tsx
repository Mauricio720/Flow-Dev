import { ExampleList } from "@/features/comprehension-examples";
import { loadExampleList, loadSimulationBase } from "@/features/comprehension-examples/server/loadExamples";

export default async function ComprehensionExamplesPage() {
  const [examples, simulationBase] = await Promise.all([loadExampleList(), loadSimulationBase()]);
  return <ExampleList examples={examples} simulationBase={simulationBase} />;
}
