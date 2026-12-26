export type NotificationEventCode = "EV-01" | "EV-02" | "EV-03" | "EV-04" | "EV-05" | "EV-06" | "EV-07" | "EV-08" | "EV-09" | "EV-10" | "EV-11" | "EV-12" | "EV-13" | "EV-14" | "EV-15" | "EV-16" | "EV-17" | "EV-18" | "EV-19" | "EV-20" | "EV-21" | "EV-22" | "EV-23" | "EV-24" | "EV-25" | "EV-26" | "EV-27" | "EV-28" | "EV-29";
export type NotificationGroup = "waiting" | "completed" | "failures";
export const NOTIFICATION_GROUPS: NotificationGroup[] = ["waiting", "completed", "failures"];
export type NotificationCatalogEntry = { group: NotificationGroup; subject: string; action: string; channels?: readonly ["bell"] };
export const NOTIFICATION_CATALOG: Record<NotificationEventCode, NotificationCatalogEntry> = {
  "EV-01": { group: "waiting", subject: "o planejamento está pronto para aprovação", action: "Aprove o planejamento para continuar." },
  "EV-02": { group: "waiting", subject: "o agente fez uma pergunta", action: "Responda à pergunta no trabalho." },
  "EV-03": { group: "waiting", subject: "os critérios de aceite aguardam sua aprovação", action: "Revise os critérios de aceite." },
  "EV-04": { group: "waiting", subject: "o agente sugeriu trocar de rota", action: "Revise a sugestão de troca de rota." },
  "EV-05": { group: "waiting", subject: "a review terminou com ressalvas", action: "Revise as ressalvas no trabalho." },
  "EV-06": { group: "completed", subject: "a spec está pronta para revisão", action: "Revise a spec no trabalho." },
  "EV-07": { group: "completed", subject: "as tarefas foram geradas", action: "Revise as tarefas e inicie a execução." },
  "EV-08": { group: "completed", subject: "a execução terminou, você pode iniciar a review", action: "Inicie a review do trabalho." },
  "EV-09": { group: "completed", subject: "a execução direta terminou, você pode iniciar a review", action: "Inicie a review do trabalho." },
  "EV-10": { group: "completed", subject: "a review foi aprovada, aceite para publicar", action: "Aceite a review para publicar." },
  "EV-11": { group: "completed", subject: "o pull request foi aberto", action: "Abra o pull request." },
  "EV-12": { group: "failures", subject: "o planejamento falhou", action: "Revise o planejamento e tente novamente." },
  "EV-13": { group: "failures", subject: "a sessão não conseguiu abrir", action: "Tente abrir a sessão novamente." },
  "EV-14": { group: "failures", subject: "o plano de execução foi pausado", action: "Revise o plano de execução." },
  "EV-15": { group: "failures", subject: "a review falhou", action: "Revise a review e retome o trabalho." },
  "EV-16": { group: "failures", subject: "a publicação foi bloqueada", action: "Revise a publicação e tente novamente." },
  "EV-17": { group: "completed", subject: "o QA aprovou o trabalho", action: "Consulte o trabalho no Flow Dev." },
  "EV-18": { group: "waiting", subject: "o QA terminou com ressalvas", action: "Revise as ressalvas no trabalho." },
  "EV-19": { group: "failures", subject: "o QA falhou", action: "Revise o QA e retome o trabalho." },
  "EV-20": { group: "failures", subject: "a conta de IA atingiu o limite de uso", action: "Consulte o limite de uso no trabalho." },
  "EV-21": { group: "failures", subject: "a sessão foi interrompida", action: "Verifique a sessão no trabalho." },
  "EV-22": { group: "completed", subject: "as instruções de teste manual estão prontas", action: "Siga as instruções na aba Teste manual." },
  "EV-23": { group: "completed", subject: "a revisão da execução aprovou, você pode publicar", action: "Publique o trabalho." },
  "EV-24": { group: "waiting", subject: "a revisão da execução encontrou bloqueio", action: "Decida o bloqueio da revisão da execução no trabalho." },
  "EV-25": { group: "completed", subject: "a Regressão aprovou o trabalho", action: "Consulte o relatório da Regressão no trabalho." },
  "EV-26": { group: "waiting", subject: "a Regressão encontrou quebras da feature", action: "Revise as quebras da Regressão e decida se quer corrigir ou aceitar." },
  "EV-27": { group: "failures", subject: "a Regressão falhou", action: "Revise o motivo e tente a Regressão novamente." },
  "EV-28": { group: "failures", subject: "a conta de IA atingiu o limite e o trabalho trocou de conta", action: "Acompanhe a sessão nova no trabalho.", channels: ["bell"] },
  "EV-29": { group: "waiting", subject: "a automação pausou", action: "Revise o motivo da pausa no trabalho." },
};

export const isBellOnly = (code: NotificationEventCode) => NOTIFICATION_CATALOG[code].channels !== undefined;
