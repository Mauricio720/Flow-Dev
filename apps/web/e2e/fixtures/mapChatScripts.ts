export const SYSTEM_REQUEST = "Monte o sistema distribuído: dois frontends, um gateway, um serviço, um worker, uma fila e um banco, com as ligações entre eles";
export const REMOVE_REQUEST = "Remova o Gateway";
export const ADJUST_REQUEST = "Crie a fila de avisos";
const READING_REQUEST = "monte o mapa inicial deste projeto";
export const RESTORE_REQUEST = "Traga o Gateway de volta";

const PARTS = [["admin", "Admin", "frontend"], ["banco", "Banco", "database"], ["cobranca", "Cobrança", "worker"], ["fila", "Fila de pedidos", "queue"], ["gateway", "Gateway", "backend"], ["loja", "Loja", "frontend"], ["pedidos", "Pedidos", "backend"]] as const;
const LINKS = [["loja", "gateway", "calls"], ["admin", "gateway", "calls"], ["gateway", "pedidos", "calls"], ["pedidos", "banco", "writes"], ["pedidos", "fila", "publishes"], ["cobranca", "fila", "consumes"]] as const;

function entity([ref, name, type]: (typeof PARTS)[number]) {
  return { op: "create_entity", ref, parent: null, fields: { type, name, technology: null, responsibility: null, state: null, codeRefs: [] } };
}

function connection([source, target, type]: (typeof LINKS)[number]) {
  return { op: "create_connection", ref: `${source}-${target}`, source, target, fields: { type, direction: "forward", protocol: null, evidence: null } };
}

function readPart([ref, name, type]: [string, string, string], path: string, parent: string | null = null) {
  return { op: "create_entity", ref, parent, fields: { type, name, technology: null, responsibility: null, state: null, codeRefs: [{ path, symbol: null }] } };
}

const PROJECT_PARTS = [readPart(["site", "Site", "frontend"], "apps/web/page.tsx"), readPart(["api", "API", "backend"], "apps/api/server.ts"), readPart(["orders", "Pedidos", "backend"], "apps/api/orders.ts", "api")];

function answer(match: string, message: string, operations: object[]) {
  return { match, mode: "answer", value: { kind: "changes", message, operations } };
}

export function mapChatScenario() {
  const gatewayAlias = `e${PARTS.findIndex(([ref]) => ref === "gateway") + 1}`;
  const answers = [
    answer(RESTORE_REQUEST, "O Gateway voltou com as ligações.", [{ op: "restore", target: "r1" }]),
    answer(REMOVE_REQUEST, "Confirme a remoção do Gateway.", [{ op: "remove", target: gatewayAlias }]),
    answer(SYSTEM_REQUEST, "Montei o sistema distribuído.", [...PARTS.map(entity), ...LINKS.map(connection)]),
    answer(READING_REQUEST, "Montei o mapa a partir do projeto.", [...PROJECT_PARTS, { op: "create_connection", ref: "site-api", source: "site", target: "api", fields: { type: "calls", direction: "forward", protocol: null, evidence: null } }]),
    answer(ADJUST_REQUEST, "Criei a fila.", [{ op: "create_entity", ref: "avisos", parent: null, fields: { type: "queue", name: "Avisos", technology: null, responsibility: null, state: null, codeRefs: [] } }]),
    { mode: "fail", stderr: "pedido do mapa sem roteiro no e2e" },
  ];
  return { claude: answers, codex: answers };
}
