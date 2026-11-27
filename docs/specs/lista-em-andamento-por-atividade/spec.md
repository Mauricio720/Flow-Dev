# Spec: Lista "Em andamento" ordenada por atividade, com etapa e andamento

> **Status:** Em revisão · **Data:** 2026-11-27 · **Nível:** L3 spec-first
> **Contexto lido:** Issue #19 e imagem anexada; `apps/web/src/features/issues/assigned-work/components/{ActiveWork,ActiveRow,ActiveCounts,OperatorStages}.tsx`, `workProgress.ts`, `stageTabs.ts`, `executionModel.ts`, `reviewModel.ts`, `activeState.ts`, `hooks/{useActiveWork,useTasksTab,useReviewTab}.ts*`, `apps/web/src/hooks/usePolling.ts`; `packages/api/src/application/services/assigned-issues/assignedWorkReader.ts`, `infra/database/dao/assigned-issues/{claimReads,workProgressReads}.ts`, `application/services/tasks-set/taskSetLoader.ts`, schemas de `task_terminal_*`, `task_review_cycles`, `task_artifact_versions`; `packages/api/test/assigned-work-progress.test.ts`.

## Resumo para revisão

- **O que muda:** a lista "Em andamento" (Trabalho atribuído) passa a mostrar primeiro os trabalhos com atividade mais recente. Cada item mostra a etapa atual com o estado (por exemplo, "Execução · Em andamento"), uma frase sobre o que está acontecendo e a data da última atividade. A lista se atualiza sozinha a cada 15 s enquanto a aba está visível.
- **Por quê:** hoje a lista segue a ordem de reivindicação e só conhece o planejamento. Por isso todo trabalho aprovado aparece como "Planejamento · Concluída / Rota do planejamento aprovada", mesmo com spec, tarefas, sessão rodando ou revisão.
- **Decisões principais:** a etapa é calculada no servidor com a mesma regra que escolhe a aba inicial da página do trabalho (DEC-01). A última atividade é o maior horário entre os registros do trabalho, calculado na consulta, sem coluna nova (DEC-02). O cursor passa a usar (última atividade, id), e a troca de posição entre páginas fica a cargo da deduplicação e da atualização periódica (DEC-03).
- **Riscos principais:** o custo da consulta com muitos eventos de sessão (mitigado pelos índices por sessão que já existem e pelo limite de 50 por página); a regra de etapa divergir da página do trabalho (mitigado por um módulo único de regra no servidor, testado pelo mesmo oráculo).
- **Como vamos verificar:** integração no Postgres real para a ordem, o cursor, a etapa e a frase; testes de componente para o item e o polling; um e2e da lista com dois trabalhos em etapas diferentes.
- **Pendências:** nenhuma bloqueante.

---

# Parte 1 — Produto

## 1. Contexto e problema

A página Trabalho atribuído tem a seção "Em andamento", com os trabalhos reivindicados e os filtros "Minhas" e "Do projeto". Cada item mostra título, número da Issue, rota, pessoa operadora, data de reivindicação, um selo e uma frase. Hoje:

- a ordem segue a data de reivindicação, não o que está sendo mexido;
- o selo e a frase consideram só o planejamento. Depois da aprovação da rota, todo trabalho fica em "Planejamento · Concluída / Rota do planejamento aprovada" (imagem da Issue);
- a lista só é buscada quando a página abre ou o filtro muda.

A página de cada trabalho já sabe qual etapa está em curso: ela abre em Revisão, Execução, Tarefas, Spec ou Planejamento, nessa prioridade.

## 2. Usuários e papéis

| Papel | Vê na lista | O que muda |
|---|---|---|
| Pessoa operadora do trabalho | Seus trabalhos ("Minhas") e os do projeto | Etapa, estado e frase no vocabulário de quem age ("Aguardando você") |
| Outra pessoa do projeto (leitora) | Trabalhos de terceiros em "Do projeto" | Mesma etapa; estados que esperam ação aparecem como "Aguardando a pessoa operadora" |

As permissões de leitura da lista não mudam (seção 9).

## 3. Objetivos

- O-1: o trabalho com a atividade mais recente aparece no topo da lista.
- O-2: cada item diz em que etapa o trabalho está e qual o estado dela.
- O-3: cada item diz em uma frase o que está acontecendo agora.
- O-4: a lista acompanha o trabalho sem recarregar a página.

## 4. Fora de escopo

- O histórico de rascunhos de Issue (os rótulos "Gerando draft", "Publicada" etc.). A imagem e a pessoa usuária apontaram a lista "Em andamento".
- A fila de Issues atribuídas ainda não reivindicadas, que continua como está.
- A etapa de publicação e PR (Issue #20, ainda em spec). Ela entra na lista quando existir.
- Ordenar ou filtrar por outro critério escolhido na tela: a ordem é única.
- Atualização em tempo real por push: o padrão do repositório é polling.

## 5. Histórias de usuário

### US-01 — Ver primeiro o que está sendo mexido (P1)
Como pessoa operadora, quero que os trabalhos com atividade mais recente fiquem no topo, para achar rápido o que está em curso.
- **Teste independente:** dois trabalhos reivindicados; atividade nova no mais antigo; ele passa para o topo.
- **Cenários de aceite:**
  1. **Dado** #13 reivindicada em 25/11 13:57 e #18 em 26/11 10:24, **quando** uma sessão de #13 registra um evento às 17:10 de 27/11, **então** #13 aparece antes de #18.
  2. **Dado** dois trabalhos sem nenhuma atividade depois da reivindicação, **quando** a lista abre, **então** o reivindicado por último aparece primeiro.
  3. **Dado** 25 trabalhos e páginas de 20, **quando** a pessoa clica em "Carregar mais", **então** os 5 restantes aparecem em ordem e nenhum se repete.

### US-02 — Ver etapa, estado e o que está acontecendo (P1)
Como pessoa operadora ou leitora, quero ver em cada item a etapa atual, o estado e uma frase do que está acontecendo, sem abrir o trabalho.
- **Teste independente:** trabalhos em etapas diferentes mostram selos e frases diferentes.
- **Cenários de aceite:**
  1. **Dado** um trabalho com sessão do Claude rodando, **quando** a lista abre, **então** o selo é "Execução · Em andamento" e a frase cita a sessão do Claude rodando.
  2. **Dado** um trabalho com 7 tarefas, 3 concluídas e nenhuma sessão ativa, **então** o selo é "Tarefas · Em andamento" e a frase é "3 de 7 tarefas concluídas".
  3. **Dado** um ciclo de revisão aprovado com ressalvas na rodada 2, **então** o selo é "Revisão · Aguardando você" para a operadora e "Revisão · Aguardando a pessoa operadora" para quem lê.
  4. **Dado** um trabalho só com o planejamento em revisão, **então** o selo e a frase continuam iguais aos de hoje ("Planejamento · Aguardando você" / "Revise e aprove a rota do planejamento").

### US-03 — Saber quando foi a última atividade (P2)
Como pessoa operadora, quero ver "atualizada em" em cada item, para entender a ordem.
- **Cenários de aceite:**
  1. **Dado** um evento de sessão em 27/11 17:10, **então** o item mostra "atualizada em 27/11, 17:10" junto de "reivindicada em".
  2. **Dado** nenhuma atividade após a reivindicação, **então** "atualizada em" é igual à data de reivindicação.

### US-04 — Lista que se atualiza sozinha (P2)
Como pessoa operadora, quero que a lista acompanhe o trabalho enquanto a deixo aberta.
- **Cenários de aceite:**
  1. **Dado** a lista aberta e visível, **quando** uma sessão começa em outro trabalho, **então** em até 15 s esse trabalho sobe e mostra "Execução".
  2. **Dado** a aba em segundo plano, **então** a lista não faz buscas até voltar a ficar visível.
  3. **Dado** uma busca periódica que falha, **então** os itens já exibidos continuam na tela.

## 6. Requisitos funcionais

- **REQ-001** (US-01): o sistema DEVE ordenar a lista "Em andamento" pela última atividade do trabalho, da mais recente para a mais antiga, nos filtros "Minhas" e "Do projeto".
- **REQ-002** (US-01): o sistema DEVE considerar como última atividade o horário mais recente entre os registros listados em RN-01.
- **REQ-003** (US-01): SE dois trabalhos tiverem a mesma última atividade, ENTÃO o sistema DEVE desempatar por um identificador estável, sempre na mesma ordem.
- **REQ-004** (US-01): QUANDO a pessoa pede a página seguinte e nenhuma atividade aconteceu entre as duas buscas, o sistema DEVE devolver os itens seguintes sem repetir nem pular nenhum.
- **REQ-005** (US-01): SE um item já exibido aparecer de novo numa página seguinte porque mudou de posição, ENTÃO a lista DEVE exibi-lo uma única vez.
- **REQ-006** (US-02): o sistema DEVE mostrar em cada item a etapa atual escolhida pela regra RN-02.
- **REQ-007** (US-02): o sistema DEVE mostrar o estado da etapa atual com os rótulos da página do trabalho ("Concluída", "Em andamento", "Falhou", "Pendente", "Aguardando você"; para quem lê, "Aguardando a pessoa operadora").
- **REQ-008** (US-02): o sistema DEVE mostrar em cada item a frase de RN-03 correspondente à etapa e ao estado.
- **REQ-009** (US-02): os contadores do cabeçalho ("N em andamento", "N aguardando ação", "N com falha") DEVEM usar o estado da etapa atual de cada item.
- **REQ-010** (US-03): o sistema DEVE mostrar em cada item "atualizada em <data e hora>" com a última atividade, mantendo "reivindicada em".
- **REQ-011** (US-04): ENQUANTO a aba estiver visível, a lista DEVE buscar de novo os itens exibidos a cada 15 s e ao voltar o foco para a janela.
- **REQ-012** (US-04): SE uma busca periódica falhar, ENTÃO a lista DEVE manter os itens exibidos sem mostrar erro. O erro só aparece quando a pessoa troca o filtro ou carrega mais.
- **REQ-013** (US-02): SE o conjunto de tarefas existir mas não puder ser lido, ENTÃO o item DEVE mostrar a etapa Tarefas com a frase "Não foi possível ler as tarefas" e o restante da lista DEVE carregar normalmente.

## 7. Regras de negócio

**RN-01 — Registros que contam como atividade:** a reivindicação; as mudanças do planejamento (início, conclusão, falha, aprovação, decisão e troca de rota); a escolha da worktree; cada versão capturada de spec ou de arquivo de tarefa; o salvamento do plano de sessões; o início, a falha de abertura e o fim de cada sessão no terminal; cada evento e cada mensagem dessas sessões; cada mudança do ciclo de revisão. Sinais de vida periódicos da sessão (pulso e captura de tela) **não** contam.

**RN-02 — Etapa atual** (a mesma prioridade da aba inicial da página do trabalho; vence a primeira que se aplica):

| Ordem | Condição | Etapa | Estado |
|---|---|---|---|
| 1 | Ciclo de revisão aberto | Revisão | estado da aba Revisão |
| 2 | Alguma sessão ativa (não encerrada nem com falha de abertura) | Execução | estado da sessão mais recente |
| 3 | Conjunto de tarefas existe | Tarefas | "Concluída" se todas concluídas; senão "Em andamento" |
| 4 | Spec capturada | Spec | "Concluída" |
| 5 | Alguma sessão já existiu | Execução | estado da sessão mais recente |
| 6 | Senão | Planejamento | regra atual |

Um ciclo de revisão encerrado (aprovado, ressalvas aceitas ou parado) não é aberto. Nesse caso a etapa cai para as linhas seguintes, como acontece na página.

**RN-03 — Frase por etapa** (quem lê vê "Aguardando a pessoa operadora continuar o fluxo." sempre que o estado for "Aguardando você"):

| Etapa | Frase |
|---|---|
| Planejamento | a frase atual (por exemplo, "Rota do planejamento aprovada") |
| Spec | "Spec pronta. Gere as tarefas." |
| Tarefas | "N de M tarefas concluídas" ou, na exceção de REQ-013, "Não foi possível ler as tarefas" |
| Execução | "Sessão do <agente>: <rótulo do estado da sessão>", com os rótulos já usados na aba Execução |
| Revisão | o título da rodada já usado na aba Revisão (por exemplo, "Rodada 2 · Revisando com Codex") |

**RN-04 — Polling:** o intervalo é de 15 s. A busca periódica reapresenta a mesma quantidade de itens que está na tela, até 50; não há busca com a aba oculta.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Trabalho reivindicado sem planejamento | Etapa Planejamento, "O planejamento ainda não começou.", atualizada em = reivindicada em | RN-02, US-03 |
| B-02 | Trabalho muda de posição entre "Carregar mais" e a busca seguinte | Aparece uma vez só; se pulou, volta na próxima busca periódica | REQ-005, DEC-03 |
| B-03 | Sessão com falha de abertura e nenhuma outra | Execução · Falhou | RN-02 linha 5 |
| B-04 | Revisão aprovada e sessão nova aberta depois | Execução (a revisão não está aberta) | RN-02 |
| B-05 | Lista vazia | Mensagem vazia atual, sem polling de erro | seção 9 |
| B-06 | Mais de 50 itens carregados | A busca periódica recarrega só os 50 primeiros, e "Carregar mais" continua disponível | RN-04 |
| B-07 | Troca de filtro durante uma busca periódica | Vale o resultado do filtro escolhido por último | seção 9 |

## 9. Comportamento que não muda

- QUANDO a pessoa abre "Minhas" ou "Do projeto", o sistema DEVE CONTINUAR A listar só trabalhos reivindicados do projeto, com as mesmas regras de acesso.
- O sistema DEVE CONTINUAR A mostrar título com link, número da Issue, rota, pessoa operadora e "reivindicada em".
- Os trabalhos só no planejamento DEVEM CONTINUAR com o selo e a frase de hoje.
- As mensagens de lista vazia e de falha DEVEM CONTINUAR iguais.
- A fila de Issues atribuídas e a página de cada trabalho DEVEM CONTINUAR sem mudança de comportamento.
- Um cursor antigo, emitido antes da mudança, DEVE CONTINUAR a ser recusado como cursor inválido, sem quebrar a página.

## 10. Requisitos não funcionais

- **NFR-01** (desempenho): uma página de 20 itens responde em até 500 ms no p95 com 20 trabalhos que tenham 5.000 eventos de sessão cada, no banco de teste local.
- **NFR-02** (desempenho): uma página não faz consultas por item. Etapa, tarefas, revisão e sessões são lidas em lote para todos os itens da página.
- **NFR-03** (acessibilidade): a etapa e o estado ficam no texto do selo, não só na cor. "Atualizada em" usa `<time>` com data ISO.
- **NFR-04** (privacidade): a frase não expõe conteúdo de mensagens nem de eventos. Ela usa só rótulos fixos, nomes de agente e contagens.

## 11. Premissas e dependências

- O conjunto de tarefas é lido dos arquivos capturados no banco, como já faz a aba Tarefas. Não depende do conector local.
- As sessões de revisão também são sessões no terminal. Os eventos delas contam como atividade (RN-01) e, com o ciclo aberto, a etapa é Revisão.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O `assignedIssues.active` continua sendo a única fonte da lista. A consulta ganha a última atividade (subconsultas de `max` por trabalho, combinadas com `GREATEST`), ordena por ela e pagina por (última atividade, id do claim). Depois da página, um leitor em lote monta o andamento de cada item: etapa, estado e os dados da frase. A regra RN-02 fica num módulo puro no `packages/api`, alimentado pelo mesmo tipo de dado que a página do trabalho usa. A frase final é montada no frontend a partir de campos estruturados, para reaproveitar os rótulos que já existem (`executionCopy`, `reviewModel`, `progressCopy`). `useActiveWork` passa a usar `usePolling`.

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| `claimReads.readActive` | Ordem e cursor por última atividade | `packages/api/src/infra/database/dao/assigned-issues/` | Alterado |
| `workActivityReads` | Expressão SQL da última atividade (RN-01) | idem | Novo |
| `workProgressReads` | Leitura em lote de revisão, sessões e conjunto de tarefas | idem | Alterado |
| `workStageRule` | RN-02 pura: etapa e estado a partir do andamento | `packages/api/src/application/services/assigned-issues/` | Novo |
| `AssignedWorkReader.active` | Cursor `{ activityAt, id }` | idem | Alterado |
| `workProgress.ts` / `progressCopy.ts` | Selo e frase (RN-03), vocabulário de quem lê | `apps/web/src/features/issues/assigned-work/` | Alterado |
| `ActiveRow` | "Atualizada em" | idem `/components` | Alterado |
| `useActiveWork` / `activeState` | Polling de 15 s, recarga dos itens exibidos, falha silenciosa | idem | Alterado |

## 14. Modelo de dados

Sem migration. A última atividade é calculada com os índices existentes: `task_terminal_events (session_id, occurred_at)`, `task_terminal_messages (session_id, occurred_at)` e `task_terminal_sessions (task_id, opened_at)`. Se NFR-01 falhar, a mitigação está em §21.

## 15. Interfaces e contratos

`assignedIssues.active`: a entrada não muda (`projectId`, `filter`, `cursor?`, `limit` de 1 a 50). A saída ganha campos:

```ts
type WorkStage = "planning" | "spec" | "tasks" | "execution" | "review";
type WorkProgress = {
  route: string | null;
  stage: WorkStage;
  stageState: "done" | "current" | "failed" | "pending" | "yours";
  tasks: { completed: number; total: number } | null;   // null quando ilegível (REQ-013)
  session: { agent: string; status: TerminalSessionStatus } | null;
  review: { round: number; state: ReviewState; reviewer: string; executor: string; needsAnswer: boolean } | null;
};
type ActiveWorkItem = { /* campos atuais */ lastActivityAt: string; progress: WorkProgress };
```

O `stage` atual do item (o `planningStatus`) continua existindo para a frase do planejamento. Erros: os mesmos de hoje. Um cursor que não decodifica para `{ activityAt, id }` gera `invalid_cursor`.

## 16. Fluxos principais

1. **Página:** autoriza (`personalContext`) → `readActive` filtra os claims `claimed` do projeto (e da pessoa, em "Minhas") → calcula `last_activity_at` → ordena por `last_activity_at desc, claim.id desc` → `limit + 1` → `readProgress(taskIds)` em lote → `workStageRule` por item → resposta.
2. **Polling:** `usePolling(refresh, 15_000)` → `active.query({ filter, limit: min(itens exibidos, 50) })` → substitui os itens; em caso de falha, mantém o estado (REQ-012). Uma busca obsoleta é descartada pelo contador `latest`, como hoje.

## 17. Decisões técnicas

### DEC-01 — Etapa calculada no servidor, com a regra da página
- **Decisão:** `workStageRule` reproduz `initialTabId` e os estados das abas (`reviewTabState`, `executionTabState`, `tasksTabState`) a partir de dados em lote.
- **Alternativas:** chamar no cliente os procedimentos da página para cada item (N×4 requisições, inviável com polling); guardar a etapa numa coluna (todo escritor de sessão, revisão e captura teria de atualizá-la, com alto risco de esquecer algum).
- **Consequências:** a regra fica em dois lugares (página no cliente, lista no servidor). O teste de integração usa como oráculo a tabela RN-02. Unificar com a página fica em Sugestões.

### DEC-02 — Última atividade calculada na consulta
- **Decisão:** `GREATEST` de `max(...)` por fonte de RN-01, com `COALESCE` para a data de reivindicação.
- **Alternativas:** usar `tasks.updatedAt` (só muda com planejamento e rascunho, não atende US-01 cen. 1); criar uma coluna `last_activity_at` mantida por todos os escritores (exige migration e toques em cerca de 15 escritores).
- **Consequências:** não há escrita nova. O custo cresce com os eventos, por isso NFR-01.

### DEC-03 — Cursor por (última atividade, id) com valor que muda
- **Decisão:** keyset sobre o valor calculado. Os itens que mudam de posição entre páginas são tratados pela deduplicação que já existe (`uniqueByTask`) e pelo polling.
- **Alternativas:** devolver todos os trabalhos sem paginação (muda o contrato e o volume não tem limite); usar um snapshot por cursor (complexo demais para o ganho).
- **Consequências:** sem atividade entre as buscas, REQ-004 vale. Com atividade, um item pode pular uma página até a próxima busca periódica (B-02).

## 18. Segurança, privacidade e permissões

A autorização continua em `AssignedWorkReader.active` (`personalContext`) e o filtro por projeto continua na consulta. Os dados novos são só rótulos, contagens e nome de agente (NFR-04). O cursor continua vinculado a projeto, pessoa e filtro (`encodeBoundCursor`).

## 19. Observabilidade

Não se aplica: leitura sem efeitos. O `manifestInvalid` do `TaskSetLoader` continua registrando conjuntos ilegíveis.

## 20. Migração, rollout e reversão

Sem migration nem flag. Os cursores antigos passam a ser inválidos (seção 9). Como o cliente recarrega do início ao trocar de filtro, o impacto é nenhum. Para reverter, basta reverter o código.

## 21. Riscos técnicos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Consulta lenta com muitos eventos | Média | Lista lenta a cada 15 s | `LATERAL` com `max` por sessão usando os índices; se NFR-01 falhar, trocar por coluna desnormalizada numa DEC nova |
| Regra da lista divergir da página | Média | Lista e página dizem etapas diferentes | Testes com o oráculo RN-02 nos dois lados |
| Ler o conjunto de tarefas de 20 trabalhos | Baixa | Resposta mais lenta | Carregar só o manifesto e os arquivos da pasta mais recente, como já faz o `TaskSetLoader` |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Baseada na skill `software-testing`. A ordem, o cursor e a última atividade são riscos de SQL, então ficam em `packages/api/test` com o Postgres descartável real (`assigned-support`), sem dublês. Lá também entram a etapa e os dados da frase, montados a partir de registros reais. `workStageRule` recebe um teste puro de tabela. No web, Vitest com Testing Library para selo, frase, "atualizada em" e polling, com relógio falso e `trpc` dublado. Um e2e (Playwright, `e2e:prepare`, porta 3100) cobre a jornada principal. O relógio é controlado com horários explícitos nos registros de teste.

**Sem prova automática:** a sensação de ordem com sessões reais do Claude e do Codex gerando eventos em ritmo real.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | US-01 cen. 1–2, REQ-001–003, RN-01 | ordem ainda por reivindicação; pulso de sessão conta; empate instável | `assignedIssues.active` + Postgres real | evento de sessão sobe o item; mensagem, captura de versão e mudança de revisão sobem; pulso não sobe; empate por id |
| V-02 | US-01 cen. 3, REQ-004, seção 9 (cursor antigo) | duplica ou pula entre páginas; cursor antigo aceito | API + Postgres real | 25 itens em páginas de 20 + 5; cursor `{claimedAt,id}` vira `invalid_cursor` |
| V-03 | REQ-006–007, RN-02, B-01, B-03, B-04 | prioridade errada; revisão encerrada vence | `workStageRule` puro (tabela) | as 6 linhas de RN-02 + B-03 + B-04 |
| V-04 | REQ-006, REQ-013, NFR-02 | dados da etapa não chegam do banco; conjunto ilegível derruba a lista | API + Postgres real | revisão aberta, sessão ativa, tarefas 3/7, manifesto inválido; número fixo de consultas por página |
| V-05 | US-02 cen. 1–4, REQ-008, RN-03, NFR-04 | frase errada por etapa; quem lê vê "Aguardando você" | `ActiveRow` (Vitest + DOM) | uma frase por etapa; variante de leitura; planejamento igual a hoje |
| V-06 | REQ-009 | contadores ainda pelo planejamento | `ActiveCounts` (Vitest) | execução conta como em andamento; revisão com ressalvas como aguardando ação |
| V-07 | US-03, REQ-010, NFR-03 | data ausente ou trocada pela de reivindicação | `ActiveRow` (Vitest) | as duas datas; `<time dateTime>` |
| V-08 | US-04, REQ-011–012, RN-04, B-06, B-07 | não faz polling; faz com a aba oculta; apaga a lista em falha | `useActiveWork` + `activeState` (relógio falso, `trpc` dublado) | busca em 15 s; nada com a aba oculta; falha mantém itens; recarrega até 50; troca de filtro vence |
| V-09 | REQ-005, B-02 | item repetido após mudar de posição | `activeReducer` (puro) | página 2 traz item já exibido e ele aparece uma vez |
| V-10 | US-01 + US-02 ponta a ponta | partes desconectadas na tela | UI + API + banco e2e | dois trabalhos: o de planejamento e o com sessão; o com sessão fica no topo com "Execução" |
| V-11 | NFR-01 | consulta lenta com volume | API + Postgres real | 20 trabalhos × 5.000 eventos; página em ≤ 500 ms |
| V-12 | seção 9, B-05 | regressão em vazio, falha e filtros | testes atuais de `ActiveWork`/`assigned-work.test.ts` | continuam passando sem mudar o oráculo |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` passam.
- `pnpm --dir apps/web test`, `pnpm typecheck` e `pnpm lint` passam.
- `pnpm --dir apps/web e2e:prepare` e o spec de V-10 passam sem `fixme` nem skip.
- Nenhum `[PRECISA ESCLARECER]` restante; a spec é atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma. As decisões de produto foram respondidas em 2026-11-27: lista "Em andamento", última atividade, etapa com estado e frase, "atualizada em" e polling de 15 s.

## Sugestões fora do escopo

- Extrair a regra RN-02 para um pacote compartilhado e fazer a página do trabalho também usá-la (elimina o risco de divergência de DEC-01).
- Mostrar a etapa de publicação e PR quando a Issue #20 for implementada.

## Histórico

- 2026-11-27 — Criação da spec (Issue #19), com as decisões da pessoa usuária: lista "Em andamento", ordenação por última atividade, etapa + estado + frase, "atualizada em" e polling de 15 s.
