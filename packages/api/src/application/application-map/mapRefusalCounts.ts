import type { MapWriteSummary } from "./mapResult";

const REASONS: [string, string][] = [
  ["Outra pessoa mudou", "conflict"], ["A mudança criaria um ciclo", "cycle"],
  ["O mapa atingiu o limite de 300", "entity_limit"], ["O mapa atingiu o limite de 600", "connection_limit"],
  ["Uma conexão precisa ligar", "self_connection"], ["Traga ", "restore_dependency"],
  ["A entidade de referência ", "entity_reference_missing"], ["A conexão depende de referência", "connection_dependency_missing"],
  ["A referência não foi encontrada", "reference_not_found"], ["A entidade não foi encontrada", "entity_not_found"],
  ["A conexão não foi encontrada", "connection_not_found"], ["O item não foi encontrado", "item_not_found"],
  ["Tipo de entidade", "invalid_entity_type"], ["Tipo de conexão", "invalid_connection_type"],
  ["Direção da conexão", "invalid_direction"], ["Estado da entidade", "invalid_state"],
  ["O nome deve", "invalid_name"], ["A tecnologia deve", "invalid_technology"],
  ["A responsabilidade deve", "invalid_responsibility"], ["Informe até", "invalid_code_refs"],
  ["A leitura inicial vai", "depth_limit"], ["O protocolo deve", "invalid_protocol"], ["A evidência deve", "invalid_evidence"],
];

export function summarizeMapWrite(applied: number, refused: { reason: string }[]): MapWriteSummary {
  const counts: Record<string, number> = {};
  for (const item of refused) {
    const code = REASONS.find(([prefix]) => item.reason.startsWith(prefix))?.[1] ?? "other";
    counts[code] = (counts[code] ?? 0) + 1;
  }
  return { applied, refused: counts };
}
