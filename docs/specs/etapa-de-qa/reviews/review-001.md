---
title: "Revisão de conformidade 001: Etapa de QA (feature inteira)"
type: backend
complexity: high
verdict: REPROVADO
lotes: 4
---

# Revisão de conformidade 001: Etapa de QA (feature inteira)

> **Data:** 2026-11-29 · **Escopo:** feature inteira (task_01 a task_07, todas `completed`, 33/33 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `main` (`3e57ca4`), 182 arquivos
> **Spec:** `docs/specs/etapa-de-qa/spec.md`, `_tasks.md`, `task_01.md` a `task_07.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`; skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing` (critérios de revisão de testes)

## Veredito: REPROVADO

Dois comportamentos da spec quebram com dados reais. "Tentar de novo" numa falha da Execução do QA usa os prompts da Revisão, lança `invalid_path` e deixa o ciclo preso em Executando (REQ-022). Um relatório acima de 1 MB faz o ciclo parar por falha, quando deveria registrar a rodada e mostrar o aviso (B-08). O teste de B-08 só passa porque grava no banco uma versão que a captura real nunca produz. As suítes, o typecheck e o lint estão verdes.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 2 | 3 | 3 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 172 arquivos, 1100 testes | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 0 · 284 arquivos (2 pulados), 1197 testes passando, 5 pulados (opt-in, fora desta feature) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 151 arquivos, 896 testes | ✅ |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 (só `apps/web` tem o script) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 6 arquivos longos, 2 asserções fracas, 2 asserções removidas; confirmados: 1 arquivo `.ts` acima do limite (M-1); as asserções removidas são a lista de skills ampliada, legítima | — |
| `tsx` com `retryPrompt({ cycle: { kind: "qa", … }, role: "execute", … })` | `THROWS invalid_path` para os vereditos `rejected` e `caveats` | ❌ confirma B-1 |

**Não executados nesta sessão:** `pnpm build` e o Playwright `e2e/qa-cycle.spec.ts`. O registro da 07.2 diz que passaram (4 passed em três execuções), mas esta revisão não reproduziu esse resultado. Como o veredito já é REPROVADO, eles ficam para a próxima revisão.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 / NC-06 (aba QA depois da Revisão) | ✅ | `hooks/useQaStageTab.tsx:14`, `qaModel.ts` `qaTabVisible`; `OperatorStagesQa.test.tsx` |
| REQ-002 (padrões) | ✅ | `qaCycleService.ts` `defaults`; `qa-cycle-start.test.ts` V-04c |
| REQ-003 / REQ-004 / REQ-005 | ✅ | `qaCycleService.ts` `start`/`create`; `qaStartChecks.ts`; `reviewStartChecks.ts:20`; V-04a, V-04b, V-04i (Postgres real) |
| REQ-006 / REQ-007 / REQ-008 | ✅ | `requireSessionConfirmation`; `findByRequestKey(…, "qa")`; `qaCycleController.ts:30-37`; V-04d, V-04g, V-04h, V-04e |
| REQ-010 (plano → teste na mesma sessão) | ✅ | `qaCycleTurn.ts:43-48`; V-05a/b/c |
| REQ-011 / REQ-012 / REQ-014 / REQ-018 | ✅ | `qaCycleTurn.ts:25-41`, `:62-84`; `qa-cycle-rounds.test.ts` V-05d (duas sessões em duas rodadas) |
| REQ-013 / REQ-024 / REQ-025 | ✅ | `qaRules.ts`; `qaCycleActions.ts` `accept`/`fix`; V-05f, V-06a |
| REQ-015 / REQ-016 / REQ-017 | ✅ | `qaCycleTurn.ts:32`, `:54-60`; `qa-cycle-failures.test.ts` V-06d/e; `qa-cycle-pending.test.ts` V-06f |
| REQ-019 (sessão interrompida ou encerrada) | 🟡 | Caminho comum `reviewStepFailure.ts`; o teste do QA cobre só `launch_failed` (`qa-cycle-failures.test.ts:33`), sem interrupção nem encerramento (I-2) |
| REQ-020 (posse perdida / planejamento não aprovado) | 🟡 | Guardas comuns `reviewStepGuards.ts`; para o QA só a posse perdida tem teste (`qa-cycle-failures.test.ts:38-45`), o planejamento refeito não (I-2) |
| REQ-021 / REQ-023 / REQ-026 / B-11 | ✅ | `qaCycleActions.ts` `stop`; `qaCycleService.ts` `request`; V-06a, V-06c |
| **REQ-022 (Tentar de novo)** | ❌ | Funciona para QA (`qa_plan`/`qa`), mas na Execução lança `invalid_path` e prende o ciclo (B-1) |
| REQ-030 / REQ-031 / REQ-032 | ✅ | `QaRoundList.tsx`, `useQaContent.ts`, `qaMarkdown.ts:12-17`; `QaDocuments.test.tsx`, `qaMarkdown.test.ts` |
| REQ-033 / B-07 (plano e plano vazio) | ✅ | `drizzleQaContentDao.ts` `planDocuments`, `QaPlan.tsx`; `qa-plan.test.ts` V-09c/d |
| REQ-034 / B-09 / B-10 / DEC-06 / NFR-02 | ✅ | `qaMermaid.ts` (`securityLevel: "strict"`, `htmlLabels: false`, DOMPurify sem `a`/`foreignObject`), `MermaidBlock.tsx`; `MermaidBlock.test.tsx`; e2e V-11b (registro da 07.2) |
| REQ-035 / NFR-03 | ✅ | `useQaTab.ts` + `useReviewPolling`; `useKeyedFetch` por versão; `useQaTab.test.tsx` |
| REQ-036 / REQ-045 | ✅ | `QaSessionButton.tsx`; `QaControls.tsx:23-24` (sem controles para membro); V-09d |
| REQ-037 / DEC-02 | ✅ | `task_qa_images`; `qa-image-route.test.ts` V-08d e `qa-content.test.ts` V-08d (checkout removido) |
| REQ-040 / §7.6 / B-03 a B-06 / NFR-01 / NFR-04 | ✅ | `qaImageRefs.ts`, `qaImageCapture.ts`, `qaImageType.ts`, `checkoutBinaryRead.ts`; V-07d a V-07k (FS temporário e Postgres reais) |
| REQ-041 / V-13g | ✅ | `sessionContext.ts:1`; `.agents/skills/qa-*` com `disable-model-invocation: true`; `session-context-builder.test.ts` |
| REQ-046 / V-08 | ✅ | `qaImageRoute.ts` (401/404, `nosniff`, CSP, cache); `qa-image-route.test.ts` V-08a a V-08c. Ordem da checagem em M-2 |
| §7.3 relatório diferente de **todas** as rodadas anteriores | 🟡 | `reviewStageLoader.ts:60` passa só o último relatório (I-1) |
| §7.5 prompts literais / DEC-03 / DEC-08 | ✅ | `qaPrompts.ts` confere com §7.5, palavra por palavra; `qaPrompts.test.ts` V-03a a V-03h |
| **B-08 (relatório > 1 MB)** | ❌ | A rodada falha com "não é novo" em vez de ser registrada (B-2) |
| B-01 / B-02 / B-12 | ✅ | `qaStageValidation.ts:62`; `qaMarkdown.test.ts`; `bloqueada` com fallback |
| B-13 (revisão nova fecha o gate) | 🟡 | `qaCycleService.ts` usa o último `review` por `started_at`; nenhum teste cobre a revisão nova depois de um QA (I-2) |
| B-14 / V-13f | ✅ | `deletionPurge.ts`, `deletionWork.ts`; `qa-cycle-deletion.test.ts` |
| §14 / §20 / MIG-01 / V-13a–e / DEC-07 / NC-07 | ✅ | `0061_qa_cycles.sql` + rollback, journal, `FEATURE_MIGRATIONS`; `qa-cycles-migration.test.ts` |
| DEC-01 (perfil por tipo no motor) | 🔀 | Os objetos `qaProfile`/`reviewProfile` só são usados pelos testes; o motor desvia por `kind === "qa"` para classes paralelas (I-3) |
| DEC-04 / DEC-05 / NC-02 | ✅ | `{pasta}/qa/etapa.md`; `qaMarkdown.ts` separado; `artifactMarkdown.ts` continua com imagem → alt |
| NC-01 / V-12 (Revisão sem mudança) | ✅ | Filtros `kind = 'review'` em `drizzleReviewCycleDao.ts`, `drizzleReviewCycleView.ts`, `workActivityReads.ts`, `reviewProgressReads.ts`; suíte da Revisão verde; `qa-review-isolation.test.ts` |
| NC-03 / NC-04 / NC-05 | ✅ | V-12b; V-04j (publicação); `terminalEventIngestion.ts:29` (QA não herda a skill de plano) |
| NFR-05 / NFR-06 | ✅ | `qaCaptureAlt`, `diagramLabel`; `kind` em todos os logs (`reviewLog.ts`), `qa_images_captured` em `qaRoundRecorder.ts:28` |
| Fora de escopo (§4) | ✅ | Nada de QA na lista Em andamento, na publicação, imagens em Artefatos, limite de rodadas nem `qa_*` da 0042. `terminal-execution.spec.ts` saiu do `fixme` (justificado na 07.2, ver Divergências) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts` (`code-standards.md:39`) | ❌ | `drizzleReviewCycleWorkerDao.ts` passou de 82 para 101 linhas (M-1). `schema.ts` já tinha 131 e ganhou mais 1. Os testes `.tsx` acima de 100 seguem um precedente do repositório (`QuestionRequestCard.test.tsx` tem 140) |
| Funções até 30 linhas, até 3 parâmetros, sem comentários, sem segredos (`code-standards.md`) | ✅ | Nenhuma violação encontrada nos arquivos novos |
| Strings mágicas extraídas (`code-standards.md`, "Magic Numbers and Strings") | ❌ | `qa/etapa.md` construído em 5 lugares (M-1); regex de UUID inline em `drizzleQaImageDao.ts:16` |
| Não aumentar timeout para contornar lentidão (`AGENTS.md:42`) | ❌ | `test.slow()` em `e2e/qa-cycle.spec.ts:45` (M-3) |
| Camadas: controller → serviço/DAO; contratos em `application/`, implementações em `infra/` (`layered-backend`) | ✅ | `QaCycleController` → `QaCycleService`/`QaContentService`; DAOs `application/database/dao/qa*.ts` + `infra/.../drizzleQa*.ts` |
| tRPC: Zod `.strict()`, `protectedProcedure`, `mapTaskError` (`trpc-nextjs`) | ✅ | `schemas/qa.ts`, `routers/qa.ts` |
| Rota fina, feature-first, `"use client"` só onde precisa (`nextjs-folder-structure`) | ✅ | `app/api/qa-images/[imageId]/route.ts` delega a `lib/http/qaImageRoute.ts`; componentes em `features/issues/assigned-work/` |
| Sem dependência nova | ✅ | `mermaid`, `dompurify` e `marked` já estavam no `package.json` |
| Testes e2e com locators acessíveis e sem produção (`e2e-testing.md`) | ✅ | `getByRole`/`getByLabel`; `seed.operator()`; GitHub falso |

## Achados

### B-1 (Bloqueante) — "Tentar de novo" na Execução do QA envia o prompt da Revisão e prende o ciclo
- **Onde:** `packages/api/src/application/services/review/reviewRetryPrompt.ts:13-16`. Só `qa_plan` e `qa` vão para `qaReplacementPrompt`; o papel `execute` cai em `caveatsPrompt`, `executeInitialPrompt` ou `executeContinuation` da Revisão, e `reportFor` (`reviewPrompts.ts:18-21`) exige o relatório dentro da pasta da spec. Chamadas em `qaCycleActions.ts:63` e `:69`.
- **Contra:** REQ-022; §7.5, "Uma sessão de Execução substituta recebe o prompt inicial do papel"; §7.1, Parada por falha → "Tentar de novo → mesma etapa".
- **Problema:** um relatório de QA (`docs/qa/reports/...`) nunca fica dentro de `{pasta}`, então a montagem do prompt lança `invalid_path`, confirmado com `tsx`. Isso acontece depois de `transition`, que já limpou `pendingAction` e gravou `executing` com um `stepStartedAt` novo. Com a mesma sessão (o caso comum: o turno acabou sem documento válido), nenhuma mensagem é enviada e o ciclo fica em "Executando" até alguém parar. Com uma sessão substituta, o próximo tick chega a se recuperar por `openMissing`, mas só por acaso. Mesmo que não lançasse, o texto mandaria gravar `etapa: review` em `reviews/etapa.md`, e o QA lê `qa/etapa.md`. V-06b (`qa-cycle-request.test.ts:71`) só exercita o papel `qa`.
- **Correção esperada:** num ciclo `qa` com papel `execute`, a mesma sessão recebe de novo a última mensagem da etapa: a inicial, a continuação ou a de ressalvas do QA, conforme a rodada e o veredito. Uma sessão substituta recebe `qaExecutionInitialPrompt`. É preciso um teste de integração para cada caminho (mesma sessão e substituta), e o oráculo é o texto de §7.5.

### B-2 (Bloqueante) — Relatório acima de 1 MB para o ciclo, em vez de registrar a rodada (B-08)
- **Onde:** `reviewStageLoader.ts:62-63`: `if (result.reportPath && !reportVersionId) return { ok: false, reason: reportNotNewReason(documentPath) }`. A captura recusa arquivos acima de `MAX_ARTIFACT_BYTES = 1_048_576` (`fsCheckoutFileReader.ts:32`, `artifactCaptureTrigger.ts:5`), e o banco proíbe versões maiores (`task_artifact_versions_size_check`, `byte_size between 0 and 1048576`). Na tela, `QaReport.tsx:21` só mostra o relatório se a rodada tiver `reportVersionId`.
- **Contra:** B-08, "Rodada registrada; o texto 'Relatório grande' no lugar do relatório"; §7.4, "Relatório grande".
- **Problema:** com um relatório real acima de 1 MB, nenhuma versão é criada. O turno falha com "O relatório indicado em {documento} não é novo." e a rodada não é registrada. O ramo `too_large` de `QaContentService.content` não tem como ser alcançado. O teste `qa-content.test.ts:31` e `:84` insere direto no banco um conteúdo de 1.048.577 bytes com `byteSize` truncado para 1.048.576, um estado que a captura nunca gera. Por isso o teste passaria mesmo com a feature quebrada. V-09m (web) só testa o componente com um `unavailable` fabricado.
- **Correção esperada:** quando o relatório indicado foi gravado na vez, mas a captura falhou por tamanho, a rodada é registrada com `report_path`, sem `report_version_id`, com o veredito e sem captura de imagens. A transição de §7.1 acontece normalmente. `content` devolve `{ unavailable: "too_large", path }`, e a tela lista a rodada e mostra o texto de §7.4. O teste deve gravar no checkout um arquivo de verdade acima de 1 MB e passar pela captura real, sem inserir a versão à mão.

### I-1 (Importante) — Relatório repetido só é comparado com a rodada anterior
- **Onde:** `reviewStageLoader.ts:60`, `previousReportPaths: previous ? [previous] : []`, onde `previous` vem de `previousReportPath`, que devolve só o relatório mais recente (`drizzleReviewCycleWorkerDao.ts:72-75`).
- **Contra:** §7.3, "com caminho diferente dos relatórios das rodadas anteriores do ciclo"; V-01d, "já usado em qualquer rodada anterior".
- **Problema:** na rodada 3, um relatório no caminho da rodada 1 é aceito e sobrescreve o arquivo daquela rodada no checkout. O teste puro (`qaProfile.test.ts` V-01d) passa uma lista, mas a ligação real nunca entrega mais de um caminho.
- **Correção esperada:** o carregador passa todos os `report_path` das rodadas anteriores do ciclo. Um teste de integração deve recusar, na rodada 3, o caminho da rodada 1 com o motivo de §7.4.

### I-2 (Importante) — Casos da spec sem teste do QA: B-13, REQ-019 e a parte "planejamento" do REQ-020
- **Onde:** `qa-cycle-start.test.ts` (V-04a a V-04j), `qa-cycle-failures.test.ts:33-46`.
- **Contra:** V-04, "revisão nova depois de QA"; V-06, "sessão interrompida; … planejamento refeito"; task_04 marca V-06g e V-06h como cobertos (04.7 `[x]`).
- **Problema:** se o gate passasse a olhar o ciclo mais recente de qualquer tipo, ou se as guardas comuns deixassem de valer para `kind = 'qa'`, nenhum teste falharia. A falta de teste do papel `execute` em V-06b é o que deixou B-1 passar.
- **Correção esperada:** (a) com um QA Aprovado e depois uma revisão nova em `reviewing`, `get` devolve o gate fechado com o motivo de §7.4 e o QA anterior continua em `cycle`; com a revisão nova aprovada, o gate abre. (b) Uma sessão de QA `interrupted` e uma `ended` durante Testando levam a Parada por falha com "A sessão foi interrompida ou encerrada antes de terminar a etapa.". (c) Um planejamento refeito, ou que deixou de estar aprovado, durante um QA leva a Parada com "O planejamento não está mais aprovado." e às sessões encerradas.

### I-3 (Importante) — DEC-01 pela metade: os perfis de ciclo não são usados pelo motor
- **Onde:** `cycleProfiles/qaProfile.ts`, `cycleProfiles/reviewProfile.ts:60-79`. Os objetos `qaProfile` e `reviewProfile` só aparecem nos testes; em produção, o único uso é `reviewCycleRules.ts:1`, que reexporta as funções. O motor desvia em `reviewStepTurn.ts:30` e `reviewStepActions.ts:22` (`if (cycle.kind === "qa")`) para `QaCycleTurn` e `QaCycleActions`, que copiam a lógica de turno e de ações da Revisão (`qaCycleActions.ts` repete `ReviewStepActions` quase linha por linha).
- **Contra:** §12, "parametrizados por um perfil de ciclo"; §13, "Motor do ciclo: ler o perfil do ciclo em vez das constantes da revisão"; DEC-01, que rejeitou copiar o motor.
- **Problema:** a duplicação que a DEC-01 queria evitar voltou em menor escala, e B-1 nasceu dela: a retentativa do QA reaproveitou um pedaço da Revisão que não conhece o tipo. Os perfis viraram código morto, testado só por si mesmo.
- **Correção esperada:** escolher uma de duas saídas. Ou o motor passa a ler as finalidades, os documentos, os prompts e as regras pelo perfil do ciclo, e as classes paralelas são removidas. Ou os objetos de perfil sem uso são removidos e a spec é atualizada (§12, §13, DEC-01) para "classes de turno e de ações por tipo", registrando a decisão no Histórico. Ver S-1.

### M-1 (Menor) — Arquivo acima de 100 linhas e caminho do documento repetido
- **Onde:** `drizzleReviewCycleWorkerDao.ts`, 101 linhas (eram 82). `qa/etapa.md` aparece em `reviewStageLoader.ts:42`, `:49`, `qaProfile.ts:5`, `qaStageValidation.ts:25` e `qaPrompts.ts:16`; o regex de UUID está inline em `drizzleQaImageDao.ts:16`.
- **Contra:** `code-standards.md:39` (limite de 100 linhas) e "Magic Numbers and Strings".
- **Correção esperada:** levar `recordReview` com as imagens para um arquivo próprio, ou extrair algo equivalente, até ficar com 100 linhas ou menos. Uma única função `qaStageDocumentPath(folder)` usada por todos esses lugares. Uma constante com nome para o padrão de UUID.

### M-2 (Menor) — A rota de imagem lê os bytes antes de checar o acesso
- **Onde:** `qaImageController.ts:12-15`: `readContent(imageId)` traz até 5 MB e só depois chama `requireRead(actor, image.projectId)`.
- **Contra:** §18, "resolve imageId → task_id e checa a leitura do projeto na mesma consulta"; NFR-01, "junto da leitura da imagem".
- **Problema:** a resposta continua 404 para quem não tem acesso, então nada vaza, mas qualquer sessão autenticada faz o servidor carregar o binário de imagens que ela não pode ver.
- **Correção esperada:** ler primeiro os metadados (`projectId`), autorizar e só então buscar os bytes, ou filtrar pelo acesso na própria consulta. Manter V-08a a V-08c verdes.

### M-3 (Menor) — `test.slow()` na jornada V-11b
- **Onde:** `apps/web/e2e/qa-cycle.spec.ts:45`.
- **Contra:** `AGENTS.md:42`, "Não aumente `testTimeout` … para contornar lentidão; investigue a causa".
- **Problema:** a 07.2 atribui o estouro à carga da máquina e à rota fria (que agora é aquecida em `warmUpServer.ts`), mas o timeout triplicado continua lá e esconde regressões de tempo. O teste levou 26–30 s, já no limite.
- **Correção esperada:** tirar o `test.slow()` e rodar o V-11b três vezes. Se ainda passar dos 30 s, medir onde o tempo vai (abertura da sessão, tick do worker, renderização da `mermaid`) e registrar a causa em vez de aumentar o tempo.

## Atualizações de spec a discutir
- **S-1 (DEC-01, §12, §13):** se a escolha em I-3 for manter as classes por tipo, a spec precisa descrever esse desenho e deixar de prometer que o motor lê um perfil.
- **S-2 (§7.4, motivos de falha):** um relatório fora de `docs/qa/reports/`, sem `.md` ou não gravado na vez recebe hoje "O relatório indicado em {documento} não é novo." (`qaStageValidation.ts:62`), mas §7.4 só prevê esse texto para o relatório repetido (B-01). Decidir se o mesmo texto vale para todos esses casos ou se cada um ganha o seu. Relacionado: depois de "Pedir correção", uma Execução substituta recebe o prompt inicial (`reviewStepOpen.ts:42`) e não o de ressalvas, como §7.5 manda literalmente. Na Revisão, a substituta recebe o de ressalvas. Confirmar qual dos dois é o desejado.

## Divergências entre o relatório do implementador e a evidência
- task_04, 04.6 `[x]` com V-06b ("sessão encerrada é substituída com prompt do estágio correto") → só o papel `qa` é testado; no papel `execute`, o prompt lança `invalid_path` (B-1).
- task_04, 04.7 `[x]` com V-06g e V-06h → só `launch_failed` e a posse perdida são testados; interrupção, encerramento e planejamento refeito não (I-2).
- task_05, V-09b ("Relatório >1 MB … preservando a rodada") e task_06, V-09m → provados com uma versão que a captura real não produz; com um arquivo real, a rodada não é registrada (B-2).
- task_07, 07.2: "Outros gates" (build e e2e) → não reproduzidos nesta sessão; as suítes unitária, de integração e web, o typecheck e o lint foram reproduzidos com a mesma contagem.
- `terminal-execution.spec.ts` saiu do `test.fixme`, o que estava fora do escopo da feature. A justificativa está na 07.2 (a lista de skills mudou e a skill `e2e-environment` manda usar `seed.operator()`), e a mudança é aceitável.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | high | B-1 | task_04 · 04.6 | — |
| 2 | backend | high | B-2, I-1 | task_04 · 04.5, task_05 · 05.1, task_06 · 06.6 | — |
| 3 | test | medium | I-2 | task_04 · 04.1, 04.7 | 1 |
| 4 | refactor | medium | I-3, M-1, M-2, M-3 | task_02, task_04, task_05, task_07 | 1, 2, 3 |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos: o lote 1 mexe em `reviewRetryPrompt.ts`, `qaCycleActions.ts` e `qa-cycle-request.test.ts`; o lote 2 em `reviewStageLoader.ts`, `qaCycleTurn.ts`, `qaRoundRecorder.ts`, no conteúdo e na tela do relatório).

### Lote 1 — Retentativa da Execução do QA · backend · high

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/etapa-de-qa/reviews/review-001.md` (achado B-1), a spec §7.1 e §7.5, `AGENTS.md`, `.agents/rules/code-standards.md` e as skills `layered-backend` e `software-testing`.
> 1. **B-1** (task_04 · 04.6) — `packages/api/src/application/services/review/reviewRetryPrompt.ts` e `qaCycleActions.ts`: num ciclo `kind = 'qa'` com papel `execute`, "Tentar de novo" na mesma sessão reenvia a última mensagem da etapa da Execução do QA. Use `qaExecutionInitialPrompt` na rodada 1 sem ressalvas, `qaExecutionContinuationPrompt` nas rodadas seguintes e `qaCaveatsPrompt` quando o veredito da rodada for `caveats`, sempre com `{documento}` = `{pasta}/qa/etapa.md`. Uma sessão substituta recebe `qaExecutionInitialPrompt` (§7.5). Nenhum caminho do QA pode chamar `reportFor` da Revisão (REQ-022).
>    Testes em `packages/api/test/qa-cycle-request.test.ts`, com Postgres real e runtime roteirizado: (a) Execução em `failed` com a sessão viva → `retry` → `executing` na mesma rodada, mensagem enviada à mesma sessão com o texto exato de §7.5, e a sessão grava `etapa: qa` e o ciclo vai à rodada seguinte; (b) o mesmo com a sessão `ended` → sessão nova `qa_execute` com `attempt + 1` e o prompt inicial da Execução; (c) depois de "Pedir correção" (veredito `caveats`) → retentativa com o prompt de ressalvas. Os oráculos vêm dos textos de §7.5, não do código.
>
> Restrições: arquivos `.ts` com até 100 linhas, funções com até 30, sem comentários, sem dependências novas e sem mudar os textos da Revisão (NC-01; a suíte `review-cycle-*` precisa continuar verde sem mudar seus oráculos).
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-request.test.ts test/review-cycle-request.test.ts`, `pnpm --dir packages/api exec vitest run src/application/services/review`, `pnpm --dir packages/api typecheck`. Não marque como concluído sem essa saída.

### Lote 2 — Relatório grande e relatórios repetidos · backend · high

> Pode rodar em paralelo ao lote 1. Leia antes `reviews/review-001.md` (B-2, I-1), a spec §7.3, §7.4, B-08 e B-01, e as skills `layered-backend`, `nextjs-folder-structure` e `software-testing`.
> 1. **B-2** (task_04 · 04.5, task_05 · 05.1, task_06 · 06.6) — em `reviewStageLoader.ts` (`qa`), `qaCycleTurn.ts`, `qaRoundRecorder.ts`, `drizzleQaContentDao.ts`/`qaContentService.ts` e na web (`QaReport.tsx`, `QaRoundList.tsx`, `qaModel.ts` `defaultQaRound`/`reportKeyOf`, `useQaContent.ts`): quando o relatório indicado foi gravado pela sessão na vez, mas a captura falhou por `too_large` (já fica registrado como falha do artefato), a rodada é registrada com `report_path`, `report_version_id = null` e o veredito, sem captura de imagens, e a transição de §7.1 segue. `content` devolve `{ unavailable: "too_large", path }`, e a tela permite abrir essa rodada e mostra "O relatório passou de 1 MB e não pode ser exibido aqui. Ele está em {caminho}.". O relatório ausente por outro motivo continua falhando como hoje.
>    Testes: integração em que o roteiro grava no checkout um relatório real com mais de 1.048.576 bytes, passa pela captura real e termina com a rodada Reprovada e a Execução aberta. Corrija `qa-content.test.ts` para não inserir uma versão com `byteSize` truncado: crie o estado pela captura ou por uma rodada sem versão. Teste de componente com uma rodada sem `reportVersionId` e `unavailable: "too_large"`.
> 2. **I-1** — `reviewStageLoader.ts:60`: passe a `readQaStage` todos os `report_path` das rodadas anteriores do ciclo (crie uma leitura no DAO de worker, com contrato em `application/database/dao`). Teste de integração: na rodada 3, o relatório com o caminho da rodada 1 → Parada por falha com "O relatório indicado em {documento} não é novo.".
>
> Restrições: as mesmas do lote 1; não mudar o limite de 1 MB nem o check de `task_artifact_versions`; NFR-03 continua valendo (o `get` não traz conteúdo).
> Ao terminar, rode e mostre: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-content.test.ts test/qa-cycle-rounds.test.ts test/qa-cycle-failures.test.ts test/qa-cycle-step.test.ts`, `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work`, `pnpm typecheck`.

### Lote 3 — Testes que faltam no ciclo de QA · test · medium

> Depois do lote 1 (para incluir a retentativa já corrigida nos cenários). Leia `reviews/review-001.md` (I-2), a spec §7.1, B-13, REQ-019 e REQ-020, e a skill `software-testing`.
> 1. **I-2a** (task_04 · 04.1) — `packages/api/test/qa-cycle-start.test.ts`: com um QA `approved` e depois uma revisão nova em `reviewing`, `get` devolve `gate: { open: false, reason: "review_active" }` e `cycle` com o QA anterior; com a revisão nova `approved`, o gate abre; com a revisão nova em `stopped`, devolve `review_not_approved`.
> 2. **I-2b** (task_04 · 04.7) — `qa-cycle-failures.test.ts`: uma sessão de QA `interrupted` e uma `ended` durante Testando → `failed` com "A sessão foi interrompida ou encerrada antes de terminar a etapa.", na mesma rodada.
> 3. **I-2c** — planejamento refeito, ou que deixou de estar aprovado, durante um QA → `stopped` com "O planejamento não está mais aprovado." e as duas sessões `ended`.
>
> Restrições: testes com Postgres real e runtime roteirizado, sem `sleep`, sem aumentar timeouts, com oráculos tirados dos textos de §7.4. Se algum teste falhar, corrija o código e não o oráculo.
> Ao terminar, rode e mostre: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-cycle-start.test.ts test/qa-cycle-failures.test.ts`.

### Lote 4 — Perfis, limites e higiene · refactor · medium

> Depois dos lotes 1, 2 e 3. Leia `reviews/review-001.md` (I-3, M-1, M-2, M-3) e S-1.
> 1. **I-3** (task_02, task_04) — decida com a operadora entre (a) o motor ler o perfil do ciclo e remover a duplicação de `QaCycleActions`/`QaCycleTurn`, ou (b) remover os objetos `qaProfile`/`reviewProfile` sem uso em produção e atualizar §12, §13 e DEC-01 da spec, registrando no Histórico. Pergunte pela AskUserQuestion antes de mexer. Nos dois casos, o comportamento e os testes dos lotes 1 a 3 não mudam.
> 2. **M-1** — `drizzleReviewCycleWorkerDao.ts` com até 100 linhas; uma única função para `{pasta}/qa/etapa.md`, usada por `reviewStageLoader.ts`, `qaProfile.ts`, `qaStageValidation.ts` e `qaPrompts.ts`; o regex de UUID de `drizzleQaImageDao.ts:16` numa constante com nome.
> 3. **M-2** (task_05) — `qaImageController.ts`/`drizzleQaImageDao.ts`: autorizar pelo `projectId` antes de ler os bytes. V-08a a V-08c continuam verdes.
> 4. **M-3** (task_07) — tirar o `test.slow()` de `e2e/qa-cycle.spec.ts:45`; rodar `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts` três vezes. Se passar dos 30 s, investigar e registrar a causa na task_07, sem aumentar o timeout.
>
> Ao terminar, rode o gate de §24 uma vez e mostre a saída: `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration`, `pnpm --dir apps/web test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts`.
