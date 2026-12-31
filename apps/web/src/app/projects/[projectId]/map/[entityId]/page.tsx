import { MapRoute } from "../MapRoute";

export default async function MapLevelPage({ params }: PageProps<"/projects/[projectId]/map/[entityId]">) {
  const { projectId, entityId } = await params;
  return <MapRoute projectId={projectId} levelId={entityId} />;
}
