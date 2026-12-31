import { lineLabel } from "../../flowLabels";
import type { MapConnection, MapView } from "../../mapContract";
import { connectionName } from "../../mapNames";

type Props = { map: MapView; connections: MapConnection[]; onSelect: (connectionId: string) => void };

export function ConnectionList({ map, connections, onSelect }: Props) {
  return (
    <ul className="space-y-1">
      {connections.map((connection) => (
        <li key={connection.id}>
          <button type="button" onClick={() => onSelect(connection.id)} className="w-full rounded-md border border-line bg-raised px-3 py-2 text-left hover:border-ink-3">
            <span className="block text-sm text-ink">{connectionName(map, connection)}</span>
            <span className="block text-xs text-ink-2">{lineLabel([connection])}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
