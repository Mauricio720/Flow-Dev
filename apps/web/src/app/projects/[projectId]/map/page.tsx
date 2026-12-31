import { MapRoute } from "./MapRoute";

export default async function MapPage({ params }: PageProps<"/projects/[projectId]/map">) {
  const { projectId } = await params;
  return <MapRoute projectId={projectId} levelId={null} />;
}
