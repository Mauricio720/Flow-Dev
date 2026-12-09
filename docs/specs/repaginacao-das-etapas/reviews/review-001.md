---
title: "Revisão de conformidade 001: Repaginação das etapas do trabalho atribuído"
type: frontend
complexity: medium
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 001: Repaginação das etapas do trabalho atribuído

> **Data:** 2026-12-09 · **Escopo:** feature inteira (task_01 a task_07, todas `completed`) · **Intervalo:** mudanças não commitadas sobre `main` (a9f81b7) na branch `flow/issue-38`
> **Spec:** `docs/specs/repaginacao-das-etapas/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

Nenhum bloqueante. A barra, as sub-abas, os dialogs, Detalhes e os e2e de viewport estão implementados e verdes. Há dois achados importantes: o REQ-023 não é cumprido ao fechar por "Cancelar" os dialogs de QA, de nova tentativa de QA e de publicação (o foco não volta ao gatilho), e o B-03 (polling muda o estado com o dialog aberto) não tem teste. Pela regra do relatório, achado importante tira o "com ressalvas", e por isso o veredito é REPROVADO. São correções pequenas e locais.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 2 | 2 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir apps/web test` | exit 0 · 189 arquivos, 1085 testes passaram (94 s) | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm lint` (via `rtk proxy`; o wrapper falhou ao ler o JSON) | exit 0 | ✅ |
| `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web e2e:prepare` | exit 0, banco recriado e migrado | ✅ |
| `test:e2e` com os 10 specs de V-11/V-12 em lote (`work-stage-layout`, `worktree-choice`, `route-switch`, `work-accounts`, `task-plan`, `plan-run`, `direct-execution-review`, `review-fix-batches`, `qa-cycle`, `publication`) | exit 1 · 8 passaram, 3 falharam, 1 pulado (`task-plan` V-41, `test.fixme` anterior) | ⚠️ |
| Reexecução isolada de `qa-cycle`, `direct-execution-review` e `plan-run` | exit 0 · 1 passou em cada (32,6 s, 42,1 s e 41,0 s) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 7 dicas; 3 confirmadas (M-1), 2 falsos positivos (máscara de bits em `WorkDetailTabs.test.tsx:76-77`; `_tasks.md`) | — |

Falhas do lote, todas inferidas como instabilidade de ambiente e não da feature, porque passam isoladas e sem nenhuma mudança:
- `qa-cycle`: `PostgresError: deadlock detected` no purge da fixture, o deadlock do purge e2e já conhecido;
- `direct-execution-review:47` ("Aprovada na rodada 1") e `plan-run:67` ("Plano concluído" na barra): esperas que estouraram o tempo com os workers em paralelo.

Ficou sem prova `task-plan.spec.ts` V-41, que continua `test.fixme` (lacuna anterior a esta issue, aceita pela pessoa responsável no registro de `task_04`). `pnpm build` não foi rodado nesta revisão; o registro de `task_07` diz que ele passou.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 / RN-05 | ✅ | `WorkHeader.tsx:7-11`, `ClaimBadge.tsx:6-17` · `ClaimBadge.test.tsx` |
| REQ-002 / RN-04 / DEC-04 | ✅ | `useDetailsTab.tsx:10` (`state: null`, legenda), `WorkDetailsTab.tsx:14-17`, ordem em `OperatorStages.tsx:54` · `WorkDetailTabs.test.tsx` |
| REQ-003 | ✅ | `initialTabId` (`OperatorStages.tsx:24-32`) nunca devolve `details`. Exceção sem planejamento em S-1 |
| REQ-004 | ✅ | `WorkDetail.tsx:34`, `WorkNotices.tsx:4` · V-09f |
| REQ-005 | ✅ | `planningBarModel.ts:22`; `NotStartedNote` removido do topo · `planningBarModel.test.ts` |
| REQ-010 / DEC-01 | ✅ | `stageBarContract.ts`, `StageBar.tsx`, modelos `*BarModel.ts` · `StageBar.test.tsx` e testes de modelo |
| REQ-011 | ✅ | `StageTabs.tsx:26` (`sticky top-0`) · e2e V-11c passou |
| REQ-012 | ✅ | `PlanningCommandNotice.tsx:10-12`; alertas em `useReviewTab.tsx:25`, `useQaStageTab.tsx:20`, `TasksBarActions.tsx:39-42` |
| REQ-013 | ✅ | `planningBarModel.ts:65`, `tasksBarModel.ts:45`, `reviewBarModel.ts:26`, `qaBarModel.ts:29` |
| REQ-014 | ✅ | `ReviewActions.tsx:31,37`, `QaActions.tsx:26,30`, `WorktreeRemoval.tsx:25`, `ReplanControl`, `RegenerateTasksConfirm` |
| REQ-015 | ✅ / S-2 | `BarAction.tsx:10-16` com `aria-describedby`; Iniciar sessão, Remover worktree, Publicar e Iniciar QA. "Iniciar revisão com bloqueio" ver S-2 |
| REQ-020 / DEC-02 | ✅ | `ReviewStartAction`, `QaStartAction`, `QaRetryAction`, `PublicationStartAction` com `StartFormDialog` |
| REQ-021 | ✅ | V-06e, V-06g (aceite fecha e abre o terminal) |
| REQ-022 | ✅ | V-06c, V-04c, V-06g (recusa mantém o dialog e os valores) |
| REQ-023 | 🟡 | Esc devolve o foco em todos (V-06a/d/g/h). "Cancelar" só devolve na Revisão (`ReviewStartAction.tsx:27-30`); QA, nova tentativa de QA e publicação não → **I-1** |
| REQ-030–033 | ✅ | `PlanningStage.tsx`, `TasksSubTabs.tsx`, `ReviewStage.tsx`, `QaStage.tsx` · V-08b–e |
| REQ-034 / RN-02 | ✅ | `subTabModel.ts:19-33` · `subTabModel.test.ts` |
| REQ-035 / DEC-03 | ✅ | `useFlowPick.ts:7-11` · `useFlowPick.test.tsx`, V-07h |
| REQ-036 | ✅ | `StageSubTabs.tsx:33-39` · `StageSubTabs.test.tsx` |
| REQ-037 / RN-03 | ✅ | `TasksSubTabs.tsx:24` (desabilitada); `ReviewRoundList.tsx:20`, `QaRoundList.tsx:20` · V-07g, V-07h |
| REQ-040 | ✅ | Busca V-14 do registro de `task_07` conferida por amostragem; os e2e usam os rótulos antigos |
| REQ-041 / DEC-05 | ✅ | `useTasksTab.tsx:29-30`, `tasksBarModel.ts:47`; `PlanSaveBar`/`PlanRunBar` removidos · V-02e/f |
| REQ-042 | ✅ | V-02i |
| REQ-043 / B-06 | ✅ | `forReader` (`planningBarModel.ts:69`), ramos de leitora nos modelos; `operate` falso com worktree removido (`OperatorStages.tsx:41`) · V-10a–f |
| B-01 | ✅ | Planejamento + Detalhes · V-09 |
| B-02 | ✅ | V-07h (`ReviewSubTabs.test.tsx:29`) |
| B-03 | 🟡 | Desenho correto: o botão de início fica sempre montado (`ReviewActions.tsx:26`, `QaControls.tsx:17,25`, `PublicationStartAction`), mas nenhum teste muda o estado por polling com o dialog aberto → **I-2** |
| B-04 | ✅ | V-02g (`TasksBar.test.tsx:36-44`) |
| B-05 / NFR-01 | ✅ | e2e V-11a/V-11b: faixa ≤ 35%, sem rolagem horizontal (passou) |
| B-07 | ✅ | V-09g |
| NFR-02 | ✅ | `StageBar.tsx:8,10`; `StartFormDialog.tsx:22` |
| NFR-03 | ✅ | Nenhuma classe `animate-`/`transition` nova (busca V-14) |
| DEC-06 | ✅ | `e2e/fixtures/stageBar.ts`, `work-stage-layout.spec.ts`; `expectStageBarInViewport` nos specs por etapa |
| P-4 (DESIGN.md) | ✅ | Seções Barra da etapa, Sub-abas, Dialog de início e Detalhes; a regra de "uma única etapa" saiu |
| §9 não muda | ✅ | `initialTabId` inalterado; `withSessionAttention` mantido; suíte V-13 verde; "Encerrar" sem confirmação e "Parar" com confirmação, como na `main` |
| §4 fora de escopo | ✅ | Nenhuma procedure, tabela ou migration; nenhuma dependência nova |
| V-12c | 🟡 (aceito) | `task-plan.spec.ts:41` continua `test.fixme` (anterior); `plan-run` cobre Executar pela barra |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts/.tsx` (`code-standards.md`, "File Size"; `_tasks.md` Restrições) | ❌ (testes) | Código de produção ok; 3 testes passaram do limite ou cresceram acima dele → M-1 |
| Funções ≤ 30 linhas, ≤ 3 parâmetros | ✅ | Componentes e modelos lidos; parâmetros como objeto |
| Sem comentários | ✅ | Nenhum comentário adicionado (scanner) |
| Sem strings/números mágicos; textos em `*Copy.ts` | ✅ | `stageBarCopy.ts`, `workCopy.ts`, `publicationCopy.ts` |
| Sem código morto deixado pela mudança | ❌ | `RUN_REGION_LABEL` sem uso → M-2 |
| Lint e typecheck | ✅ | exit 0 |
| E2E: locators acessíveis, sem produção, sem `skip` novo (`e2e-testing.md`) | ✅ | `getByRole` e `getByText`; único `data-testid` (`stage-fixed-area`) justificado para medir a faixa; banco por worktree |

## Achados

### I-1 (Importante): "Cancelar" não devolve o foco ao botão da barra em três dialogs
- **Onde:**
  - `components/QaStartAction.tsx:28`: `onCancel={() => setOpen(false)}`
  - `components/QaRetryAction.tsx:44`: `onClick={() => setOpen(false)}`
  - `components/PublicationStartAction.tsx:32`: `onCancel={() => setOpen(false)}`
- **Contra:** REQ-023 ("QUANDO o dialog fechar sem envio, o foco DEVE voltar ao botão da barra que o abriu"), NFR-02.
- **Problema:** só o Esc passa pelo `close` do `StartFormDialog`, que devolve o foco. O "Cancelar" desmonta o dialog e o foco cai no `body`, perdendo o lugar de quem navega pelo teclado. A Revisão faz certo (`ReviewStartAction.tsx:27-30`) e tem teste (V-06d, "Cancelar"); QA e Publicação não têm teste do caminho "Cancelar". Achado inferido da leitura do código.
- **Correção esperada:** os três "Cancelar" devolvem o foco ao gatilho, como na Revisão. Uma forma é expor do `StartFormDialog` o mesmo fechamento usado no Esc. Cada caso ganha um teste "Cancelar devolve o foco".

### I-2 (Importante): B-03 sem teste
- **Onde:** `ReviewStartDialog.test.tsx:42-52` (V-06c usa `serve(null)` fixo: o polling nunca muda o estado com o dialog aberto); o mesmo vale para QA e publicação.
- **Contra:** B-03 ("O dialog não fecha sozinho no meio da edição") e o "Foco de revisão" 2 de `_tasks.md`.
- **Problema:** o desenho atende, porque o botão de início fica montado com `visible=false`. Mas, se alguém voltar a montar o `ReviewStartAction` só quando `shown.includes("start")`, o dialog fecha no próximo polling e nenhum teste falha. Contraexemplo: trocar `sequence` por `shown` em `ReviewActions.tsx:26` mantém a suíte verde.
- **Correção esperada:** um teste de componente abre "Iniciar revisão", escolhe um valor, avança o polling até um ciclo `reviewing` (outra aba iniciou) e verifica que o dialog continua aberto com o valor. Ao enviar, aparece a recusa do servidor.

### M-1 (Menor): testes acima de 100 linhas
- **Onde:** `ReviewStartForm.test.tsx` (100 → 112), `WorkAccountsSection.test.tsx` (99 → 102), `WorkDetail.test.tsx` (107 → 113, já acima e cresceu).
- **Contra:** `code-standards.md` ("Never create classes or `.ts` files with more than 100 lines") e as Restrições globais de `_tasks.md` (".ts/.tsx").
- **Correção esperada:** separar os casos novos em arquivos próprios, como as outras tarefas fizeram, sem mudar asserções.

### M-2 (Menor): constante sem uso
- **Onde:** `planRunCopy.ts:4`: `export const RUN_REGION_LABEL = "Execução do plano";`
- **Contra:** a região saiu por desenho (REQ-041, registro de `task_07`); a constante ficou órfã.
- **Correção esperada:** remover a constante.

## Atualizações de spec a discutir
- **S-1. Trabalho sem planejamento (`planning.status === null`, por exemplo `publication_required`).** A lista mostra só "Detalhes", que fica aberta (`OperatorStages.tsx:52`), contra a letra do REQ-003. Além disso, "Trabalho ainda não iniciado" some: na `main`, `NotStartedNote` aparecia nesse caso, porque `workStarted` trata `null` como não iniciado. A spec (REQ-005 e B-01) supõe que o Planejamento existe. Falta decidir se, sem planejamento, a aba Detalhes leva a frase "Trabalho ainda não iniciado" ou se o caso fica como está.
- **S-2. REQ-015, "Iniciar revisão com bloqueio".** Os bloqueios da revisão (critérios ausentes, tarefas faltando) podem ser ultrapassados dentro do formulário ("Revisar mesmo assim"), e o contrato não tem portão como o do QA. Desabilitar o botão da barra impediria isso, por isso o código mantém o botão habilitado e mostra o aviso no dialog. Sugestão: tirar "Iniciar revisão" da lista do REQ-015.
- **S-3. RN-01, Revisão.** Em "aprovada", a barra mantém "Iniciar revisão" como secundária, além de "Aceitar revisão" (comportamento atual, desvio 1 de `task_05`). Com sessão aguardando resposta, "Parar revisão" e "Parar QA" continuam como secundárias. A tabela não lista esses casos.
- **S-4. RN-03.** Sem decisão (aguardando, em análise ou com falha), a sub-aba "Decisão" fica vazia, porque estado e motivo estão na barra (observação 9 de `task_03`). A spec não define frase de vazio para ela.

**Decisões da pessoa operadora (2026-12-09):**
- **S-1:** sem planejamento, a barra da aba Detalhes mostra "Trabalho ainda não iniciado" e a explicação atual. REQ-005 e B-01 devem ser atualizados, e a correção entra no Lote 1 (item 3).
- **S-2:** ajustar a spec. "Iniciar revisão" sai da lista do REQ-015; o botão continua habilitado e o aviso fica no dialog (Lote 1, item 4).
- S-3 e S-4 seguem abertas.

## Divergências entre o relatório do implementador e a evidência
- `task_07` diz "specs e2e de V-11 e V-12 verdes sem skip". Na prática, `task-plan.spec.ts:41` continua `test.fixme` (aceito no registro de `task_04`), e no lote paralelo 3 specs falharam por instabilidade de ambiente; isolados, passam.
- O registro de `task_07` (V-14) apontou `RUN_REGION_LABEL` órfã e não removeu; virou M-2.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | frontend | medium | I-1, I-2, S-1, S-2 (decididas) | task_02, task_03, task_05, task_06 | — |
| 2 | refactor | low | M-1, M-2 | task_02, task_04, task_05 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1: foco ao cancelar, teste do B-03 e decisões S-1/S-2 · frontend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes o relatório `docs/specs/repaginacao-das-etapas/reviews/review-001.md` (achados I-1 e I-2), a spec (REQ-023, B-03, NFR-02) e `.agents/rules/code-standards.md`.
> 1. **I-1** (task_06 · 06.2/06.3): em `apps/web/src/features/issues/assigned-work/components/QaStartAction.tsx`, `QaRetryAction.tsx` e `PublicationStartAction.tsx`, o "Cancelar" deve fechar o dialog e devolver o foco ao botão da barra que o abriu, igual ao Esc e ao `cancel` de `ReviewStartAction.tsx:27-30` (REQ-023). Prefira um único caminho de fechamento compartilhado com o Esc do `StartFormDialog`, em vez de copiar `requestAnimationFrame` em três lugares. Testes: em `QaStartDialog.test.tsx` e `PublicationDialog.test.tsx` (ou em arquivos novos, se passarem de 100 linhas), "Cancelar" de Iniciar QA, de Tentar de novo (QA) e de Publicar devolve `document.activeElement` ao botão da barra e não chama o cliente.
> 2. **I-2** (task_05 · 05.3): teste de componente para o B-03. Abrir "Iniciar revisão" na barra, mudar o modelo do revisor, avançar o polling (fake timers, como em `ReviewSubTabs.test.tsx:29-39`) para um ciclo `reviewing` vindo de outra aba e verificar que o dialog continua aberto com o valor escolhido. Enviar e verificar a mensagem de recusa do servidor no dialog. O teste deve falhar se `ReviewActions.tsx:26` montar só as ações de `shown`.
> 3. **S-1** (decidido, task_02/task_03): sem planejamento (`planning.status === null`) e com `workStarted` falso, a barra da aba Detalhes (`hooks/useDetailsTab.tsx`, montada por `OperatorStages.tsx:52`) mostra `NOT_STARTED_TITLE` como frase e `NOT_STARTED_NOTE` como detalhe. Com o trabalho iniciado, mantém a legenda atual. Teste em `WorkDetailTabs.test.tsx` (ou num arquivo novo): sem planejamento e não iniciado → a frase aparece na região "Estado e ações da etapa". Atualize REQ-005 e B-01 em `spec.md` (com uma linha no Histórico) para descrever esse caso.
> 4. **S-2** (decidido, só spec): em `spec.md`, tire "Iniciar revisão com bloqueio" da lista do REQ-015 e registre que os bloqueios da revisão aparecem no dialog, com "Revisar mesmo assim". Nenhuma mudança de código.
>
> Restrições: até 100 linhas por arquivo, 30 por função, 3 parâmetros, sem comentários, sem linhas em branco dentro de funções, textos em `*Copy.ts`, nenhum rótulo novo.
> Ao terminar, rode e mostre a saída de: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaStartDialog.test.tsx src/features/issues/assigned-work/components/PublicationDialog.test.tsx src/features/issues/assigned-work/components/ReviewStartDialog.test.tsx src/features/issues/assigned-work/components/StartFormDialog.test.tsx` (e os arquivos novos), `pnpm --dir apps/web typecheck` e `pnpm lint`. Não marque como concluído sem essa saída.

### Lote 2: limites de tamanho e código morto · refactor · low

> Corrija, sem mudar comportamento nem asserções:
> 1. **M-1** (task_02, task_05): leve os casos excedentes de `apps/web/src/features/issues/assigned-work/components/ReviewStartForm.test.tsx` (112 linhas), `WorkAccountsSection.test.tsx` (102) e `WorkDetail.test.tsx` (113) para arquivos de teste novos e coesos, deixando cada arquivo com no máximo 100 linhas (`code-standards.md`, "File Size").
> 2. **M-2** (task_04): remova `RUN_REGION_LABEL` de `apps/web/src/features/issues/assigned-work/planRunCopy.ts` (sem uso).
>
> Ao terminar, rode e mostre a saída de: `pnpm --dir apps/web exec vitest run` nos arquivos tocados e nos novos, `wc -l` desses arquivos, `pnpm --dir apps/web typecheck` e `pnpm lint`.
