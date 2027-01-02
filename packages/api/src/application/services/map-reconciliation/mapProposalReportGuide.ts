import { CONNECTION_EVIDENCE_MAX, CONNECTION_PROTOCOL_MAX, ENTITY_CODE_REFS_MAX, ENTITY_NAME_MAX, ENTITY_RESPONSIBILITY_MAX, ENTITY_TECHNOLOGY_MAX } from "../../application-map/mapLimits";

export const REPORT_RULES = [
  'Em "target", cada item usa o apelido de um alvo (t1, t2…), uma vez por alvo. Inclua um item para todo alvo listado.',
  'outcome: "created" (o alvo planejado foi construído), "changed" (mudou), "removed" (deixou de existir no código) ou "unchanged" (nada muda; operations vazio).',
  "operations aceita create_entity, update_entity, create_connection, update_connection, remove e restore, com os campos e valores do esquema.",
  '"removed" exige a operação remove no próprio alvo: sem ela, a proposta do alvo é recusada.',
  "Todo alvo já existe no mapa: atualize-o com update_entity ou update_connection usando o apelido dele, e não use create_entity para um alvo.",
  'Alvo com estado planned: se foi construído, use outcome "created" e update_entity com os arquivos em codeRefs; se não foi, use "unchanged" sem operações.',
  "Para itens existentes use os apelidos do índice (e entidades, c conexões, r removidos). O ref de um item novo não pode repetir um apelido do índice nem dos alvos.",
  "Uma conexão que sai do alvo ou chega a ele vai no item desse alvo; entre dois alvos, vai só no alvo de origem. Um alvo que é conexão aceita operações somente nela.",
  "Entidade nova, conexão com entidade nova, restauração e mudança em item que não é alvo não são aplicadas: descreva em notes, com o nome do item.",
  "Em set, omita ou use null no que não muda; para apagar um campo, liste-o em clear. codeRefs substitui a lista inteira, com caminhos relativos à pasta do repositório, sem \"..\".",
  "O Flow Dev recalcula state pelos arquivos que existem na pasta.",
  `Limites dos campos: nome até ${ENTITY_NAME_MAX} caracteres, tecnologia até ${ENTITY_TECHNOLOGY_MAX}, responsabilidade até ${ENTITY_RESPONSIBILITY_MAX}, até ${ENTITY_CODE_REFS_MAX} arquivos por entidade, protocolo até ${CONNECTION_PROTOCOL_MAX} e evidência até ${CONNECTION_EVIDENCE_MAX}.`,
];

export const REPORT_EXAMPLE = {
  targets: [
    { target: "t1", outcome: "changed", explanation: "A API passou a ler os cupons no banco.", operations: [
      { op: "update_entity", target: "t1", set: { responsibility: "Validar o cupom", codeRefs: [{ path: "src/orders/router.ts", symbol: "createOrder" }] }, clear: [] },
      { op: "create_connection", ref: "n1", source: "t1", target: "e2", fields: { type: "reads", direction: "forward", protocol: "SQL", evidence: null } },
    ] },
    { target: "t2", outcome: "unchanged", explanation: "Nada mudou neste alvo.", operations: [] },
  ],
  notes: [],
};
