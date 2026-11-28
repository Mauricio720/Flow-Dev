---
status: completed
title: Mostrar critérios, escolha da troca e revisão na interface
type: frontend
complexity: medium
---

# Task 05: Mostrar critérios, escolha da troca e revisão na interface

## Visão geral

Conecta os contratos da API à conversa, ao cartão de troca, ao histórico e à etapa Revisão. A tela distingue dona e leitora, anuncia mudanças e conserva os fluxos existentes.

> Spec: [spec.md](spec.md). Dependências e ordem: [_tasks.md](_tasks.md).

<critical>
- LEIA spec.md, AGENTS.md/CLAUDE.md e regras aplicáveis antes de começar. Siga .agents/rules/code-standards.md (inclusive limite de 100 linhas de código por arquivo) e mantenha espelhos .claude quando forem alterados.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque [x] após executar e ver passar o Pronto quando. Caminhos novos estão identificados; divida helpers/testes por responsabilidade para respeitar limites de tamanho.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Não implemente sugestões fora do escopo, não altere skills, estados/vereditos do ciclo ou publique código.
- TESTES JUNTO COM O CÓDIGO: leia .agents/skills/software-testing/SKILL.md e references/escolha-e-desenho.md. Use cenário → resultado da spec → fronteira real; asserções específicas, relógio/IDs controlados e dublês só nos runtimes externos. Não copie o resultado da implementação nem use mera ausência de exceção.
- Ao começar, mude status para in_progress aqui e no manifesto. Atualize contagem e anote comandos, resultados e desvios por mini-tarefa. completed exige todas as provas; nenhuma revisão individual é exigida.
- A revisão spec-conformance acontece uma vez na feature inteira, depois de todas as tarefas completed; se reprovada, corrigir e revisar novamente.
</critical>

## Requisitos

- REQ-012: DEVE exibir Modelo/Esforço do agente fixo da sessão com valores atuais selecionados.
- REQ-015: DEVE exibir escolha anterior e nova no histórico quando diferentes.
- REQ-017: DEVE mostrar aba Revisão na rota direta com ao menos uma sessão da rota, inclusive após troca; sem sessão, não mostrar.
- NFR-03 e §7.4: DEVE manter nomes acessíveis iguais aos textos, aria-busy durante envio, campo rotulado e anúncios polite; usar textos exatos.
- US-02 cenário 1 e US-04 cenário 3: DEVE manter agente fixo e tratar ausência de sessão.
- §9: abertura direta DEVE manter escolha/lembrança; perguntas e permissões DEVEM permanecer iguais.

## Interfaces

- **Consome:** tasks.session.decideCriteria e timeline acceptance_criteria; decideRouteSwitch(choice); histórico com escolhas; tasks.review.get(basis,criteria) e start(withoutCriteria).
- **Produz:** CriteriaCard e hook de decisão; renderização da timeline, seletor no RouteSwitchCard, histórico anterior/nova e aba Revisão direta com confirmação sem critérios.

## Mini-tarefas

- [x] **05.1 — Cartão de critérios com estados e acessibilidade**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/CriteriaCard.tsx (criar)`, `apps/web/src/features/issues/assigned-work/components/CriteriaCard.test.tsx (criar)`, `apps/web/src/features/issues/assigned-work/criteriaCopy.ts (criar)`.
  - **Testes:** V-12a, V-12b, V-12c, V-12d.
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/CriteriaCard.test.tsx` passa.
  - **Nota:** Markdown é o da versão capturada; respeitar limite de artefato existente. Campos e botões seguem §7.4; leitor não recebe ações.

- [x] **05.2 — Conectar cartão à conversa e mutation**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/sessionContract.ts`, `apps/web/src/features/issues/assigned-work/sessionClient.ts`, `apps/web/src/features/issues/assigned-work/sessionTimelineModel.ts`, `apps/web/src/features/issues/assigned-work/hooks/useSessionTimeline.ts`, `apps/web/src/features/issues/assigned-work/hooks/useCriteriaDecision.ts (criar)`, `apps/web/src/features/issues/assigned-work/components/SessionConversation.tsx`, `apps/web/src/features/issues/assigned-work/components/SessionConversationCriteria.test.tsx (criar)`.
  - **Testes:** V-12e.
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/SessionConversationCriteria.test.tsx` passa.
  - **Nota:** Inferir tipos do AppRouter. Enviar artifactVersion e requestKey; releitura por sucesso/conflito mantém histórico de cartões e apresenta erros reais.

- [x] **05.3 — Modelo e esforço no cartão de troca**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/RouteSwitchCard.tsx`, `apps/web/src/features/issues/assigned-work/components/RouteSwitchCard.test.tsx`, `apps/web/src/features/issues/assigned-work/components/LaunchChoiceSection.tsx`, `apps/web/src/features/issues/assigned-work/hooks/useRouteSwitchDecision.ts`, `apps/web/src/features/issues/assigned-work/routeSwitchCopy.ts`.
  - **Testes:** V-12f, V-12g.
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/RouteSwitchCard.test.tsx src/features/issues/assigned-work/components/TerminalLaunchChoice.test.tsx` passa.
  - **Nota:** Reutilizar catálogo e controles existentes sem criar escolha de agente. Enviar choice apenas em confirm; recusa conserva fluxo anterior.

- [x] **05.4 — Aba Revisão direta com base e confirmação**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/reviewContract.ts`, `apps/web/src/features/issues/assigned-work/reviewClient.ts`, `apps/web/src/features/issues/assigned-work/reviewModel.ts`, `apps/web/src/features/issues/assigned-work/reviewCopy.ts`, `apps/web/src/features/issues/assigned-work/hooks/useReviewTab.tsx`, `apps/web/src/features/issues/assigned-work/hooks/useReviewStartFlow.ts`, `apps/web/src/features/issues/assigned-work/components/ReviewStartForm.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStage.tsx`, `apps/web/src/features/issues/assigned-work/components/OperatorStages.tsx`, `apps/web/src/features/issues/assigned-work/components/ReviewStageContent.test.tsx`, `apps/web/src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx`, `apps/web/src/features/issues/assigned-work/hooks/useReviewTab.test.tsx`.
  - **Testes:** V-12h, V-12i, V-12j.
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ReviewStageContent.test.tsx src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx src/features/issues/assigned-work/hooks/useReviewTab.test.tsx` passa.
  - **Nota:** Mostrar base do ciclo fixada; sem critérios, desabilitar início normal e confirmar texto exato antes de withoutCriteria. Não mostrar contagem de tarefas direta. Conservar escolhas lembradas e ações/polling.

- [x] **05.5 — Histórico da troca e regressões da abertura**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/ExecutionHistory.tsx`, `apps/web/src/features/issues/assigned-work/components/ExecutionHistory.test.tsx`, `apps/web/src/features/issues/assigned-work/components/TerminalLaunchChoice.test.tsx`, `apps/web/src/features/issues/assigned-work/components/SessionConversationRouteSwitch.test.tsx`.
  - **Testes:** V-12k.
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ExecutionHistory.test.tsx src/features/issues/assigned-work/components/TerminalLaunchChoice.test.tsx src/features/issues/assigned-work/components/SessionConversationRouteSwitch.test.tsx && rtk pnpm --dir apps/web typecheck && rtk pnpm --dir apps/web lint` passa.
  - **Nota:** Campos de escolha vêm da API, sem duplicar catálogo no componente. Linhas antigas ou escolha igual mantêm histórico legível.

## Detalhes de implementação

Espelhe os padrões existentes abaixo e os contratos da spec; não crie abstrações ou decisões novas para preencher lacunas. Cada teste atribuído especifica sua fronteira. Testes em packages/api/test exigem --config vitest.integration.config.ts; a configuração padrão inclui apenas src/**/*.test.ts.

### Arquivos relevantes

- `apps/web/AGENTS.md`: padrão ou restrição a consultar.
- `apps/web/PRODUCT.md`: padrão ou restrição a consultar.
- `apps/web/DESIGN.md`: padrão ou restrição a consultar.
- `apps/web/src/features/issues/assigned-work/components/RouteSwitchCard.tsx`: padrão ou restrição a consultar.
- `apps/web/src/features/issues/assigned-work/components/LaunchChoiceSection.tsx`: padrão ou restrição a consultar.

### Arquivos afetados

Os caminhos exatos e a indicação de criação constam em cada mini-tarefa. Os arquivos de publicação da task 06 são previstos e não existem ainda.

### Decisões relacionadas

DEC-01/DEC-04 para cartões e histórico; DEC-03 para apresentação da base fixa.

### Skills obrigatórias

- `.agents/skills/nextjs-folder-structure/SKILL.md`.
- `.agents/skills/trpc-nextjs/SKILL.md`.
- `.agents/skills/software-testing/SKILL.md`.

## Premissas

Reutilizar o visual existente; ler apps/web/PRODUCT.md, DESIGN.md e docs locais do Next antes de alterar componentes. Não criar página ou componente compartilhado sem uso real.

## Testes atribuídos

- [x] V-12a: Pendente para dona versus leitora → dona vê Aprovar critérios/Pedir ajuste, leitora vê conteúdo sem ações; finais/expirada não têm ações · componente real/cliente falso.
- [x] V-12b: Aprovada, ajuste pedido e expirada → textos exatos com nome/data e ajuste; regravação não muda conteúdo capturado e arquivo no limite de artefato mantém corte/marcador existentes · componente real.
- [x] V-12c: Enviar ajuste vazio/whitespace ou >2000 → bloqueado; texto válido em 1/2000 → envio com rótulo O que ajustar · componente real.
- [x] V-12d: Enviar decisão → botão com aria-busy/nome visível; mudança de estado anunciada polite e erro de envio visível, sem perder conteúdo · componente real.
- [x] V-12e: Timeline recebe proposta v2 e dona aprova → mutation manda versão/chave corretas, releitura mostra aprovado; CONFLICT mostra erro e estado atual · conversa/hook reais, transporte falso.
- [x] V-12f: Troca pendente Claude Opus/Máximo → agente fixo Claude Code e seletores preenchidos; Sonnet/Alto → confirm envia choice · componente/hook reais, transporte falso.
- [x] V-12g: Modelo sai do catálogo ou ocorre erro → mensagem atual, cartão pendente e escolha corrigível; recusa não envia choice · componente/hook reais.
- [x] V-12h: Direta planejada ou trocada com sessão, versus direta sem sessão → aba Revisão aparece só nos dois primeiros; rotas tasks preservadas · componentes/hooks reais.
- [x] V-12i: Critérios aprovados → frase Revisa contra: Issue #42 e critérios em {caminho}, escolhas lembradas e início habilitado; ciclo issue preexistente continua exibindo sem critérios · componentes reais.
- [x] V-12j: Sem aprovação → aviso e início desabilitado; Revisar mesmo assim pede confirmação exata, cancelar não envia e confirmar envia withoutCriteria; leitora sem ações · componentes/hooks reais.
- [x] V-12k: Troca Opus/Máximo → Sonnet/Alto → histórico mostra anterior/nova; valores iguais/legados não inventam mudança; diálogo de abertura e cartões antigos preservados · componentes reais.

## Critérios de sucesso

- Todas as mini-tarefas marcadas somente após seus comandos passarem e todos os casos atribuídos comprovados.
- Dona aprova/ajusta na conversa, escolhe modelo na troca e inicia revisão direta; leitora acompanha sem controles.
- Ao fechar a tarefa, executar rtk pnpm --dir apps/web test uma vez, typecheck e lint da web. Rodar E2E afetado apenas com ambiente preparado, conforme protocolo do manifesto.
- Não aumentar timeouts nem reduzir workers. Explicar qualquer verificação bloqueada; não descrevê-la como aprovada.

## Registro de execução

<!-- Vazio. Acrescentar data, mini-tarefa, mudança, comandos, resultados e desvios quando a execução for autorizada. -->

### 2026-11-27 — 05.1 Cartão de critérios

- **Mudança:** `CriteriaCard.tsx` (título, caminho · versão, markdown da versão capturada, ações só para a dona com proposta pendente, formulário "O que ajustar" com contador, região `role="status"` sempre presente para anunciar o estado) e `criteriaCopy.ts` (textos da §7.4 e nota de estado). "Aprovar critérios" usa `variant="publish"` (verde de aprovação, DESIGN.md).
- **Fora da lista (motivo):** `sessionContract.ts` ganhou `CriteriaEntry`/`CriteriaView` inferidos do AppRouter (o cartão precisa do tipo; o arquivo é da 05.2); `routeSwitchCopy.ts` passou a exportar `dayAndMinute` para o formato `dd/MM HH:mm` sem duplicar; `src/test/session.ts` ganhou `criteriaOf`; o helper de render foi para `src/test/criteriaCard.tsx` e os testes foram divididos em `CriteriaCard.test.tsx` (V-12a/b) e `CriteriaCardDecision.test.tsx` (V-12c/d) para respeitar o limite de 100 linhas.
- **Limite de artefato:** a captura recusa arquivos acima de 1 MiB (`MAX_ARTIFACT_BYTES`) e não existe marcador de corte; o cartão mostra a versão capturada inteira (V-12b prova com 1.048.576 caracteres).
- **Textos novos sem texto exato na spec:** "Aguardando a pessoa operadora decidir os critérios" (leitora, como na troca) e "O ajuste pode ter até 2.000 caracteres." (padrão de `REASON_LIMIT_MESSAGE`).
- **Comandos:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/CriteriaCard.test.tsx src/features/issues/assigned-work/components/CriteriaCardDecision.test.tsx` → 2 arquivos, 18 testes passando; `eslint` nos arquivos novos → sem erros.

### 2026-11-27 — 05.2 Cartão na conversa e mutation

- **Mudança:** `sessionClient.decideCriteria`; tipo `CriteriaDecisionInput` inferido do AppRouter em `sessionContract.ts`; `useCriteriaDecision` (chave de requisição por critério · versão · decisão, reaproveitada na nova tentativa; erro por cartão; releitura completa da conversa ao terminar, com sucesso ou erro); `SessionEntry` passa a mostrar o `CriteriaCard` no lugar do `null` provisório; `SessionConversation` cria o hook.
- **Fora da lista (motivo):** `src/test/setup.ts` ganhou o mock de `tasks.session.decideCriteria` (o cliente tRPC é falso em todos os testes da web).
- **Sem mudança:** `sessionTimelineModel.ts` e `useSessionTimeline.ts` já tratam a v2 como um item novo (id próprio) e preservam o cartão anterior na fusão; a releitura usa o `retry` existente.
- **Comandos:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/SessionConversationCriteria.test.tsx` (junto com `SessionConversationRouteSwitch.test.tsx` e `SessionConversation.test.tsx`) → 3 arquivos, 14 testes passando; `eslint` nos arquivos tocados → sem erros.

### 2026-11-27 — 05.3 Modelo e esforço no cartão de troca

- **Mudança:** `RouteSwitchCard` mostra, só para a dona com a troca pendente, o agente fixo da sessão (texto, sem seletor de agente) e os seletores Modelo/Esforço com a escolha atual da sessão marcada; "Trocar para execução direta" envia `choice`, "Continuar com a spec" não envia. `useRouteSwitchDecision` passou a receber um objeto de opções, busca o catálogo pelo `fetchTerminalPreflight` existente (mesma fonte do diálogo de abertura) só quando há troca pendente decidível e a sessão tem modelo/esforço gravados, e manda `choice` apenas em `confirm`. `SessionConversation` monta a escolha da sessão a partir de `ExecutionSession.model/effort`; `SessionEntry` repassa catálogo e escolha ao cartão.
- **Reuso:** os seletores são o `ModelAndEffort` do `AgentChoiceField.tsx`, agora exportado (fora da lista; motivo: reaproveitar o controle e o aviso de modelo fora do catálogo sem duplicar). `LaunchChoiceSection.tsx` e `routeSwitchCopy.ts` não precisaram mudar nesta mini-tarefa (rótulos "Agente"/"Modelo"/"Esforço" vêm de `agentChoiceCopy.ts`). `sessionContract.ts` ganhou `RouteSwitchChoice` inferido e `sessionClient.decideRouteSwitch` aceita `choice`.
- **Sem escolha gravada ou sem catálogo:** o cartão não mostra seletores e a confirmação segue sem `choice` (a API mantém a escolha atual, RN-09); é o caso das sessões antigas do terminal e dos testes V-08 existentes.
- **Testes:** V-12f e V-12g ficaram em `SessionConversationRouteSwitchChoice.test.tsx` (novo, fora da lista; conversa e hook reais, transporte falso), porque `RouteSwitchCard.test.tsx` passaria de 100 linhas.
- **Comandos:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/RouteSwitchCard.test.tsx src/features/issues/assigned-work/components/TerminalLaunchChoice.test.tsx` mais `SessionConversationRouteSwitchChoice.test.tsx`, `SessionConversationRouteSwitch.test.tsx` e `AgentChoiceField.test.tsx` → 5 arquivos, 26 testes passando; `eslint` nos arquivos tocados → sem erros.

### 2026-11-27 — 05.4 Aba Revisão direta

- **Mudança:** `reviewModel.directReviewAvailable` mostra a aba quando a rota efetiva é Execução direta (troca confirmada da decisão atual, senão a rota aprovada, como o `effectiveRoute` da API) e existe ao menos uma sessão com finalidade `route`; `OperatorStages` liga a aba por `tasks.readable || directReviewAvailable`. `reviewBasisLine` monta "Revisa contra: …" pela base do ciclo (ou pela base prevista, sem ciclo) e `ReviewStage` mostra a frase. `ReviewStartForm` trata a falta de critérios na rota direta como bloqueio (aviso, "Iniciar revisão" desabilitado e "Revisar mesmo assim" com a confirmação exata); `useReviewStartFlow` ganhou a confirmação `criteria` e só envia `withoutCriteria: true` nesse caminho, deixando o envio das rotas com tarefas igual ao de antes. Textos da §7.4 em `reviewCopy.ts`.
- **Sem mudança:** `reviewContract.ts`, `reviewClient.ts` e `useReviewTab.tsx` já carregavam `basis`/`criteria`/`withoutCriteria` pelos tipos inferidos. Rota direta não mostra contagem de tarefas (a API devolve 0 de 0, e o aviso de critérios tem prioridade). Polling, ações e escolhas lembradas (`defaults`) seguem os do ciclo.
- **Testes:** V-12h em `OperatorStagesReview.test.tsx` (direta planejada e trocada com sessão mostram a aba; direta sem sessão e Tech Spec sem conjunto não mostram nem leem a revisão) e em `useReviewTab.test.tsx` (aba desligada não lê a revisão); V-12i e V-12j em `ReviewStageDirect.test.tsx` (novo, fora da lista; `ReviewStageContent.test.tsx` passaria de 100 linhas).
- **Comandos:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ReviewStageContent.test.tsx src/features/issues/assigned-work/components/OperatorStagesReview.test.tsx src/features/issues/assigned-work/hooks/useReviewTab.test.tsx` mais `ReviewStageDirect.test.tsx` e `ReviewStartForm.test.tsx` → 5 arquivos, 27 testes passando; antes, `vitest run src/features/issues/assigned-work` → 86 arquivos, 493 testes passando (regressão das outras abas); `eslint` nos arquivos tocados → sem erros.

### 2026-11-27 — 05.5 Histórico da troca e regressões da abertura

- **Lacuna encontrada:** a API não entregava a escolha anterior/nova no histórico de sessões (a task 03 pôs os quatro campos só no `RouteSwitchView`). Para cumprir REQ-015 com "campos de escolha vindos da API", o DTO da sessão ganhou `switchChoice` (`previousModel/previousEffort/chosenModel/chosenEffort` da troca confirmada da sessão, ou `null` sem troca).
- **Fora da lista (motivo):** `packages/api/src/application/database/dao/terminalExecutionDao.ts` (tipo `ExecutionSwitchChoice`), `packages/api/src/infra/database/dao/terminal/drizzleTerminalExecutionDao.ts` (lê as colunas da troca confirmada), `packages/api/src/application/services/terminal/terminalExecutionReader.ts` (repassa o campo); provas em Postgres real em `test/route-switch-choice.test.ts` (V-07a: histórico com Opus · Máximo → Sonnet · Alto) e `test/route-switch-timeline.test.ts` (troca antiga com os quatro campos nulos; sessão sem troca com `switchChoice: null`). Na web, `routeSwitchCopy.switchChoiceChange` monta "{modelo} · {esforço} → {modelo} · {esforço}" só quando há escolha completa e diferente; `ExecutionHistory` mostra "PRD → Execução direta · Opus · Máximo → Sonnet · Alto" e, nesse caso, deixa só o agente no fim da linha para não repetir o modelo. `src/test/execution.ts` ganhou `switchChoice: null`.
- **Testes:** V-12k em `ExecutionHistorySwitch.test.tsx` (novo; `ExecutionHistory.test.tsx` já passa de 100 linhas): mudança mostrada, escolha igual e troca antiga sem mudança inventada. Em `SessionConversationRouteSwitch.test.tsx`, cartão decidido sem seletores e sem leitura do catálogo. O diálogo de abertura com a escolha lembrada continua coberto por `TerminalLaunchChoice.test.tsx` (V-51e), sem mudança.
- **Comandos:** `rtk pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/route-switch-choice.test.ts test/route-switch-timeline.test.ts` → 9 passaram; `rtk pnpm --dir packages/api typecheck` → sem erros; `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/ExecutionHistory.test.tsx src/features/issues/assigned-work/components/TerminalLaunchChoice.test.tsx src/features/issues/assigned-work/components/SessionConversationRouteSwitch.test.tsx` → 15 passaram (com `ExecutionHistorySwitch.test.tsx`, 18); `rtk pnpm --dir apps/web typecheck` e `rtk pnpm --dir apps/web lint` → sem erros.

### 2026-11-27 — Fechamento da task 05

- `rtk pnpm --dir apps/web test` → 137 arquivos, 749 testes passando.
- `rtk pnpm --dir packages/api test` → 150 arquivos, 978 testes passando (a API mudou na 05.5).
- `rtk pnpm --dir packages/api test:integration` → na primeira execução, 1 falha em `test/session-latency.test.ts` (p95 de entrada 2.282 ms > 2.000 ms), rodando ao mesmo tempo que o build e as suítes unitárias; isolado o arquivo passou, e a suíte completa repetida sozinha deu 238 arquivos, 1037 testes passando e 5 pulados (os pulados de sempre).
- `rtk pnpm --dir apps/web typecheck` e `rtk pnpm --dir apps/web lint` → sem erros; `rtk pnpm build` → concluído, com todas as rotas geradas.
- `rtk pnpm --dir apps/web e2e:prepare` e `rtk pnpm --dir apps/web test:e2e e2e/route-switch.spec.ts` → 1 passou, 0 falharam, 0 pulados (17,1 s). Nenhuma rota nova no GitHub falso.
- Sem prova automática (fica para o teste manual da operadora): agentes reais parando nos critérios e a troca real de modelo (P-03).

### 2026-11-28 — Integração com a main · review-006

- Reapliquei REQ-015 ao histórico de `SessionDialogPanel`, reutilizando `switchChoiceChange`; V-12k renderiza o componente atual. Reapliquei REQ-017 nas abas da main com `directReviewAvailable`; V-12h confere Revisão junto de Publicação.
- `pnpm --dir apps/web test` → 143 arquivos, 777 testes passando; `pnpm run typecheck`, `pnpm lint` e `pnpm build` → passaram.
- `pnpm --dir apps/web e2e:prepare` → banco E2E preparado; `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` → 1 passou, 0 falhou ou pulou. `pnpm --dir apps/web test:e2e e2e/route-switch.spec.ts` → 1 passou, 0 falhou ou pulou. `pnpm --dir apps/web test:e2e e2e/publication.spec.ts` → 1 passou, 0 falhou ou pulou.

### 2026-11-28 — Ajustes de teste · review-007

- Renomeei `ExecutionHistorySwitch.test.tsx` para `SessionDialogPanelSwitch.test.tsx`; os três oráculos de V-12k foram preservados.
- `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/SessionDialogPanelSwitch.test.tsx` → 1 arquivo, 3 testes passando.
- V-14a agora encerra a sessão de execução direta pela interface, recarrega o trabalho e confere que Publicação oferece a ação `Publicar` sem mostrar o bloqueio de revisão pendente; não publica.
- `pnpm --dir apps/web e2e:prepare` → ambiente E2E preparado; `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` → 1 passou, 0 falhas, 0 pulados. `pnpm --dir apps/web lint` → passou.
