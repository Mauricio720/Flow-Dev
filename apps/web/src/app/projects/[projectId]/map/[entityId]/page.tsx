import { MapRoute } from "../MapRoute";

export default async function MapLevelPage({ params, searchParams }: PageProps<"/projects/[projectId]/map/[entityId]">) {
  const [{ projectId, entityId }, { item }] = await Promise.all([params, searchParams]);
  return <MapRoute projectId={projectId} levelId={entityId} itemId={typeof item === "string" ? item : null} />;
}
