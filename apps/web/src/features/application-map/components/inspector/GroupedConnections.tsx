import type { MapView } from "../../mapContract";
import { ConnectionList } from "./ConnectionList";

type Props = { map: MapView; connectionIds: string[]; onSelect: (connectionId: string) => void };

export function GroupedConnections({ map, connectionIds, onSelect }: Props) {
  const connections = map.connections.filter((item) => item.removedAt === null && connectionIds.includes(item.id));
  return (
    <>
      <h2 className="text-[15px] font-semibold text-ink">{connections.length} conexões nesta linha</h2>
      <ConnectionList map={map} connections={connections} onSelect={onSelect} />
    </>
  );
}
