import { MapRoute } from "./MapRoute";

export default async function MapPage({ params, searchParams }: PageProps<"/projects/[projectId]/map">) {
  const [{ projectId }, { item }] = await Promise.all([params, searchParams]);
  return <MapRoute projectId={projectId} levelId={null} itemId={typeof item === "string" ? item : null} />;
}
