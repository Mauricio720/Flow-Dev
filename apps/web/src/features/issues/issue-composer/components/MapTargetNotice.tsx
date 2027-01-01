import Link from "next/link";
import { Button } from "@/components/ui/button";
import { projectMapPath } from "@/lib/navigation/projectRoutes";
import type { MapGate } from "../reviewGate";

const REQUIRED_NOTE = "O projeto tem mapa: diga quais partes esta issue cria, altera, remove ou investiga.";
const REMOVED_NOTE = "Saíram do mapa:";
const REMOVED_ACTION_NOTE = "Tire ou troque cada um para publicar.";
const EMPTY_MAP_NOTE = "Este projeto ainda não tem mapa. A Issue pode ser criada sem alvo.";
const ADD_ACTION = "Adicionar alvo";
const REPLACE_ACTION = "Ajustar alvos";
const BUILD_MAP_ACTION = "Montar mapa do projeto";

type Props = { gate: MapGate; projectId: string; onFix: () => void };

function gateNote(gate: MapGate) {
  if (gate.kind === "required") return REQUIRED_NOTE;
  if (gate.kind === "empty_map") return EMPTY_MAP_NOTE;
  return `${REMOVED_NOTE} ${gate.names.map((name) => `“${name}”`).join(", ")}. ${REMOVED_ACTION_NOTE}`;
}

export function MapTargetNotice({ gate, projectId, onFix }: Props) {
  return (
    <section aria-label="Alvos e mapa" className="space-y-2 border-t border-line bg-clarify-wash/40 px-5 py-3.5">
      <p className="text-sm text-clarify-ink [overflow-wrap:anywhere]">{gateNote(gate)}</p>
      {gate.kind === "empty_map"
        ? <Button variant="secondary" size="sm" asChild><Link href={projectMapPath(projectId)}>{BUILD_MAP_ACTION}</Link></Button>
        : <Button type="button" variant="secondary" size="sm" onClick={onFix}>{gate.kind === "required" ? ADD_ACTION : REPLACE_ACTION}</Button>}
    </section>
  );
}
