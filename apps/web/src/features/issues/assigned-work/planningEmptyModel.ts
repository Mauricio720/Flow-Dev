import type { PlanningDetail } from "./contract";
import { planningLifecycle, type PlanningLifecycle } from "./planningModel";

type EmptyCopy = { title: string; hint: string };

const REASON_IN_BAR = "O motivo está na barra acima.";
const READER_HINT = "A decisão aparece aqui depois que a pessoa operadora pedir a análise.";
const UNAVAILABLE: EmptyCopy = { title: "Nenhuma decisão para mostrar", hint: "Atualize para ver o estado atual do planejamento." };
const COPY: Partial<Record<PlanningLifecycle, EmptyCopy>> = {
  awaiting: { title: "Ainda não há decisão", hint: "Use “Analisar próxima etapa” na barra acima. A rota recomendada aparece aqui para você revisar e aprovar." },
  in_progress: { title: "Análise em andamento", hint: "A recomendação aparece aqui quando a análise terminar." },
  failed: { title: "A análise não gerou uma decisão", hint: `${REASON_IN_BAR} A Issue publicada não foi alterada.` },
};

export function planningEmptyCopy(planning: PlanningDetail, reader: boolean): EmptyCopy {
  const lifecycle = planningLifecycle(planning) ?? "unknown";
  const copy = COPY[lifecycle];
  if (!copy) return UNAVAILABLE;
  if (lifecycle === "in_progress") return copy;
  if (reader) return { title: copy.title, hint: READER_HINT };
  if (lifecycle === "awaiting" && !planning.eligibility.canStart) return { title: copy.title, hint: REASON_IN_BAR };
  return copy;
}
