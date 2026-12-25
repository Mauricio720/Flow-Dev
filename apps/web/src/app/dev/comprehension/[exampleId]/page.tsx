import { ExampleView } from "@/features/comprehension-examples";
import { loadExample } from "@/features/comprehension-examples/server/loadExamples";

export default async function ComprehensionExamplePage({ params }: PageProps<"/dev/comprehension/[exampleId]">) {
  const { exampleId } = await params;
  return <ExampleView example={await loadExample(exampleId)} />;
}
