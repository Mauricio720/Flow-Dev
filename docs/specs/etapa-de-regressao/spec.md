# Spec: Testes da feature durante o fluxo e etapa final de Regressão

> **Status:** Em revisão · **Data:** 2026-12-23 · **Nível:** L4 — spec ancorada (Issue #58)
> **Contexto lido:** Issue #58; `docs/specs/etapa-de-qa/spec.md`; `packages/api/src/application/services/{review,publication,terminal,execution-review,manual-test,notifications}`; `infra/database/schema/tasks/{reviewCycles,terminal}.ts`; abas em `apps/web/src/features/issues/assigned-work`; skills `qa-report`, `qa-execution`, `spec-conformance`, `direct-executor`, `spec-to-tasks` e `software-testing`; registros das sessões do Claude de 21 features (§1).

## Resumo para revisão

- **O que muda:** tarefas, revisão, QA e correções passam a rodar só os testes da feature, e o QA percorre só o que ela mudou. Uma etapa nova e obrigatória, **Regressão**, roda a suíte completa antes do PR, separa as quebras da feature das falhas antigas e sugere a correção. A operadora decide se corrige ou aceita.
- **Por quê:** 5 de 21 features passaram de 2 horas de QA, e a suíte completa chegou a rodar 18 vezes numa única feature.
- **Decisões principais:** DEC-01 a Regressão reaproveita o motor de ciclos da Revisão e do QA; DEC-02 uma impressão digital do código diz se a aprovação ainda vale; DEC-03 uma regra única nos pedidos às sessões prevalece sobre o que projeto, tarefa e skill pedirem; DEC-04 o servidor confere o veredito contra a tabela de falhas.
- **Riscos principais:** quebras em outras áreas só aparecem no fim; o agente pode ignorar a regra; o QA pode continuar longo, porque a suíte é só cerca de 5% das sessões dele.
- **Como vamos verificar:** regras puras, integração com Postgres e git reais, componentes e uma jornada Playwright: quebra encontrada, corrigida, aprovada e publicação liberada.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto (o quê e por quê)

## 1. Contexto e problema

O fluxo de uma feature fica mais lento conforme o projeto cresce. A suspeita da Issue era o excesso de testes. Medimos os registros das sessões do Claude de 21 features que passaram pelo QA, neste projeto e no prospection. Os números são aproximados: cada comando foi classificado pelo texto, a espera por resposta da pessoa foi descontada e as sessões do Codex ficaram de fora.

| Etapa | Tempo na suíte completa e no e2e completo | Observação |
|---|---|---|
| Tarefas | 25% | a suíte roda ao fim de cada tarefa |
| Revisão | 48% | é a maior parte do tempo dela |
| Sessões de QA | 5% | 45% é percorrer jornadas no navegador; 40% é o agente pensando e escrevendo |
| Correções do QA | 37% | |
| **Fluxo inteiro** | **22%** | até 18 execuções completas numa feature |

A suspeita vale para o fluxo, mas não explica as sessões de QA. Nelas pesam as jornadas, e parte delas é antiga: o plano da Issue #71 do prospection tinha 29 cenários novos e 30 antigos reabertos. Por isso a mudança trata os dois pontos.

## 2. Usuários e papéis

- **Pessoa operadora:** inicia a Regressão, decide sobre as quebras e publica.
- **Leitor do trabalho:** vê o estado e os relatórios, sem ações.

## 3. Objetivos

- O-1: nenhuma etapa antes da Regressão roda a suíte completa.
- O-2: o QA trata só dos comportamentos que a feature criou ou alterou.
- O-3: nenhum PR é publicado sem que a suíte completa de testes unitários e de integração tenha rodado sobre aquele código, ou sem o aceite registrado de uma pessoa.
- O-4: cada quebra causada pela feature chega com causa e correção sugerida.

## 4. Fora de escopo

- Meta, limite ou medição de tempo na tela: decisão da operadora. O aceite é pelas regras O-1 e O-2.
- Corrigir falhas que já existem na branch base ou testes instáveis: são listados, não corrigidos.
- Percorrer cenários antigos no navegador: a proteção deles passa a ser a suíte automatizada.
- Acelerar a suíte de cada projeto ou mudar o `AGENTS.md` de outros repositórios: a regra dos pedidos já prevalece (REQ-002).
- Rodar a Regressão em CI ou iniciá-la automaticamente.

## 5. Histórias de usuário

### US-01 — Só os testes da feature durante o fluxo (P1)
Como pessoa operadora, quero que as sessões rodem só os testes ligados à feature, para não esperar a suíte completa várias vezes.
- **Por que P1:** é o pedido central da Issue.
- **Teste independente:** cada pedido enviado às sessões antes da Regressão traz a regra e nenhum manda rodar a suíte completa.
- **Cenários de aceite:**
  1. **Dado** um plano com 3 tarefas cujos documentos pedem a suíte completa ao fim, **quando** a sessão de uma tarefa abre, **então** o pedido diz para rodar só os testes da feature e que isso prevalece sobre o documento.
  2. **Dado** um QA reprovado com 2 bugs, **quando** a correção começa, **então** o pedido exige um teste de regressão por bug e não pede a suíte do projeto.
  3. **Dado** um trabalho de execução direta com critérios aprovados, **quando** a implementação começa, **então** o pedido traz a mesma regra.

### US-02 — QA só do que a feature mudou (P1)
Como pessoa operadora, quero que o QA percorra só o que a feature criou ou alterou, para que a rodada seja mais curta.
- **Por que P1:** as jornadas são 45% do tempo das sessões de QA.
- **Teste independente:** o pedido de planejamento e o de reteste excluem cenários antigos e jornadas vizinhas.
- **Cenários de aceite:**
  1. **Dado** um trabalho com revisão aprovada, **quando** o QA planeja, **então** o pedido limita o plano aos comportamentos criados ou alterados e proíbe reabrir cenários antigos cujo resultado esperado não mudou.
  2. **Dado** bugs corrigidos na rodada 1, **quando** a rodada 2 começa, **então** o pedido cobre esses bugs e as jornadas tocadas pelas correções, sem jornada vizinha.

### US-03 — Rodar a Regressão e ver o resultado (P1)
Como pessoa operadora, quero rodar a suíte completa numa etapa própria e ver o que a feature quebrou, para publicar com segurança.
- **Por que P1:** sem ela, US-01 deixaria a feature sem prova de não regressão.
- **Teste independente:** iniciar a etapa num trabalho revisado e receber o resultado classificado.
- **Cenários de aceite:**
  1. **Dado** uma revisão aprovada e nenhum ciclo em andamento, **quando** a pessoa inicia a Regressão, **então** a aba mostra "Em andamento" e, com a suíte verde, "Aprovada".
  2. **Dado** 1 quebra da feature, 2 falhas que também ocorrem na base e 1 teste instável, **quando** a rodada termina, **então** a aba mostra "1 quebra da feature · 2 já falhavam na base · 1 instável", com a causa e a correção sugerida da quebra, e espera a decisão.
  3. **Dado** só falhas da base e instáveis, **quando** a rodada termina, **então** a Regressão é aprovada e as falhas ficam listadas.
  4. **Dado** o banco de teste fora do ar, **quando** a sessão não consegue rodar a suíte, **então** a aba mostra o motivo e oferece "Tentar de novo", "Aceitar sem resultado" e "Parar".

### US-04 — Corrigir ou aceitar uma quebra (P1)
Como pessoa operadora, quero decidir o que fazer com a correção sugerida, para que nada mude no código sem eu saber.
- **Por que P1:** a Issue pede que a correção seja sugerida.
- **Teste independente:** a partir de uma quebra, corrigir leva a uma rodada nova e aceitar libera a publicação.
- **Cenários de aceite:**
  1. **Dado** 1 quebra esperando decisão, **quando** a pessoa clica em "Corrigir", **então** uma sessão de execução aplica a correção, repete os testes que falharam e, em seguida, a rodada 2 roda a suíte completa.
  2. **Dado** 1 quebra esperando decisão, **quando** a pessoa aceita e confirma, **então** a etapa fica "Aceita", com o nome dela e a data, e a publicação é liberada.
  3. **Dado** 1 quebra esperando decisão, **quando** ninguém decide, **então** nenhuma correção começa.

### US-05 — Publicação só com Regressão válida (P1)
Como pessoa operadora, quero que o PR dependa de uma Regressão válida para o código atual, para não publicar com uma aprovação antiga.
- **Por que P1:** é o que torna a etapa obrigatória.
- **Teste independente:** tentar publicar sem Regressão, com ela válida e com ela vencida.
- **Cenários de aceite:**
  1. **Dado** uma revisão aceita e nenhuma Regressão, **quando** a pessoa abre Publicação, **então** o botão está bloqueado com "Publique depois da Regressão aprovada ou aceita".
  2. **Dado** uma Regressão aprovada, **quando** um arquivo de código muda depois, **então** a aba mostra que o código mudou e a publicação volta a ficar bloqueada.
  3. **Dado** uma Regressão aprovada, **quando** só um relatório em Markdown muda ou o mesmo código vira commit, **então** a aprovação continua valendo.
  4. **Dado** uma Regressão vencida, **quando** a pessoa aceita as mudanças e confirma, **então** a publicação é liberada para o código atual.

## 6. Requisitos funcionais

Testes da feature (US-01)
- **REQ-001**: QUANDO o Flow Dev pede a uma sessão para implementar, revisar, testar ou corrigir antes da Regressão, o sistema DEVE incluir no pedido a regra de testes da feature (BR-01).
- **REQ-002**: O pedido DEVE dizer que a regra prevalece sobre instruções do projeto, spec, tarefas e skills que peçam a suíte completa.
- **REQ-003**: O pedido de correção de bugs do QA DEVE continuar exigindo um teste de regressão por correção.
- **REQ-004**: QUANDO o Flow Dev pede para quebrar uma spec em tarefas, o pedido DEVE dizer que as tarefas não incluam a suíte completa.

QA (US-02)
- **REQ-005**: O pedido de planejamento do QA DEVE limitar o plano aos comportamentos que o trabalho criou ou alterou, sem jornadas vizinhas e sem reabrir cenários cujo resultado esperado não mudou.
- **REQ-006**: O pedido de reteste DEVE limitar-se aos bugs corrigidos e às jornadas que as correções tocaram.

Rodar a Regressão (US-03)
- **REQ-007**: QUANDO a revisão do trabalho está aprovada ou aceita e não há ciclo de Revisão, QA ou Regressão em andamento, o sistema DEVE permitir à operadora iniciar a Regressão, escolhendo quem roda e quem corrige.
- **REQ-008**: SE há um ciclo em andamento ou a revisão não terminou, ENTÃO o sistema DEVE recusar o início e dizer o motivo.
- **REQ-009**: A sessão de Regressão DEVE ser instruída a rodar uma vez a suíte completa de testes unitários e de integração do projeto, sem o e2e completo (DEC-05), a classificar cada falha conforme BR-02 e a não alterar código.
- **REQ-010**: QUANDO a rodada termina sem quebra da feature, o sistema DEVE aprovar a Regressão, mesmo com falhas da base ou instáveis.
- **REQ-011**: QUANDO a rodada termina com ao menos uma quebra da feature, o sistema DEVE esperar a decisão da operadora.
- **REQ-012**: O sistema DEVE mostrar, por rodada, o resultado, a contagem por classificação e o relatório com a causa e a correção sugerida de cada quebra.
- **REQ-013**: SE o relatório falta, é antigo, não tem a tabela de falhas ou contradiz o resultado informado, ENTÃO o sistema DEVE marcar a rodada como falha, com o motivo.
- **REQ-014**: SE a sessão não consegue rodar a suíte, ENTÃO o sistema DEVE mostrar o motivo informado por ela.

Decidir (US-04)
- **REQ-015**: QUANDO a operadora pede a correção, o sistema DEVE enviar as quebras da feature a uma sessão de execução, que aplica as correções sugeridas e repete só os testes que falharam até passarem.
- **REQ-016**: QUANDO a correção termina, o sistema DEVE iniciar outra rodada com a suíte completa, sem refazer Revisão nem QA.
- **REQ-017**: O sistema NÃO DEVE iniciar correção sem o pedido da operadora.
  - **Exceção (2026-12-26, [automação do fluxo até a PR](../automacao-do-fluxo-ate-a-pr/spec.md)):** com a automação em andamento, ela pede a correção das quebras da feature em nome da operadora, até o limite de rodadas configurado. Quebras nunca são aceitas pela automação.
- **REQ-018**: QUANDO a operadora aceita uma Regressão com quebras, sem resultado ou vencida, o sistema DEVE pedir confirmação e registrar quem aceitou e quando.

Publicar (US-05)
- **REQ-019**: O sistema DEVE bloquear a publicação, inclusive "Publicar de novo", enquanto a Regressão mais recente não estiver aprovada ou aceita, em todas as rotas.
- **REQ-020**: SE o código mudou depois da aprovação ou do aceite (BR-03), ENTÃO o sistema DEVE bloquear a publicação e oferecer "Rodar de novo" e "Aceitar mudanças".
- **REQ-021**: O sistema DEVE refazer a verificação de REQ-019 e REQ-020 no momento de publicar, e não só ao exibir a tela.

Avisos
- **REQ-022** (US-03): QUANDO a Regressão é aprovada, espera decisão ou falha, o sistema DEVE notificar pelos mesmos canais e preferências do QA.

## 7. Regras de negócio

- **BR-01 — Testes da feature:** os testes que o trabalho criou ou alterou, os que cobrem diretamente os arquivos alterados e os e2e dos fluxos que ele muda, além do typecheck e do lint dos pacotes alterados.
  Os e2e ficam para o fim do trabalho pedido, em um só comando; um que já passou não roda de novo enquanto o código do fluxo dele não mudar, e um que falhou é repetido uma vez, sozinho.
- **BR-02 — Classificação de uma falha,** nesta ordem:
  1. passa ao rodar de novo sozinha → **instável**;
  2. também falha no commit da base de onde a branch saiu → **já falhava na base**;
  3. nos demais casos, inclusive quando não dá para comparar com a base → **quebra da feature**, com a evidência.
- **BR-03 — Mudança de código:** qualquer arquivo do trabalho criado, alterado ou removido, exceto arquivos `.md`, a pasta `docs/`, a pasta `.flow-spec/` e arquivos ignorados pelo git. Transformar em commit o mesmo conteúdo não é mudança.
- **BR-04 — Código de referência:** uma rodada vale para o código que existia quando ela começou. Um aceite vale para o código do momento do aceite.
- **BR-05 — Permissões:** iniciar, parar, corrigir, aceitar e tentar de novo exigem ser a operadora do trabalho. A leitura segue o acesso ao repositório.

| Estado na tela | Ações da operadora |
|---|---|
| Não iniciada, Parada | Iniciar |
| Em andamento, Corrigindo | Parar |
| Aguardando você (com quebras) | Corrigir, Aceitar |
| Falhou | Tentar de novo, Aceitar sem resultado, Parar |
| Aprovada, Aceita | Rodar de novo |
| Aprovada ou Aceita, com código mudado | Rodar de novo, Aceitar mudanças |

A aba **Regressão** fica entre Teste manual e Publicação e aparece quando a revisão termina ou já existe uma Regressão.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | O projeto não tem suíte automatizada | Aprovada; o relatório diz que nenhuma suíte foi encontrada | REQ-010 |
| B-02 | O código muda enquanto a rodada roda | A rodada termina normalmente, mas já aparece vencida | BR-04 |
| B-03 | Um QA novo termina sem mudar código | A Regressão continua válida | BR-03 |
| B-04 | Dois cliques em Iniciar, ou duas abas | Um único ciclo | REQ-007 |
| B-05 | Ação enviada de uma tela desatualizada | Recusa e pede para atualizar | REQ-018 |
| B-06 | Não dá para ler o git ao conferir o código | Publicação bloqueada, com "Não foi possível conferir se o código mudou" | REQ-020 |
| B-07 | A operadora perde o trabalho durante o ciclo | O ciclo para, como na Revisão e no QA | — |
| B-08 | Trabalho com PR já aberto antes desta mudança | O PR não muda; "Publicar de novo" exige a Regressão | REQ-019 |
| B-09 | Relatório acima do limite de captura (1 MB) | A rodada falha com o motivo, porque o resultado não pode ser conferido | REQ-013 |

## 9. Comportamento que não muda

- A Revisão e o QA DEVEM CONTINUAR com seus estados, rodadas, correção automática das primeiras ressalvas e avisos. O QA DEVE CONTINUAR opcional.
- A publicação DEVE CONTINUAR exigindo a revisão. O motivo da revisão aparece antes do motivo da Regressão.
- O QA DEVE CONTINUAR tratando falha que também ocorre na base como preexistente.
- As instruções de teste manual DEVEM CONTINUAR sendo geradas só pelos gatilhos atuais; a correção da Regressão não gera outras.
- As skills, usadas fora do Flow Dev, DEVEM CONTINUAR rodando a suíte completa quando o pedido não a reservar para outra etapa.

## 10. Requisitos não funcionais

- **NFR-01** (desempenho): conferir se o código mudou DEVE levar até 500 ms neste repositório. Medição atual: cerca de 10 ms com a árvore limpa.
- **NFR-02** (segurança): a conferência NÃO DEVE alterar arquivos, área de preparação, branch nem commits do trabalho.
- **NFR-03** (acessibilidade): ações por teclado, foco visível e estado também em texto, como nas outras abas.

## 11. Premissas e dependências

- "Suíte completa" são todos os testes automatizados que o projeto define, inclusive integração e e2e. A sessão descobre os comandos nas instruções e nos scripts do projeto.
- "Corrigir" envia todas as quebras da feature; não há escolha uma a uma.
- A regra vale para todo trabalho ainda não publicado quando a mudança entrar no ar.
- A sessão compara com a base numa cópia temporária fora da pasta do trabalho e a remove ao terminar. Se a cópia não puder rodar, vale BR-02, item 3.
- A migration 0071 está reservada pela Issue #52. Esta usa a 0073.

---

# Parte 2 — Técnica (como)

## 12. Visão geral da solução

A Regressão é um terceiro tipo de ciclo (`kind = 'regression'`) no motor que já atende Revisão e QA. O worker abre a sessão, lê o documento de etapa, grava a rodada, passa a vez entre quem roda e quem corrige e encerra. Os estados existentes bastam: `reviewing` (em andamento), `caveats` (com quebras, esperando a pessoa), `executing`, `failed`, `approved`, `accepted` e `stopped`.

```mermaid
stateDiagram-v2
  [*] --> reviewing: iniciar
  reviewing --> approved: sem quebra da feature
  reviewing --> caveats: com quebra
  reviewing --> failed: bloqueada ou relatório inválido
  caveats --> executing: corrigir
  caveats --> accepted: aceitar
  executing --> reviewing: rodada + 1
  executing --> failed
  failed --> reviewing: tentar de novo
  failed --> executing: tentar de novo a correção
  failed --> accepted: aceitar sem resultado
  approved --> accepted: aceitar mudanças
  accepted --> accepted: aceitar mudanças
```

`stop` leva `reviewing`, `executing` e `failed` a `stopped`.

## 13. Componentes e responsabilidades

Caminhos relativos a `packages/api/src/application/services` (S), `packages/api/src/infra` (I) e `apps/web/src/features/issues/assigned-work` (W).

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Regra de testes da feature | Texto único de BR-01 e REQ-002 | `S/terminal/featureTestsRule.ts` | Novo |
| Textos dos pedidos | Incluir a regra (tabela do §15) | `S/terminal/{terminalPromptCopy,directPromptCopy}.ts`, `S/review/{reviewCopy,reviewDirectCopy,reviewPrompts}.ts`, `S/review/cycleProfiles/qaPrompts.ts`, `S/execution-review/executionReviewPrompts.ts` | Alterado |
| Perfil da Regressão | Papéis, transições, pedidos e leitura da etapa | `S/review/cycleProfiles/regression*.ts` | Novo |
| Relatório da Regressão | Ler a tabela de falhas e contar por classificação | `S/review/regressionReport.ts` | Novo |
| Motor de ciclos | Tratar o terceiro tipo onde hoje só há `qa` ou revisão | `S/review/*`, `I/database/dao/review/*` | Alterado |
| Serviço e controller | Início, leitura, ações e conteúdo | `S/review/regressionCycleService.ts`, `controllers/`, `I/regressionComposition.ts` | Novo |
| Impressão digital do código | Calcular a árvore do código atual | porta em `application/worktrees/`, `I/worktrees/gitCodeFingerprint.ts` | Novo |
| Trava da publicação | Novos motivos de bloqueio | `S/publication/{publicationRules,publicationStageLoader}.ts` | Alterado |
| Notificações | EV-25 a EV-27 | `S/notifications/*`, `I/database/dao/notifications/*` | Alterado |
| Aba Regressão | Barra, formulário, rodadas e confirmações | `W/hooks/useRegressionStageTab.tsx`, `W/regression*.ts`, `W/components/Regression*.tsx` | Novo |
| Skills e instruções | Não exigir a suíte quando o pedido a reservar para outra etapa | `.agents/skills` e `.claude/skills` (`qa-execution`, `qa-report`, `spec-conformance`, `spec-to-tasks`), `.claude/skills/direct-executor`, `AGENTS.md` | Alterado |

O motor compara `kind === "qa"` em vários pontos e trata o resto como Revisão. Cada um deles precisa de um ramo explícito para `regression`, principalmente `reviewNotification`, `caveatsAutoFix`, `reviewStepActions`, `reviewStageLoader`, `drizzleReviewCycleWorkerDao` (`setSession` e `listForHost`), `terminalEventIngestion` e `lockedSessionFolder`.

## 14. Modelo de dados

Migration `0073_regression_cycles` e o respectivo rollback:

- `task_review_cycles.kind` passa a aceitar `regression`; `step_role` passa a aceitar `regression`.
- `task_review_cycles.code_tree text null`: impressão digital de BR-04, gravada no início de cada rodada e regravada no aceite. Fica nula em Revisão e QA.
- `task_terminal_sessions.purpose` passa a aceitar `regression` e `regression_execute`.

Quem aceitou e quando usa `ended_by` e `ended_at`. O índice único de ciclo ativo por trabalho já cobre B-04 e a exclusão mútua com Revisão e QA. Nenhuma linha existente muda.

## 15. Interfaces e contratos

**Documento de etapa:** `{pasta}/regressao/etapa.md`. **Relatório:** `{pasta}/regressao/<AAAA-MM-DD>-rodada-N.md`. A pasta é a mesma que o QA usa em cada rota.

| Papel | `etapa:` | Outras linhas |
|---|---|---|
| `regression` | `aprovada`, `quebras` ou `bloqueada` | `relatorio:` (exceto bloqueada); `motivo:` (bloqueada) |
| `execute` | `regressao` | — |

**Relatório:**

```markdown
## Resumo
## Comandos
| Comando | Código de saída | Resultado |
## Falhas
| ID | Teste | Classificação | Evidência |
| F-01 | src/a.test.ts › soma | feature | passa na base, falha aqui |
## Correções sugeridas
### F-01
Causa, arquivos e mudança sugerida.
```

`Classificação` é `feature`, `base` ou `instavel`. Sem falhas, a tabela fica só com o cabeçalho. O resultado é coerente quando `quebras` tem ao menos uma linha `feature` e `aprovada` não tem nenhuma. Toda linha `feature` precisa da seção correspondente em "Correções sugeridas".

**Procedimentos tRPC** em `tasks.regression`, no molde de `tasks.qa`:

```ts
get({ projectId, taskId }) => {
  gate: { open: boolean; reason: "review_not_approved" | "review_active" | "qa_active" | "regression_active" | null };
  defaults: { runner: AgentChoice; executor: AgentChoice };
  cycle: null | {
    id; state; round; revision; failure; stopReason; pending; needsAnswer;
    code: "current" | "changed" | "unknown";
    endedBy: string | null; endedAt: Date | null;
    sessions: { regression: string | null; execute: string | null };
    rounds: { number; verdict; reportVersionId; at }[];
  };
}
start({ projectId, taskId, requestKey, runner, executor, confirmOpenSessions }) => { cycleId }
request({ projectId, taskId, cycleId, revision, action: "stop" | "retry" | "fix" | "accept", runner?, executor? }) => { ok: true }
content({ projectId, taskId, cycleId, round }) => { report: string | null; counts: { feature; base; unstable } | null }
```

Erros novos: `regression_cycle_active`, `regression_gate_closed` e `regression_cycle_changed`. Iniciar Revisão ou QA durante uma Regressão devolve `regression_cycle_active`.

**Publicação:** `PublicationBlockReason` ganha `regression_pending`, `regression_stale` e `regression_unknown` (B-06), avaliados depois dos motivos de revisão e antes de `session_busy`.

**Pedidos que recebem a regra de testes da feature:**

| Momento | O que mais muda no texto |
|---|---|
| Tarefas do plano e continuação | nada |
| Execução direta, com e sem critérios, e após troca de rota | "Rode as verificações do projeto" vira a regra |
| Quebra em tarefas | REQ-004 |
| Revisão (inicial, continuação e rota direta) e revisão da execução direta | nada |
| Correções da revisão, por relatório ou por lote, e da execução direta | nada |
| QA: planejamento, execução e reteste | escopo de REQ-005 e REQ-006 |
| QA: correção de bugs e de ressalvas | sai "Rode a suíte automatizada do projeto" |

**Pedido da Regressão:** além de REQ-009 e BR-02, manda esperar a suíte terminar sem encerrar a resposta, porque o fim do turno é lido como fim da etapa.
**Pedido de correção:** proíbe enfraquecer, pular ou apagar um teste; a expectativa de um teste só muda se a correção sugerida disser isso.

**Notificações:** EV-25 aprovada (`completed`), EV-26 quebras esperando decisão (`waiting`), EV-27 falhou (`failures`).

## 16. Fluxos principais

**Rodada:**
1. `start` confere operadora, revisão, ciclos abertos, sessões abertas e checkout, e cria o ciclo.
2. O worker grava `code_tree` e abre a sessão com o pedido da Regressão.
3. Ao fim do turno, o worker captura o relatório, lê a etapa, confere a tabela e grava a rodada.
4. Sem quebra, aprova e encerra as sessões. Com quebra, vai a `caveats` e notifica. Nunca chama a correção automática das ressalvas.
5. Em `fix`, a sessão de execução corrige. Ao gravar `regressao`, a rodada seguinte começa na mesma sessão da Regressão, com `code_tree` novo.

**Publicação:** o carregador lê a Regressão mais recente. Se estiver aprovada ou aceita, calcula a impressão digital da pasta do trabalho e compara com `code_tree`. `start` da publicação usa o mesmo carregador, o que cumpre REQ-021.

## 17. Decisões técnicas

### DEC-01 — Terceiro tipo no motor de ciclos
- **Decisão:** reaproveitar tabelas, worker e abas do ciclo, como o QA fez.
- **Alternativas consideradas:** tabela e worker próprios — duplicaria sessão, retomada, limite de uso e troca de conta; um turno extra no QA — o QA é opcional e a Regressão não.
- **Consequências:** menos código novo, mas todo desvio `qa` ou revisão precisa ser revisto. V-08 protege os dois tipos atuais.

### DEC-02 — Impressão digital pela árvore do git
- **Decisão:** copiar o índice do git para um arquivo temporário, adicionar as mudanças da pasta, retirar os caminhos excluídos em BR-03 e gravar a árvore resultante (`write-tree`). Dois códigos iguais dão o mesmo identificador, com ou sem commit.
- **Alternativas consideradas:** comparar o commit atual — o trabalho fica sem commit até a publicação; usar as edições registradas das sessões — não vê edições por shell nem feitas à mão; datas dos arquivos — mudam sem o conteúdo mudar.
- **Consequências:** o git guarda alguns objetos soltos, que a limpeza normal dele remove. O índice real nunca é tocado (NFR-02).

### DEC-03 — A regra vive no pedido
- **Decisão:** uma constante única entra em todos os pedidos e declara que prevalece. As skills ganham a exceção correspondente, para não contradizê-la.
- **Alternativas consideradas:** só mudar as skills — não alcança o `AGENTS.md` de cada projeto nem as tarefas já escritas; bloquear os comandos de teste — cada projeto tem os seus, e o bloqueio impediria testes legítimos.
- **Consequências:** funciona em qualquer projeto sem alterá-lo, mas depende de o agente obedecer.

### DEC-04 — O servidor confere o veredito
- **Decisão:** o worker lê a tabela de falhas e recusa resultado contraditório. O QA não faz isso, mas aqui o resultado libera a publicação. A revisão da execução direta já lê uma tabela assim.
- **Alternativas consideradas:** confiar só na linha `etapa:` — uma quebra listada poderia passar como aprovada; o Flow Dev rodar a suíte e ler a saída — cada projeto tem comandos e formatos próprios.
- **Consequências:** o relatório tem um formato mínimo obrigatório. "Tentar de novo" cobre o erro de formato.

### DEC-05 — Regressão sem o e2e completo e com a branch atualizada

- **Data:** 2026-12-24, a pedido da operadora, depois das Regressões das Issues #57 e #60.
- **Decisão:** a Regressão roda só testes unitários e de integração. O e2e completo roda fora do fluxo, na branch base, uma vez por dia ou antes de uma entrega maior. Onde este documento fala em "suíte completa", vale essa definição.
- **Por quê:** nas duas issues o e2e completo não achou nenhuma quebra causada pela feature e tomou a maior parte do tempo. O defeito real da #60 veio dos testes unitários.
- **Atualização da branch (substituída em 2026-12-29):** antes de cada rodada, e antes de gravar o código de referência (BR-04), o sistema busca a base no GitHub e a integra à branch da worktree. A regra original avançava só com fast-forward e seguia sem atualizar quando havia commits próprios ou mudança pendente; hoje a integração cobre esses casos e a IA resolve o conflito com a base, conforme `docs/specs/conflitos-antes-da-publicacao/spec.md`. Sem resposta do GitHub, a rodada segue. O clone da operadora nunca é alterado.
- **Comparação:** a base de BR-02 é o commit de onde a branch saiu, para que uma falha já corrigida na base não conte como quebra da feature.
- **Risco aceito:** uma quebra de tela fora da feature pode aparecer só depois do merge.

## 18. Segurança, privacidade e permissões

As ações passam por `WorkAuthorization.requireOperate` no controller, e as leituras pelo acesso ao repositório, como no QA. Caminhos de relatório usam a validação de caminho relativo já existente. O Flow Dev não executa comandos vindos do relatório. O git roda sem shell, com argumentos fixos.

## 19. Observabilidade

Os eventos do log de ciclos (`cycle_started`, `stage_read`, `cycle_finished`) já trazem `kind`, rodada e duração, e passam a cobrir a Regressão. O aceite registra ciclo, pessoa e estado anterior.

## 20. Migração, rollout e reversão

1. Aplicar a 0073 e depois subir API, worker e web juntos. O `when` no journal precisa ser maior que o da última migration; senão ela é pulada.
2. A partir daí, publicar exige a Regressão (premissa do §11).
3. **Reversão:** voltar o código e rodar o rollback, que apaga ciclos e sessões da Regressão, remove `code_tree` e restaura as restrições. Relatórios no repositório permanecem. A publicação volta a exigir só a revisão.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Quebra em outra área só aparece no fim, quando custa mais corrigir | Média | Médio | BR-01 inclui os testes que cobrem os arquivos alterados |
| O agente ignora a regra e roda a suíte | Média | Médio | Regra única e skills coerentes (DEC-03) |
| O QA segue longo: a suíte é 5% das sessões dele, e o ganho vem do escopo menor | Média | Médio | REQ-005 e REQ-006; nova medição depois de algumas features |
| Um desvio esquecido trata a Regressão como Revisão | Média | Alto | Lista do §13 e V-08 |
| A sessão encerra a resposta com a suíte em segundo plano | Média | Médio | Instrução no pedido; "Tentar de novo" |
| Artefato de teste não ignorado pelo git vence a aprovação | Baixa | Baixo | "Rodar de novo" ou "Aceitar mudanças" |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Base:** skill `software-testing`; Vitest em `packages/api` e `apps/web`; integração com Postgres descartável; Playwright com runtime roteirizado e GitHub falso (skill `e2e-environment`).
- **Real:** Postgres, repositórios git temporários, arquivos do checkout, autorização e regras do ciclo.
- **Dublê:** só o agente (runtime roteirizado) e os canais de notificação. Relógio e IDs são controlados.
- **Jornada ponta a ponta:** uma, V-12.
- **Sem prova automática:** se agentes reais obedecem à regra e ao escopo do QA, se classificam bem uma falha e quanto tempo o fluxo ganha. Vale observar isso no teste manual.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | US-01, REQ-001–004 | um pedido fica sem a regra ou ainda manda rodar a suíte | funções públicas de pedido, sem dublê | cada momento da tabela do §15 traz a regra e a precedência; correção do QA mantém o teste por bug; nenhum pede a suíte |
| V-02 | US-02, REQ-005–006 | plano ou reteste ainda pede jornada vizinha ou cenário antigo | funções públicas de pedido | planejamento limita o escopo; reteste só com bugs e jornadas tocadas |
| V-03 | REQ-010–011, REQ-013–014, BR-02, B-01 | quebra listada passa como aprovada; relatório ruim é aceito | leitor do relatório e da etapa, sem dublê | só base e instável → aprovada; `feature` com `aprovada` → falha; sem tabela, sem sugestão ou relatório antigo → falha; bloqueada com motivo |
| V-04 | REQ-015–018, tabela de estados do §7 | ação permitida no estado errado; correção sem pedido | regras puras de transição | cada estado aceita só as suas ações; corrigir avança a rodada; aceitar a partir de quebras, falha, aprovada e aceita |
| V-05 | REQ-007–008, BR-05, B-04–05 | dois ciclos no mesmo trabalho; leitor consegue agir | router, serviço e Postgres | inicia nas duas rotas; recusa sem revisão, com ciclo aberto e para leitor; dois inícios → um ciclo; revisão antiga recusada |
| V-06 | US-03 (cen. 1–4), US-04 (cen. 1 e 3), REQ-009, REQ-012, REQ-016–017, B-07, B-09 | ciclo preso; correção automática indevida; rodada 2 sem suíte completa | worker, Postgres e arquivos; agente roteirizado | aprovada; quebras → espera; corrigir → rodada 2 aprovada; bloqueada → tentar de novo; perda do trabalho; relatório acima de 1 MB |
| V-07 | BR-03–04, NFR-01–02, B-02–03, B-06 | commit do mesmo código vence a aprovação; arquivo novo não é visto; índice real alterado | repositório git temporário real | editar, criar e remover mudam; `.md`, `docs/`, `.flow-spec/`, ignorado e commit não mudam; índice intacto; pasta sem git → desconhecido |
| V-08 | §9 (Revisão, QA, teste manual) | a generalização muda Revisão ou QA | worker e Postgres | suítes atuais de Revisão e QA verdes; correção automática das ressalvas mantida; Regressão não gera guia de teste manual |
| V-09 | US-05, REQ-019–021, US-04 (cen. 2), B-08 | publicar sem Regressão ou com aprovação vencida, inclusive direto pela API | serviço, Postgres e git | sem Regressão; aprovada; vencida; aceita após mudança; republicar; motivo da revisão vem antes; código muda entre a tela e o clique |
| V-10 | REQ-022 | aviso sai como se fosse da Revisão, ou aparece depois de resolvido | gravação e relevância no Postgres; canais dublê | EV-25, EV-26 e EV-27 uma vez por rodada; irrelevante depois da decisão |
| V-11 | REQ-012, REQ-018, REQ-020, tabela do §7, NFR-03 | ação errada na tela; aceite sem confirmação; leitor vê botões | componentes com resposta controlada da API | contagens; botões por estado; confirmação nos três aceites; código mudado; leitor |
| V-12 | US-03 a US-05 ponta a ponta | as partes funcionam sozinhas, mas não conectadas | UI, API, worker, banco e git; agente roteirizado | publicação bloqueada → iniciar → 1 quebra → corrigir → aprovada → publicação liberada |
| V-13 | §14, §20 | migration pulada, dados antigos perdidos ou rollback que falha | Postgres | aplica sobre ciclos existentes; rollback com ciclo de Regressão gravado |

## 24. Definição de pronto

- `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration` e `pnpm --dir apps/web test` verdes.
- `pnpm typecheck`, `pnpm lint` e `pnpm build` verdes.
- `pnpm --dir apps/web e2e:prepare`, V-12 e os e2e atuais de QA e publicação verdes. Os e2e de publicação ganham uma Regressão aprovada na preparação dos dados.
- Skills iguais em `.agents` e `.claude`; `AGENTS.md` coerente com BR-01.
- Nenhum `[PRECISA ESCLARECER]` na spec.

Durante a implementação valem as regras atuais do `AGENTS.md`, porque a Regressão ainda não existe para esta feature.

---

## Questões em aberto

Nenhuma. Decisões da operadora em 2026-12-23: todas as execuções da suíte vão para a Regressão; QA só com o que a feature mudou; etapa obrigatória com aceite, em todas as rotas e iniciada pela operadora; correção sugerida e aplicada só com o pedido dela; depois da correção, os testes que falharam e a suíte completa; aprovação vence quando o código muda; instáveis não bloqueiam; aceite permitido sem resultado; avisos como no QA; sem meta nem medição de tempo.

## Sugestões fora do escopo

- Citar no corpo do PR as quebras aceitas — quem revisa o PR saberia do risco.
- Reduzir a passada de lentes e os tours da skill `qa-execution` em features pequenas — é o próximo maior bloco de tempo do QA.
- Repetir a medição do §1 depois de 5 features — mostra se o QA ficou abaixo de 2 horas.

## Histórico

- 2026-12-23 — Criação da spec.
- 2026-12-24 — DEC-05: Regressão sem o e2e completo e com a branch atualizada antes da rodada; BR-01 com economia de e2e em todas as etapas.
- 2026-12-29 — DEC-05: o avanço só com fast-forward dá lugar à integração da base com resolução de conflito pela IA (`docs/specs/conflitos-antes-da-publicacao/spec.md`, Issue #76).
