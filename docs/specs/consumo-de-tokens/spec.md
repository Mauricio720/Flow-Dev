# Spec: Consumo de tokens e limites das assinaturas dentro do Flow Dev

> **Status:** Em revisão · **Data:** 2026-12-16 · **Nível:** L3 spec completa · **Origem:** Issue #48 (rota PRD, complexidade Alta)
> **Contexto lido:** `apps/web/PRODUCT.md` (Contas de IA, sessões); spec `contas-de-assinatura-por-trabalho` (Issue #6, que deixou "mostrar o uso ou o limite restante de cada conta" como sugestão); `infra/database/schema/agentAccounts.ts`, `schema/tasks/terminal.ts`, `schema/tasks/sessionInteraction.ts` (`terminal_session_hosts`); `CodexCatalogPublisher`/`CodexCatalogStep`/`refreshCodexAccountCatalogs` e `LocalCodexCatalogProbe`; `infra/sessionWorkerParts.ts`; `agentSdkSession.ts`, `agentSdkMessages.ts`, `codexSessionEvents.ts`, `agentSessionRuntime.ts` (`RuntimeHandlers`); telas `AgentAccountsPage`/`AgentAccountRow`, `WorkAccountSelect`, `SessionDialogPanel`, `SessionAccountLabel`; tipos do `@anthropic-ai/claude-agent-sdk` 0.3.330; protocolo do `codex app-server` 0.159.3 (`generate-ts`); leituras reais feitas nesta sessão (ver §11).

## Resumo para revisão

- **O que muda:**
  - A página "Contas de IA" passa a mostrar, para cada conta do Claude Code e do Codex e para o "Login padrão desta máquina", o percentual usado de cada janela de limite (5 h, semana, por modelo), com o horário de reinício, e o uso adicional (créditos, limite mensal).
  - Em "Contas deste trabalho", a conta escolhida mostra um resumo desses limites.
  - Cada sessão do trabalho mostra os tokens gastos: total, entrada, cache e saída. Os números são atualizados a cada resposta do agente.
- **Por quê:** hoje, para saber quanto resta da assinatura, é preciso abrir o claude.ai ou o site da OpenAI, e não há como saber quanto cada sessão gastou.
- **Decisões principais:**
  - **DEC-01:** os limites vêm dos próprios CLIs (`/usage` do SDK do Claude, `account/rateLimits/read` do Codex), sem ler credenciais.
  - **DEC-02:** o serviço de sessões consulta os limites a cada 2 min.
  - **DEC-03:** os tokens da sessão vêm dos totais acumulados que os agentes já emitem.
  - **DEC-04:** uma tabela nova guarda a última leitura de cada conta, e colunas novas na sessão guardam os tokens.
- **Riscos principais:**
  - a consulta do Claude é experimental: se mudar, a conta mostra "Limites indisponíveis" e o resto continua (aceito pelo usuário);
  - as janelas do Codex variam por plano: o rótulo vem da duração informada.
- **Como vamos verificar:**
  - leitura dos limites com dublês dos CLIs;
  - DAO e regras de visibilidade contra o Postgres de teste real;
  - normalização dos tokens com mensagens gravadas dos dois agentes;
  - componentes com RTL;
  - e2e da página de contas e do diálogo da sessão com o runtime roteirizado.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

O Flow Dev roda as sessões de agente do trabalho (rota, Gerar tarefas, itens do plano, revisão, QA, teste manual, publicação) com contas de assinatura do Claude Code e do Codex. A pessoa cadastra essas contas em "Contas de IA" e escolhe uma por provedor em cada trabalho. Sem escolha, a sessão usa o "Login padrão desta máquina".

Cada assinatura tem limites de uso em janelas de tempo: no Claude, uma janela de 5 h e uma semanal; no Codex, janelas que mudam por plano. Algumas contas também têm uso adicional pago. Hoje a única forma de ver quanto já foi usado é sair do Flow Dev e abrir a tela de uso do provedor (a imagem anexada à Issue mostra a do claude.ai: "Sessão atual 0%", "Esta semana 18%", "Reinicia terça-feira, 11:00"). Também não há como saber quanto cada sessão do Flow Dev gastou. Quando a conta estoura, a sessão para com o aviso de limite, sem que a pessoa tenha visto antes que estava perto do fim.

## 2. Usuários e papéis

- **Dona da conta:** vê os limites das próprias contas em "Contas de IA" e, quando opera o trabalho, ao lado da conta escolhida.
- **Pessoa com acesso ao Flow Dev:** vê os limites do "Login padrão desta máquina", que não pertence a ninguém.
- **Pessoa operadora do trabalho:** vê, em "Contas deste trabalho", o resumo dos limites da conta escolhida (é sempre dela ou o login padrão).
- **Membro que só lê o trabalho:** vê os tokens de cada sessão que já consegue ver. Não vê limites de nenhuma conta.
- **Administrador:** nenhum poder extra. Não vê os limites das contas de outras pessoas.

## 3. Objetivos

- **G1:** saber, sem sair do Flow Dev, quanto de cada janela de limite cada conta já usou e quando ela reinicia, nos dois provedores e no login padrão.
- **G2:** saber o estado do uso adicional pago de cada conta.
- **G3:** saber quantos tokens cada sessão do trabalho gastou, enquanto ela roda e depois que termina.

## 4. Fora de escopo

- **Custo em dinheiro por sessão:** não foi pedido; numa assinatura, o custo estimado em dólares do SDK não é o que a pessoa paga.
- **Total de tokens por trabalho:** na pergunta sobre o consumo por sessão, o usuário escolheu só o valor de cada sessão (ver Sugestões).
- **Consumo do Issue Author e do Planejamento:** não são sessões do trabalho. Eles rodam no login padrão, e o gasto deles já aparece nos limites dessa conta.
- **Comprar créditos, mudar de plano ou usar créditos de reinício:** a tela só mostra; ações de cobrança ficam no site do provedor.
- **Aviso automático de limite próximo (notificação, e-mail, Telegram):** não foi pedido (ver Sugestões).
- **Botão "Atualizar agora":** o usuário escolheu a leitura automática a cada 2 min (ver Sugestões).
- **Histórico do uso ao longo do tempo (gráfico por dia):** não foi pedido. Só a última leitura importa.
- **Contas por chave de API:** o Flow Dev só trabalha com assinaturas. Se o login padrão estiver numa chave de API, ele aparece como "sem limites de assinatura" (REQ-007).

## 5. Histórias de usuário

### US-01 — Ver os limites das minhas contas (P1)
Como pessoa que usa o Flow Dev com várias assinaturas, quero ver em "Contas de IA" quanto cada conta já usou de cada janela e quando ela reinicia, para escolher a conta certa antes de abrir um trabalho.
- **Por que P1:** é o pedido central da Issue e substitui a visita ao site do provedor.
- **Teste independente:** abrir "Contas de IA" com contas logadas, sem abrir nenhum trabalho.
- **Cenários de aceite:**
  1. **Dado** que Ana tem a conta "Pessoal" (Claude, Pro) logada, cuja última leitura informou 5 h em 14% com reinício às 18:49 e semana em 18% com reinício em 22/12 às 10:59, **quando** ela abre "Contas de IA", **então** a linha de "Pessoal" mostra "Janela de 5 h · 14% · reinicia hoje às 18:49", "Semana · 18% · reinicia ter., 22/12 às 10:59" e "Lido às 16:02".
  2. **Dado** que Ana tem "Codex A" (plano free), cuja leitura informou uma única janela de 30 dias em 100%, **quando** ela abre a página, **então** a linha mostra "30 dias · 100% · reinicia …" e nenhuma janela de 5 h ou semana inventada.
  3. **Dado** que "Pessoal" está "Deslogada", **quando** Ana abre a página, **então** a linha mostra "Faça login para ver os limites", sem números antigos.
  4. **Dado** que a última tentativa de leitura de "Pessoal" falhou às 16:04 e a anterior deu certo às 16:02, **quando** Ana abre a página, **então** a linha mostra os números de 16:02 com "Lido às 16:02" e o aviso "Não foi possível atualizar às 16:04: <motivo>".

### US-02 — Ver o uso adicional (P2)
Como dona de uma conta com uso adicional, quero ver se ele está ligado, quanto já gastei e qual é o limite, para não ser cobrada sem perceber.
- **Por que P2:** o usuário pediu, mas poucas contas têm uso adicional ligado.
- **Teste independente:** uma conta do Claude com uso adicional ligado e uma do Codex com créditos, só pela página.
- **Cenários de aceite:**
  1. **Dado** que a leitura de "Pessoal" informou uso adicional ligado, com limite mensal de 50,00 USD, 12,50 USD usados e 25%, **quando** Ana abre a página, **então** a linha mostra "Uso adicional · 12,50 de 50,00 USD (25%) neste mês".
  2. **Dado** que a leitura informou uso adicional desligado, **quando** Ana abre a página, **então** a linha mostra "Uso adicional · desligado".
  3. **Dado** que a leitura de "Codex A" informou créditos com saldo "120" e limite de gasto de 40 com 10 usados e reinício em 01/01, **quando** Ana abre a página, **então** a linha mostra "Créditos · saldo 120" e "Limite de gasto · 10 de 40 · reinicia 01/01".

### US-03 — Ver os limites do login padrão (P1)
Como pessoa com acesso ao Flow Dev, quero ver os limites do "Login padrão desta máquina", porque as sessões sem conta escolhida (e o Issue Author e o Planejamento) gastam essa assinatura.
- **Por que P1:** o login padrão é a conta usada quando ninguém escolhe outra, e o usuário o incluiu no escopo.
- **Teste independente:** abrir "Contas de IA" sem nenhuma conta cadastrada.
- **Cenários de aceite:**
  1. **Dado** que Bruno não tem contas cadastradas e o login padrão do Claude leu semana em 40%, **quando** ele abre "Contas de IA", **então** vê o cartão "Login padrão desta máquina" com "Claude Code" e "Semana · 40% · …", sem e-mail nem plano.
  2. **Dado** que o Codex não está instalado nesta máquina, **quando** Bruno abre a página, **então** o cartão mostra, para o Codex, "Codex não encontrado nesta máquina".
  3. **Dado** que o login padrão do Claude usa uma chave de API, **quando** a página abre, **então** mostra "Este login não tem limites de assinatura".

### US-04 — Ver os limites ao escolher a conta do trabalho (P2)
Como pessoa operadora, quero ver na seção "Contas deste trabalho" o resumo dos limites da conta escolhida, para trocar de conta sem sair do trabalho quando ela estiver perto do fim.
- **Por que P2:** o mesmo dado de US-01, num segundo lugar.
- **Teste independente:** abrir um trabalho como operadora com uma conta escolhida.
- **Cenários de aceite:**
  1. **Dado** que Ana opera o trabalho #48 com "Pessoal" escolhida no Claude, **quando** ela abre a seção, **então** vê, abaixo da escolha do Claude, "Janela de 5 h · 14% · Semana · 18%" e "Lido às 16:02".
  2. **Dado** que Ana troca a escolha do Claude para "Login padrão desta máquina", **quando** a troca é salva, **então** o resumo passa a mostrar os limites do login padrão.
  3. **Dado** que Carlos só lê o trabalho #48, **quando** ele abre a tela, **então** não vê resumo de limites (ele já não vê a seção hoje).

### US-05 — Ver os tokens de cada sessão (P1)
Como pessoa que acompanha um trabalho, quero ver quantos tokens cada sessão gastou, para saber quais etapas consomem mais da assinatura.
- **Por que P1:** pedido explícito da Issue, confirmado como obrigatório.
- **Teste independente:** abrir o diálogo de uma sessão do plano que já respondeu.
- **Cenários de aceite:**
  1. **Dado** que a sessão "Itens 01–02" do Claude terminou uma resposta com 1.200 tokens de entrada, 250.000 de cache lido, 8.000 de cache gravado e 3.400 de saída, **quando** Ana abre o diálogo da sessão, **então** vê "Tokens · 262.600 no total" e "Entrada 1.200 · Cache 258.000 · Saída 3.400".
  2. **Dado** que a sessão continua e termina outra resposta, **quando** a resposta termina, **então** os números aumentam em até 5 s, sem reabrir o diálogo.
  3. **Dado** que a sessão abriu e ainda não terminou nenhuma resposta, **quando** Ana abre o diálogo, **então** vê "Tokens · aguardando a primeira resposta".
  4. **Dado** que Carlos só lê o trabalho, **quando** ele abre a mesma sessão, **então** vê os mesmos números de tokens, mas nenhum limite de conta.

## 6. Requisitos funcionais

**Leitura dos limites**
- **REQ-001** (US-01, US-03): ENQUANTO o serviço de sessões desta máquina estiver rodando, o sistema DEVE ler a cada 2 min os limites de cada conta ativa e logada desta máquina e do login padrão de cada provedor.
- **REQ-002** (US-01): QUANDO uma leitura der certo, o sistema DEVE guardar, por conta, as janelas (rótulo, percentual usado de 0 a 100, horário de reinício), o uso adicional e a hora da leitura, substituindo a leitura anterior.
- **REQ-003** (US-01): SE uma leitura falhar, ENTÃO o sistema DEVE manter os números da última leitura bem-sucedida e registrar a hora e o motivo da falha.
- **REQ-004** (US-01): A leitura dos limites NÃO DEVE gastar tokens da assinatura (nenhuma mensagem enviada ao modelo) nem criar conversa no histórico do agente.
- **REQ-005** (US-01): SE uma conta ficar deslogada ou for removida, ENTÃO o sistema DEVE parar de ler os limites dela e deixar de exibir os números guardados.

**Exibição dos limites**
- **REQ-006** (US-01): O sistema DEVE mostrar cada janela informada pelo provedor como "<rótulo> · <percentual inteiro>% · reinicia <quando>", na ordem: janela mais curta primeiro, janelas por modelo depois da janela geral de mesma duração.
- **REQ-007** (US-03): SE o provedor informar que o login não tem limites de assinatura, ENTÃO o sistema DEVE mostrar "Este login não tem limites de assinatura".
- **REQ-008** (US-01): O sistema DEVE mostrar a hora da última leitura bem-sucedida ("Lido às HH:MM", com a data quando não for hoje).
- **REQ-009** (US-01): SE a última tentativa tiver falhado, ENTÃO o sistema DEVE mostrar "Não foi possível atualizar às HH:MM: <motivo>" junto com os números anteriores.
- **REQ-010** (US-01): SE uma conta logada ainda não tiver nenhuma leitura bem-sucedida, ENTÃO o sistema DEVE mostrar "Lendo os limites…" ou, se já houve falha, só o aviso de REQ-009.
- **REQ-011** (US-02): ONDE a conta do Claude informar uso adicional, o sistema DEVE mostrar se ele está ligado e, se estiver, o valor usado, o limite mensal e o percentual, na moeda e com as casas decimais informadas.
- **REQ-012** (US-02): ONDE a conta do Codex informar créditos ou limite de gasto, o sistema DEVE mostrar o saldo (ou "ilimitado", ou "sem créditos") e o limite de gasto com o valor usado e o reinício.
- **REQ-013** (US-03): O sistema DEVE mostrar em "Contas de IA", para qualquer pessoa com acesso ao Flow Dev, um cartão "Login padrão desta máquina" com os limites do Claude Code e do Codex, sem identidade nem plano.
- **REQ-014** (US-04): QUANDO a pessoa operadora vir "Contas deste trabalho", o sistema DEVE mostrar abaixo de cada escolha o resumo das janelas da conta escolhida (rótulo e percentual) e a hora da leitura.
- **REQ-015** (US-01, US-04): ENQUANTO a página "Contas de IA" ou a seção "Contas deste trabalho" estiver aberta, o sistema DEVE buscar de novo os limites guardados a cada 30 s.

**Tokens por sessão**
- **REQ-016** (US-05): QUANDO o agente de uma sessão do trabalho informar os totais de tokens, o sistema DEVE guardar na sessão os totais acumulados de entrada, cache lido, cache gravado e saída.
- **REQ-017** (US-05): O sistema DEVE mostrar no diálogo de cada sessão "Tokens · <total> no total" e "Entrada <n> · Cache <lido + gravado> · Saída <n>", com separador de milhar.
- **REQ-018** (US-05): ENQUANTO o diálogo da sessão estiver aberto, o sistema DEVE refletir os novos totais em até 5 s depois do fim de cada resposta do agente.
- **REQ-019** (US-05): SE a sessão ainda não tiver totais, ENTÃO o sistema DEVE mostrar "Tokens · aguardando a primeira resposta" quando ela estiver aberta, e "Tokens · não registrado" quando já tiver terminado.
- **REQ-020** (US-05): QUANDO uma sessão for retomada, o sistema DEVE continuar a contagem a partir do total já guardado, sem diminuir o valor exibido.
- **REQ-021** (US-05): O sistema DEVE mostrar os tokens a todos que já podem ver a sessão.

## 7. Regras de negócio

**RN-01 — Rótulo das janelas.**

| Origem | Rótulo |
|---|---|
| Claude, janela de 5 h | "Janela de 5 h" |
| Claude, janela semanal geral | "Semana" |
| Claude, semanal por modelo (Opus, Sonnet ou nome informado) | "Semana · <modelo>" |
| Codex, por duração informada | 300 min → "Janela de 5 h"; 10.080 min → "Semana"; múltiplo de 1.440 → "<n> dias" ("1 dia" para 1.440); múltiplo de 60 → "Janela de <n> h"; outro valor → "Janela de <n> min" |
| Codex, outro limite com nome (além do principal) | "<nome do limite> · <rótulo da duração>" |
| Duração ausente | "Janela" |

"Sessão" fica reservado para as sessões do Flow Dev. A janela de 5 h nunca se chama "sessão" na tela.

**RN-02 — Percentual.** O percentual exibido é inteiro (arredondado para baixo, para não mostrar "100%" antes de bater o limite), entre 0 e 100. Valores acima de 100 aparecem como 100.

**RN-03 — Reinício.** O horário aparece no fuso do navegador: "hoje às HH:MM", "amanhã às HH:MM" ou "<dia da semana abreviado>, DD/MM às HH:MM". Sem horário informado, a parte "reinicia …" some.

**RN-04 — Tokens.**
- Total = entrada + cache lido + cache gravado + saída.
- "Entrada" conta só a entrada sem cache. Para o Codex, que informa o cache dentro da entrada, a entrada é a entrada informada menos o cache lido e o cache gravado.
- Os tokens de raciocínio do Codex já estão dentro da saída e não são somados de novo.
- O valor do Claude inclui subagentes e chamadas internas, como o próprio agente informa.

**RN-05 — Contagem que não diminui.** Os provedores mandam totais acumulados. Dentro de uma mesma execução do agente, cada total novo substitui o anterior. Se, na primeira informação depois de uma retomada, o total vier menor que o guardado, o valor guardado vira a base daquela execução e o exibido passa a ser a base mais o total informado.

**RN-06 — Visibilidade.**

| Dado | Dona da conta | Outra pessoa com acesso | Operadora do trabalho | Leitor do trabalho | Administrador |
|---|---|---|---|---|---|
| Limites de uma conta cadastrada | vê | não vê | vê (a escolha é sempre dela) | não vê | não vê |
| Limites do login padrão | vê | vê | vê | não vê no trabalho | vê |
| Tokens de uma sessão | vê se vê a sessão | — | vê | vê | conforme acesso ao trabalho |

**RN-07 — Quem é lido.** Só contas ativas (não removidas), com estado "Logada", desta máquina. O login padrão de cada provedor é lido se o CLI estiver instalado.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Duas contas cadastradas estão logadas na mesma assinatura | Cada uma mostra a própria leitura; os números coincidem | REQ-002 |
| B-02 | A leitura de uma conta demora mais de 20 s | A tentativa conta como falha ("O provedor não respondeu a tempo") e as outras contas seguem | REQ-003, NFR-02 |
| B-03 | O ciclo anterior de leitura ainda roda quando chegam os 2 min | O novo ciclo não começa; o próximo sai no horário seguinte | NFR-02 |
| B-04 | O serviço de sessões está parado há horas | A página mostra os últimos números com "Lido às …" da última leitura; nada é apagado | REQ-008 |
| B-05 | A resposta do provedor muda de formato (consulta experimental do Claude) | A leitura falha com "Formato de resposta não reconhecido" e REQ-009 vale | REQ-003 |
| B-06 | A sessão abriu num runtime de terminal externo (sem SDK) | "Tokens · não registrado" | REQ-019 |
| B-07 | Sessões abertas antes desta entrega | "Tokens · não registrado" se terminadas; se forem retomadas, passam a contar a partir da retomada | REQ-019, REQ-020 |
| B-08 | A sessão bate o limite de uso no meio de uma resposta | Os totais já informados ficam; o aviso de limite atual não muda | §9 |
| B-09 | O Codex informa vários limites (por modelo ou alias) | Cada um aparece com o nome do limite, segundo RN-01 | REQ-006 |
| B-10 | O uso adicional chega sem moeda | O valor aparece sem símbolo de moeda | REQ-011 |
| B-11 | A conta foi renomeada | Os limites continuam ligados à conta, com o novo nome | REQ-002 |
| B-12 | O total de tokens passa de 2³¹ | A contagem não estoura nem fica negativa | REQ-016 |

## 9. Comportamento que não muda

- QUANDO uma sessão bater o limite de uso, o sistema DEVE CONTINUAR A pará-la com a nota de limite e o horário de liberação de hoje, sem trocar de conta sozinho.
- QUANDO a pessoa cadastrar, verificar, renomear ou remover uma conta, o sistema DEVE CONTINUAR A seguir as mesmas regras, mensagens e controle de versão de hoje. A gravação dos limites não altera a versão da conta.
- O sistema DEVE CONTINUAR A atualizar o catálogo do Codex a cada 10 min, sem mudança de ritmo nem de conteúdo.
- O sistema DEVE CONTINUAR A esconder de quem não é dona da conta o nome e a pasta dela (Q-03 da Issue #6).
- QUANDO uma sessão abrir, retomar ou encerrar, o sistema DEVE CONTINUAR A seguir o mesmo fluxo de hoje. Uma falha ao guardar os tokens não interrompe a sessão.
- O sistema DEVE CONTINUAR A abrir as sessões e o Issue Author e o Planejamento no login padrão quando não houver conta escolhida.

## 10. Requisitos não funcionais

- **NFR-01** (privacidade): a leitura dos limites não lê nem copia credenciais (só os CLIs as usam, na pasta da conta). O que fica guardado não inclui identidade, e-mail nem o identificador de conta do provedor. Logs registram só o id interno da conta, o provedor, o resultado e a duração.
- **NFR-02** (recursos): cada leitura tem 20 s de limite. As contas são lidas uma por vez, e os ciclos nunca se sobrepõem. Com 6 contas e 2 logins padrão, o ciclo termina em até 60 s no p95, com no máximo um processo de CLI de leitura aberto por vez.
- **NFR-03** (desempenho): exibir os limites não chama o provedor; a página e a seção leem só o que foi guardado, em até 300 ms no p95 com 20 contas.
- **NFR-04** (confiabilidade): uma exceção na leitura de uma conta não interrompe as outras nem o serviço de sessões.
- **NFR-05** (acessibilidade): cada janela é lida por leitor de tela como texto completo ("Semana, 18% usado, reinicia terça-feira, 22 de dezembro, às 10:59"). A barra de progresso, se houver, é decorativa ou tem `role="progressbar"` com valor. Nenhuma informação depende só de cor.

## 11. Premissas e dependências

- **Fatos verificados em 2026-12-16:**
  - **Claude:** a consulta `usage` do SDK 0.3.330, feita com uma fila de mensagens vazia no login padrão, respondeu em 2,3 s sem enviar mensagem. Ela devolveu `subscription_type: "pro"`, `five_hour` 14% e `seven_day` 18%, cada um com `resets_at`, e `extra_usage` desligado (com `currency` e `decimal_places`).
  - **Codex:** `account/rateLimits/read` no app-server 0.159.3 respondeu em 1,3 s. Numa conta free, veio uma única janela `primary` de 43.200 min em 100%, sem `secondary`, com `credits` e `rateLimitsByLimitId`.
  - **Evento de limite do Claude:** nos transcritos das contas, o `rate_limit_event` só aparece em estouro (`rejected`) e nunca traz `utilization`. Por isso ele não serve como fonte do percentual.
- **Premissas:**
  - O `modelUsage` das mensagens `result` do Claude e o `thread/tokenUsage/updated` do Codex são cumulativos por execução, como dizem os tipos.
  - No Codex, `cachedInputTokens` e `cacheWriteInputTokens` estão dentro de `inputTokens`, e `reasoningOutputTokens` dentro de `outputTokens` (convenção da OpenAI; ver Riscos).
- **Dependências:** contas de IA e escolha por trabalho (Issue #6); serviço de sessões rodando na máquina; versões fixas do SDK (0.3.330) e do Codex (0.159.3 ou compatível).

---

# Parte 2 — Técnica

## 12. Visão geral da solução

São duas frentes independentes, que compartilham só a tela.

- **Limites (US-01 a US-04):**
  - um passo novo do serviço de sessões, no molde do `CodexCatalogStep`/`CodexCatalogPublisher`, lê cada conta pelo próprio CLI (DEC-01, DEC-02);
  - um mapeador puro normaliza as duas respostas em `UsageLimitsView` e grava numa tabela nova (DEC-04);
  - a web só lê essa tabela, com as regras de visibilidade no serviço.
- **Tokens (US-05):**
  - `RuntimeHandlers` ganha `onTokenUsage`, alimentado pelos totais acumulados que os dois agentes já emitem (DEC-03);
  - o worker grava os totais na linha da sessão, e eles chegam ao diálogo pela leitura da conversa (DEC-05).

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `UsageLimitsView` + mapeadores Claude/Codex | Normalizar respostas e aplicar RN-01/RN-02 | `packages/api/src/application/services/usage-limits/` | Novo |
| `UsageLimitsProbe` (porta) | `read({ provider, home? })` → resposta normalizada ou falha | `packages/api/src/application/usage-limits/` | Novo |
| `ClaudeUsageLimitsProbe`, `CodexUsageLimitsProbe` | Chamar o SDK e o app-server com limite de 20 s | `packages/api/src/infra/usage-limits/` | Novo |
| `UsageLimitsRefresher` + `UsageLimitsStep` | Ciclo de 2 min sem sobreposição, uma conta por vez | `application/services/usage-limits/`; ligado em `infra/sessionWorkerParts.ts` | Novo / Alterado |
| `UsageLimitsDao` (Drizzle) | Gravar leitura/falha; listar por dona + login padrão | `infra/database/dao/usage-limits/` | Novo |
| `UsageLimitsService` + controller + router | `agentAccounts.limits` e `tasks.workAccounts.limits` com RN-06 | `application/services/usage-limits/`, `controllers/`, `routers/` | Novo |
| Tokens no runtime | `onTokenUsage` no SDK e no Codex; RN-04 no mapeador | `agentSessionRuntime.ts`, `agentSdkSession.ts`, `agentSdkMessages.ts`, `codex/codexSessionEvents.ts` | Alterado |
| Gravação dos tokens | RN-05 e gravação na sessão | serviço do worker de sessões (`sessionStarter`/handlers de runtime) e DAO de sessões | Alterado |
| Runtime roteirizado | Passo que emite totais de tokens, para o e2e | `infra/terminal/scriptedSessionSteps.ts` | Alterado |
| `UsageLimitsPanel` (linha e cartão) | Janelas, uso adicional, leitura e falha | `apps/web/src/features/agent-accounts/components/` | Novo |
| `DefaultLoginLimitsCard` | Cartão do login padrão | idem | Novo |
| `WorkAccountLimitsSummary` | Resumo abaixo de cada escolha | `apps/web/src/features/issues/assigned-work/components/` | Novo |
| `SessionTokenUsage` | Linha de tokens no `SessionDialogPanel` | idem | Novo / Alterado |
| Cópias e formatação | Rótulos, RN-02/RN-03, separador de milhar | `agent-accounts/usageLimitsCopy.ts`, `assigned-work/tokenUsageCopy.ts` | Novo |

## 14. Modelo de dados

Migration `0069_usage_limits` (e `_rollback`).

**Tabela nova `agent_usage_limits`** (uma linha por conta ou por login padrão de uma máquina):

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | |
| `host_id` | text not null | máquina |
| `provider` | text not null | `claude` \| `codex` (check) |
| `account_id` | uuid null → `agent_accounts.id` on delete cascade | nulo = login padrão |
| `limits` | jsonb null | `UsageLimitsView` da última leitura boa |
| `read_at` | timestamptz null | hora da última leitura boa |
| `failed_at` | timestamptz null | hora da última falha posterior a `read_at` |
| `failure` | text null | motivo curto, em português |

Índices únicos parciais: `(account_id) where account_id is not null` e `(host_id, provider) where account_id is null`. Gravação por `insert … on conflict do update`. Uma leitura boa limpa `failed_at` e `failure`.

**Colunas novas em `task_terminal_sessions`:** `tokens_input`, `tokens_cache_read`, `tokens_cache_write` e `tokens_output`, todas `bigint` null (B-12), mais `tokens_base` jsonb null (a base de RN-05, com os quatro campos) e `tokens_at` timestamptz null.

**Dados existentes:** nenhuma linha é criada na migration. As sessões antigas ficam com tokens nulos ("não registrado", B-07). Os limites aparecem a partir do primeiro ciclo depois de reiniciar o serviço de sessões.

## 15. Interfaces e contratos

```ts
type UsageWindow = { label: string; usedPercent: number; resetsAt: string | null; minutes: number | null };
type ExtraUsage =
  | { provider: "claude"; enabled: boolean; usedCredits: number | null; monthlyLimit: number | null; utilization: number | null; currency: string | null; decimals: number | null }
  | { provider: "codex"; credits: { hasCredits: boolean; unlimited: boolean; balance: string | null } | null; spendLimit: { limit: string; used: string; resetsAt: string | null } | null };
type UsageLimitsView = { available: true; windows: UsageWindow[]; extra: ExtraUsage | null } | { available: false; reason: "no_subscription_limits" };
type UsageLimitsState =
  | { state: "needs_login" } | { state: "not_installed" }
  | { state: "pending"; failedAt: string | null; failure: string | null }
  | { state: "read"; limits: UsageLimitsView; readAt: string; failedAt: string | null; failure: string | null };

interface UsageLimitsProbe { read(input: { provider: "claude" | "codex"; home: string | null }): Promise<UsageLimitsView> } // lança UsageLimitsReadError(motivo)

// agentAccounts.limits (protegido): limites das contas da pessoa + login padrão da máquina
//   → { accounts: Array<{ accountId: string } & UsageLimitsState>; defaultLogin: Record<"claude"|"codex", UsageLimitsState> }
// tasks.workAccounts.limits (protegido, só operadora): { taskId } → Record<"claude"|"codex", UsageLimitsState>
//   FORBIDDEN quando quem chama não opera o trabalho (mesma regra de tasks.workAccounts.get)

type RuntimeTokenTotals = { input: number; cacheRead: number; cacheWrite: number; output: number };
// RuntimeHandlers.onTokenUsage?(totals: RuntimeTokenTotals): void
// Leitura da sessão: tokens: (RuntimeTokenTotals & { total: number; at: string }) | null
```

Mapeamento de origem:
- **Claude:** `rate_limits.five_hour`, `seven_day`, `seven_day_opus`, `seven_day_sonnet` e `model_scoped[]` → janelas; `extra_usage` → `ExtraUsage`; `rate_limits_available: false` → `no_subscription_limits`.
- **Codex:** `rateLimitsByLimitId` (ou `rateLimits`, se nulo) → `primary` e `secondary` de cada limite, com a duração; `credits` e `individualLimit` → `ExtraUsage`.

## 16. Fluxos principais

**Ciclo de leitura (REQ-001 a REQ-005).**
1. O `UsageLimitsStep` dispara e, se o ciclo anterior ainda roda, sai (B-03).
2. Lista as contas ativas e logadas da máquina e acrescenta o login padrão do Claude e do Codex.
3. Para cada uma, em sequência, chama a probe com 20 s de limite.
4. Se a leitura der certo, grava `limits` e `read_at` e limpa a falha. Se falhar, grava `failed_at` e `failure`, mantendo `limits` e `read_at` (REQ-003).
5. Registra um log por conta (NFR-01).

**Tokens (REQ-016 a REQ-020).**
1. O runtime emite os totais: o Claude em cada mensagem `result`, somando o `modelUsage` de todos os modelos; o Codex em cada `thread/tokenUsage/updated` da thread principal, com `tokenUsage.total`.
2. O handler do worker lê a sessão e aplica RN-05: na primeira emissão da execução, se o total vier menor que o guardado, a base passa a ser o guardado.
3. O handler grava os quatro campos e `tokens_at`. Uma falha na gravação só gera log (§9).

## 17. Decisões técnicas

### DEC-01 — Ler os limites pelos CLIs, sem credenciais
- **Decisão:** o Claude é lido pela consulta `usage` do SDK (experimental) numa consulta sem mensagem, e o Codex por `account/rateLimits/read` do app-server. Os dois rodam com a pasta da conta.
- **Alternativas consideradas:**
  - Chamar direto os endpoints de uso do claude.ai e da OpenAI com o token OAuth da conta: exigiria ler credenciais, o que quebra a DEC-01 da Issue #6 e NFR-01.
  - Usar o `rate_limit_event` das sessões: nos dados reais ele não traz percentual (§11).
  - Raspar a saída do `/usage` interativo: frágil e sem formato.
- **Consequências:**
  - A consulta do Claude pode mudar de nome ou de forma numa atualização do SDK. Ela fica isolada num adaptador com teste de contrato sobre uma resposta gravada, e a falha vira "Limites indisponíveis" (aceito pelo usuário).
  - O SDK fica fixo na versão atual, e atualizá-lo exige rodar esse teste.

### DEC-02 — Ciclo de 2 min no serviço de sessões
- **Decisão:** um passo próprio de 2 min (`USAGE_LIMITS_REFRESH_MS = 120_000`), separado do catálogo do Codex (10 min), com leitura sequencial e sem sobreposição.
- **Alternativas consideradas:**
  - Reaproveitar o passo do catálogo: o ritmo pedido é outro, e misturar as duas leituras faria uma falha de uma afetar a outra.
  - Ler sob demanda quando a tela abre: o usuário escolheu leitura automática, e a web não roda CLIs.
  - Ler em paralelo: abriria vários processos de CLI a cada 2 min.
- **Consequências:** com N contas, são N processos curtos a cada 2 min, um por vez (NFR-02). Os números ficam no máximo cerca de 2 min atrasados, mais o tempo do ciclo.

### DEC-03 — Totais de tokens vindos do agente, guardados na sessão
- **Decisão:**
  - Os números vêm do `modelUsage` das mensagens `result` (Claude) e de `thread/tokenUsage/updated` (Codex), por um handler novo e opcional em `RuntimeHandlers`.
  - Eles são gravados como colunas na linha da sessão, sobrescritas a cada emissão, com a base de RN-05.
- **Alternativas consideradas:**
  - Uma tabela de eventos de uso por resposta: daria histórico, que não foi pedido, e somar eventos arrisca contar duas vezes, porque os totais já são acumulados.
  - Ler os arquivos de transcrito do agente: depende de formato interno e da pasta da conta.
  - Usar o campo `usage` do `result`: ele cobre só o laço principal e o último turno, e o próprio SDK recomenda `modelUsage`.
- **Consequências:**
  - No Claude, os números só mudam no fim de cada resposta, e não durante ela (REQ-018 fala em "fim de cada resposta").
  - Não há como ver quanto cada resposta gastou.

### DEC-04 — Tabela própria para os limites
- **Decisão:** a tabela `agent_usage_limits` guarda os limites das contas cadastradas e dos logins padrão.
- **Alternativas consideradas:**
  - Uma coluna jsonb em `agent_accounts` e outra em `terminal_session_hosts`, como no catálogo do Codex: seriam duas formas de gravar e de ler o mesmo dado, e a gravação a cada 2 min na linha da conta correria o risco de interferir no controle de versão da renomeação e da remoção.
- **Consequências:** uma junção a mais na leitura (é pequena), e a remoção da conta é tratada por cascade e pelo filtro de contas ativas.

### DEC-05 — Ponto de exibição dos tokens
- **Decisão:** a linha de tokens fica no `SessionDialogPanel`, logo abaixo da linha "Conta: …", e os dados chegam pela leitura da conversa, que já é buscada a cada 1,5 s.
- **Alternativas consideradas:**
  - Mostrar também no cartão do plano e na lista de sessões: não foi pedido, e repetiria o número.
  - Uma busca própria para os tokens: seria um ciclo de busca a mais por diálogo aberto.
- **Consequências:** REQ-018 é cumprido pela busca que já existe.

## 18. Segurança, privacidade e permissões

- A autorização fica no `UsageLimitsService`, perto dos dados:
  - as contas são filtradas pela dona;
  - o login padrão é filtrado pelo `hostId` desta máquina;
  - os limites no trabalho só saem para a operadora, com a mesma checagem de `tasks.workAccounts.get`;
  - contas deslogadas viram `needs_login` e CLI ausente vira `not_installed`, sem devolver números (REQ-005).
- Os tokens viajam pela leitura da sessão, que já aplica o acesso ao trabalho (REQ-021).
- O mapeador descarta `accountId`, `planType`, `rateLimitUpsell` e `subscription_type` antes de gravar (NFR-01). O plano já é mostrado pela verificação de login da Issue #6.
- A probe do Claude roda com `persistSession: false`, com `settingSources: []` (nenhuma fonte; no SDK 0.3.330, omitir a opção carrega todas) e sem ferramentas. Assim ela não cria conversa nem lê configurações do projeto (REQ-004).

## 19. Observabilidade

- O log `usage-limits` registra, por conta, `{ accountId | "default", provider, ok, ms, reason? }`.
- O log `usage-limits-cycle` registra `{ count, ms, skipped }`.
- Uma falha ao gravar os tokens gera `token-usage-save-failed` com o id da sessão.

## 20. Migração, rollout e reversão

- **Ordem:** aplicar a 0069 e registrá-la na lista do teste de integração (como nas migrations anteriores); publicar a API e a web; reiniciar o serviço de sessões, que não tem recarga automática.
- **Antes do primeiro ciclo:** as telas mostram "Lendo os limites…".
- **Reversão:** o `_rollback` apaga a tabela e as colunas. Não há dados de que outra parte dependa, e reverter só perde números refeitos em 2 min.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| A consulta `usage` do SDK muda ou some numa atualização | Média | Os limites do Claude ficam indisponíveis | Adaptador isolado; teste de contrato com resposta gravada; SDK fixo; B-05 |
| A probe do Claude interfere numa sessão aberta na mesma pasta de conta | Baixa | Configuração local disputada | `persistSession: false`, sem configurações nem ferramentas; um processo por vez |
| A divisão do cache dentro da entrada do Codex não é a suposta (§11) | Média | "Entrada" negativa ou total inflado | Resultado negativo vira 0 e gera log; teste com amostra gravada de `thread/tokenUsage/updated` |
| As janelas por modelo do Claude mudam de nome | Média | Rótulo errado | Usar `display_name` de `model_scoped` quando existir (Q-01) |
| Processos de CLI a cada 2 min pesam na máquina | Baixa | Uso de CPU | Sequencial, 20 s de limite, sem sobreposição (NFR-02) |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Segue a skill `software-testing`: uma ficha por risco, fronteiras reais onde está o risco.

- **Frameworks:** Vitest (`packages/api` unidade e `test:integration` com Postgres descartável), Vitest + RTL (`apps/web`), Playwright (`apps/web/e2e`) com o serviço de sessões roteirizado.
- **Fronteiras reais:**
  - **Banco:** Postgres real para o DAO (índices parciais, upsert, cascade, colunas `bigint`) e para as regras de visibilidade.
  - **Mapeadores:** testados com respostas gravadas reais dos dois CLIs, de 2026-12-16, sem dados pessoais (o oráculo vem da §7, não do código).
  - **Probes:** a do Codex roda contra um app-server falso por stdio, que fala JSON-RPC; a do Claude roda contra um dublê da função `query`, porque o SDK abre o CLI real.
  - **Ciclo:** relógio e agendamento controlados.
  - **Tela:** RTL com dados prontos, e e2e com o banco real e os limites gravados direto no banco pelo seed (o e2e não roda CLIs).
- **Jornadas e2e:** (1) "Contas de IA" mostra os limites de uma conta e do login padrão; (2) o diálogo de uma sessão roteirizada mostra os tokens, e eles crescem depois de uma segunda resposta.
- **Sem prova automática:** a consulta real do Claude e do Codex com as contas reais (formato e números conferem com o site do provedor); o peso real dos processos de leitura na máquina.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | REQ-002, REQ-006, REQ-007, RN-01, RN-02, B-09, Q-01 | rótulo "5 h" inventado no Codex; janela por modelo sem nome; 99,6% vira 100%; chave de API sem aviso | mapeadores puros com respostas gravadas | Claude Pro (5 h + semana); Codex free (30 dias); Codex com dois limites; durações 300/10.080/90; `rate_limits_available: false`; 99,6 → 99; 130 → 100 |
| V-02 | REQ-011, REQ-012, B-10, NFR-01 | moeda ou casas decimais erradas; identidade gravada | mapeadores | uso adicional ligado e desligado; créditos ilimitados e com saldo; limite de gasto; sem moeda; `accountId`/plano ausentes da saída |
| V-03 | REQ-001, REQ-003, REQ-005, RN-07, NFR-02, NFR-04, B-02, B-03 | ciclo sobreposto; conta deslogada lida; falha de uma conta derruba as outras; falha apaga números | refresher com probe dublê, relógio falso e DAO em memória | lê logadas e os 2 padrões; pula removida e deslogada; timeout de 20 s; segunda chamada durante o ciclo sai; exceção numa conta e as outras seguem |
| V-04 | REQ-002, REQ-003, B-01, B-11, §14 | upsert duplica a linha do login padrão; falha limpa `limits`; cascade ausente | DAO + Postgres de teste real | grava, regrava e falha mantendo `limits`; leitura boa limpa falha; único por `(host, provider)` nulo; apagar a conta apaga a linha; renomear não muda nada |
| V-05 | REQ-005, REQ-013, REQ-014, RN-06, §18 | outra pessoa vê as contas de Ana; leitor do trabalho recebe limites; administrador vê contas alheias | serviço + router tRPC + Postgres real | dona vê as próprias; outra pessoa vê só o padrão; leitor → FORBIDDEN; operadora recebe as escolhas; conta deslogada → `needs_login` sem números |
| V-06 | REQ-004, DEC-01, B-05 | probe envia mensagem ou cria conversa; formato novo quebra o serviço | probe do Claude com `query` dublê; probe do Codex contra app-server falso por stdio | nenhuma mensagem na fila; `persistSession: false`; `CLAUDE_CONFIG_DIR`/`CODEX_HOME` da conta; resposta sem campo → "Formato de resposta não reconhecido" |
| V-07 | REQ-016, RN-04, B-12 | cache somado duas vezes no Codex; subagente fora do total do Claude; estouro de inteiro | mapeadores com mensagens `result` e `thread/tokenUsage/updated` gravadas | Claude com dois modelos; Codex com cache dentro da entrada; raciocínio não somado; entrada negativa → 0 e log; total > 2³¹ |
| V-08 | REQ-016, REQ-020, RN-05, B-07, B-08, §9 | retomada zera o total; base aplicada duas vezes; falha de gravação encerra a sessão | handler do worker + DAO de sessões + Postgres real | totais crescentes substituem; retomada com total menor soma a base; retomada com total maior substitui; erro de gravação só gera log; limite no meio mantém os totais |
| V-09 | REQ-016, DEC-03 | handler nunca chamado; subthread do Codex contada | `AgentSdkSession` com stream dublê; sessão Codex com notificações dublês | `result` chama `onTokenUsage`; notificação de outra thread é ignorada |
| V-10 | US-01 (cen. 1–4), US-02, US-03, REQ-008, REQ-009, REQ-010, RN-03, NFR-05, B-04 | horário em UTC; falha esconde números; sem texto para leitor de tela | RTL com dados prontos e relógio fixo | "hoje às", "amanhã às", dia da semana; falha com números anteriores; "Lendo os limites…"; "Faça login…"; "Codex não encontrado…"; rótulo acessível completo |
| V-11 | US-04, REQ-014, REQ-015 | resumo de conta errada após a troca; sem nova busca | RTL com cliente dublê e temporizador falso | resumo da escolha; troca para padrão muda o resumo; nova busca em 30 s |
| V-12 | US-05 (cen. 1–4), REQ-017–REQ-019, REQ-021, B-06 | cache lido e gravado não somados; separador ausente; leitor sem números | RTL do `SessionDialogPanel` | 262.600 / 1.200 / 258.000 / 3.400; aguardando; não registrado (encerrada e terminal externo); leitor vê tokens |
| V-13 | US-01 e US-03 ponta a ponta | peças desconectadas (DAO → router → página) | Playwright + servidor e2e + Postgres; limites inseridos pelo seed | conta com 5 h e semana; cartão do login padrão; outra pessoa não vê a conta de Ana |
| V-14 | US-05 ponta a ponta, REQ-018 | tokens não chegam à tela ou não atualizam | Playwright + worker roteirizado emitindo totais | primeira resposta mostra os totais; segunda resposta aumenta em até 5 s |
| V-15 | NFR-03 | leitura da página chama o provedor ou fica lenta | serviço + Postgres real com 20 contas | probe dublê nunca chamada na leitura; leitura com 20 contas e o padrão ≤ 300 ms |
| V-16 | §9 (contas, catálogo, limite de uso) | gravação dos limites muda a versão da conta; catálogo muda de ritmo | testes já existentes (`agent-account-*`, `codexCatalogStep`, nota de limite) + 1 caso novo | `version` igual após gravar os limites; suítes existentes verdes |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes, com a 0069 registrada.
- `pnpm --dir apps/web test` verde.
- `pnpm lint` e `pnpm typecheck` verdes.
- `pnpm --dir apps/web e2e:prepare` e, em seguida, os specs de V-13 (`ai-accounts.spec.ts`) e V-14 (`session-conversation.spec.ts`) verdes, sem `skip` nem `fixme`.
- Arquivos e funções dentro de `.agents/rules/code-standards.md` (≤ 100 linhas por arquivo `.ts`, ≤ 30 linhas por função).
- Nenhum `[PRECISA ESCLARECER]` restante. `apps/web/PRODUCT.md` menciona os limites e os tokens por sessão. A spec foi atualizada com o que mudou na implementação.

---

## Questões em aberto

- **Q-01:** Como chamar as janelas semanais por modelo do Claude quando o provedor só informa a chave (`seven_day_opus`, `seven_day_sonnet`) e não um nome? — **Sugestão:** "Semana · Opus" e "Semana · Sonnet"; quando houver `model_scoped[].display_name`, usar esse nome. — **Impacto se ficar em aberto:** nenhum bloqueio; só o texto de V-01 e V-10. — **Respondida em 2026-12-16:** mantidos "Semana · Opus", "Semana · Sonnet" e "Semana · <display_name>".

## Sugestões fora do escopo

- **Total de tokens por trabalho** (a soma das sessões) na tela do trabalho: ajuda a comparar trabalhos. Os dados já ficam guardados por sessão, então o custo é pequeno.
- **Aviso quando uma conta passar de 80%** de uma janela, pelo sino ou pelo Telegram (Issue #36): avisaria antes de a sessão parar por limite.
- **Botão "Atualizar agora"** em "Contas de IA": útil logo depois de um login ou de um reinício.
- **Limites ao vivo pelo Codex:** usar `account/rateLimits/updated` durante as sessões do Codex para atualizar sem esperar o ciclo.
- **Mostrar os tokens no cartão do plano e na lista de sessões**, além do diálogo.

## Histórico

- 2026-12-16 — Criação da spec. Decisões do usuário:
  - dados: percentual das janelas e reinício, mais o uso adicional;
  - contas: Claude, Codex e login padrão;
  - tokens por sessão: obrigatórios;
  - onde: "Contas de IA" e "Contas deste trabalho", só para a dona;
  - atualização a cada 2 min;
  - login padrão: visível para quem pode usá-lo;
  - consulta experimental do Claude: aceita, com o fallback.
- 2026-12-16 — Implementação (tasks 01–06). O que mudou em relação ao texto acima:
  - REQ-011 / §15: `usedCredits` e `monthlyLimit` do Claude chegam na menor unidade da moeda (o tipo `SDKUsageReport` do SDK 0.3.330 diz "minor units of `currency` (cents for USD)"). A API guarda o valor cru e a tela divide por 10^`decimals` (2 quando ausente).
  - DEC-05: `tokens` vai no detalhe do trabalho (`execution.sessions`, lido a cada 3 s com sessão ativa), e não na leitura de mensagens de 1,5 s. O prazo de 5 s do REQ-018 é mantido.
  - DEC-04: a gravação dos tokens usa um DAO próprio (`SessionTokenDao`).
  - REQ-014: o resumo do trabalho também mostra os avisos de estado e de falha de leitura, e some enquanto a leitura de uma escolha nova não chega.
  - RN-01: uma janela do Claude com `utilization` nulo é omitida, e a mesma janela por modelo vinda pela chave (`seven_day_opus`, `seven_day_sonnet`) e por `model_scoped` aparece uma vez.
  - §15 / §18: a conta em "Falha na verificação" e a conta escolhida no trabalho que foi removida, deslogada ou é de outra pessoa ficam `needs_login`, sem números.
  - §15: só o Codex pode ficar `not_installed`, porque o serviço de sessões não publica a presença do Claude Code.
