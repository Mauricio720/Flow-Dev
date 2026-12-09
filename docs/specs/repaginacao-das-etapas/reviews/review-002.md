---
title: "Revisão de conformidade 002: Repaginação das etapas do trabalho atribuído"
type: test
complexity: high
verdict: APROVADO COM RESSALVAS
lotes: 2
---

# Revisão de conformidade 002: Repaginação das etapas do trabalho atribuído

> **Data:** 2026-12-09 · **Escopo:** feature inteira, reconferindo as correções da review-001 (I-1, I-2, M-1, M-2, S-1 e S-2 decididas) e tudo o que elas tocaram · **Intervalo:** mudanças não commitadas sobre `main` (a9f81b7) na branch `flow/issue-38`
> **Spec:** `docs/specs/repaginacao-das-etapas/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md`, `reviews/review-001.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `e2e-environment`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

As quatro correções de código da review-001 estão feitas e provadas por testes que falham pelo motivo certo. Restam dois achados menores, sem efeito no comportamento da tela:
- a spec não recebeu as atualizações decididas em S-1 e S-2;
- dois specs e2e da feature estouram o tempo quando rodam em paralelo (isolados, passam).

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 2 | 2 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir apps/web test` | exit 0 · 195 arquivos, 1090 testes (eram 1085: +5 novos, nenhum caso perdido nas divisões) | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `rtk proxy pnpm lint` | exit 0 | ✅ |
| `test:e2e` em lote com os specs tocados pelas correções (`work-stage-layout`, `work-accounts`, `direct-execution-review`, `review-fix-batches`, `qa-cycle`, `publication`) | exit 1 · 6 passaram, 2 falharam: `Test timeout of 30000ms exceeded` em `qa-cycle:62` e `direct-execution-review:52` | ⚠️ → M-2 |
| Reexecução isolada de `qa-cycle` e de `direct-execution-review` | exit 0 · 1 passou em cada (31,2 s e 37,6 s com o servidor) | ✅ |
| Diagnóstico de duração (`--reporter=list --workers=1`, só para medir) | `direct-execution-review` 20,6 s, `qa-cycle` 15,4 s, com orçamento padrão de 30 s por teste | — |

O banco e2e do worktree (`flow_dev_e2e_issue38`) foi preparado na review-001 e reaproveitado; nenhuma migration nova. `pnpm build` não foi rodado: nenhuma rota ou configuração de build mudou desde a review-001.

## Conferência das correções da review-001

| Achado | Status | Evidência |
|---|---|---|
| I-1: "Cancelar" devolve o foco (REQ-023) | ✅ | `StartFormDialog.tsx:11,27` passa o mesmo `close` do Esc para o corpo (`children(close)`). `QaStartAction.tsx:28`, `QaRetryAction.tsx:45`, `PublicationStartAction.tsx:32` e `ReviewStartAction.tsx:30` usam esse `close`. Teste `StartDialogCancel.test.tsx` (3 casos: foco volta ao botão da barra e o cliente não é chamado). Contraexemplo: voltar a `setOpen(false)` deixa o foco no `body` e o `waitFor` falha |
| I-2: B-03 | ✅ | `ReviewStartDialogPolling.test.tsx:20-36`: abre o dialog, muda o modelo, o polling traz um ciclo `reviewing`, o dialog continua o mesmo nó com "sonnet" e o envio mostra a recusa. Contraexemplo: montar só `shown` em `ReviewActions.tsx:26` desmonta o dialog e o teste falha |
| M-1: testes acima de 100 linhas | ✅ | `ReviewStartForm.test.tsx` 91, `WorkAccountsSection.test.tsx` 93, `WorkDetail.test.tsx` 78. Casos movidos para `ReviewStartCancel`, `ReviewStartAvailability`, `WorkAccountsKeyboard` e `WorkDetailRefresh`, com as asserções preservadas |
| M-2: `RUN_REGION_LABEL` | ✅ | Removida de `planRunCopy.ts`; nenhuma referência restante |
| S-1 (código): frase "não iniciado" em Detalhes | ✅ | `useDetailsTab.tsx:9-12`: sem planejamento e não iniciado, a barra mostra `NOT_STARTED_TITLE` + `NOT_STARTED_NOTE`. A legenda da lista fica em `caption` (`stageTabs.ts:9`, `StageTabList.tsx:20`). Teste `WorkDetailTabs.test.tsx:69-74` |
| S-1 / S-2 (spec) | ❌ | `spec.md` sem alteração: REQ-005 (linha 118) e B-01 (linha 201) não citam o caso sem planejamento; REQ-015 (linha 126) ainda lista "Iniciar revisão com bloqueio"; Histórico sem linha nova → M-1 |

O que as correções tocaram foi reconferido:
- O `StartFormDialog` mudou de contrato (`children` virou função), e todos os quatro chamadores foram ajustados; o typecheck passa.
- Esc, aceite e recusa continuam cobertos por V-06a–h, todos verdes.
- A legenda da lista em Detalhes continua "Fonte, permissões e contas" quando a barra mostra "não iniciado" (`StageTabList.tsx:20`).
- RN-04 se mantém, e o restante da conformidade da review-001 continua válido.

## Conformidade com a spec

Sem mudança em relação à review-001, exceto:

| Item | Status | Evidência |
|---|---|---|
| REQ-023 | ✅ | Ver I-1 acima |
| B-03 | ✅ | Ver I-2 acima |
| REQ-005 / B-01 (caso sem planejamento, decidido em S-1) | ✅ código · ❌ texto da spec | `useDetailsTab.tsx:10-11`; spec não atualizada (M-1) |
| REQ-015 (decidido em S-2) | ✅ código · ❌ texto da spec | Botão habilitado e aviso no dialog, como decidido; spec não atualizada (M-1) |
| V-12d / V-12e | ✅ isolados · ⚠️ em paralelo | M-2 |
| Demais REQ, RN, B, NFR, DEC, §9 e §4 | ✅ | Como na review-001 |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por arquivo (`code-standards.md`) | ✅ | Todos os arquivos tocados ≤ 100; os testes acima de 100 restantes (`QaControls`, `OperatorStagesQa`, `QaDocuments`, `QuestionRequestCard`, `useQaTab`, `usePlanningActions`) não cresceram nesta feature |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem linhas em branco em funções | ✅ | Arquivos tocados lidos |
| Textos em `*Copy.ts` | ✅ | `NOT_STARTED_*` e `DETAILS_LEGEND` em `workCopy.ts` |
| Não aumentar timeout nem reduzir workers para contornar lentidão; investigar (`AGENTS.md`, Verificação) | ⚠️ | Nada foi aumentado; a lentidão em paralelo segue sem diagnóstico → M-2 |
| Spec ajustada com o que mudou (spec §24, Definição de pronto) | ❌ | M-1 |

## Achados

### M-1 (Menor): a spec não registra as decisões S-1 e S-2
- **Onde:** `docs/specs/repaginacao-das-etapas/spec.md:118` (REQ-005), `:126` (REQ-015), `:201` (B-01) e o Histórico (`:396`).
- **Contra:** spec §24 ("esta spec ajustada com o que mudar durante a implementação"); review-001, Lote 1, itens 3 e 4.
- **Problema:** o código segue as decisões da pessoa operadora, mas o contrato escrito ainda diz o contrário. O REQ-015 ainda manda desabilitar "Iniciar revisão" com bloqueio, e nenhum requisito descreve a frase na barra de Detalhes. A próxima revisão ou implementação pode "corrigir" o código de volta.
- **Correção esperada:**
  - REQ-005 e B-01 descrevem o caso sem planejamento: só Detalhes, com "Trabalho ainda não iniciado" e a explicação na barra; Detalhes é inicial apenas nesse caso.
  - O REQ-015 deixa de listar "Iniciar revisão" e registra que os bloqueios da revisão aparecem no dialog, com "Revisar mesmo assim".
  - O Histórico ganha uma linha de 2026-12-09.

### M-2 (Menor): `qa-cycle` e `direct-execution-review` estouram o tempo em paralelo
- **Onde:** `apps/web/e2e/direct-execution-review.spec.ts:52` e `apps/web/e2e/qa-cycle.spec.ts:62`.
- **Evidência:**
  - Nas duas rodadas em lote desta feature (review-001 e esta), os dois specs falharam. Nesta, os dois por `Test timeout of 30000ms exceeded`; na review-001, `qa-cycle` caiu no deadlock do purge.
  - Isolados, passam.
  - Sozinho, `direct-execution-review` leva 20,6 s dos 30 s padrão, porque a feature adicionou passos ("Aceitar revisão" e o recarregamento, desvio 8 de `task_05`).
- **Comportamento que escapa:** nenhum da tela; o risco é o gate de feature/release (e2e completo) ficar vermelho de forma intermitente. Achado confirmado pela execução; a causa (contenção do servidor ou do worker de sessões com vários workers) é inferida.
- **Correção esperada:** investigar onde o tempo vai (trace do Playwright nas duas jornadas em lote) e reduzir esperas evitáveis, ou dividir a jornada de `direct-execution-review` em testes independentes. Não aumentar `timeout` nem reduzir workers (`AGENTS.md`). Se a causa for anterior a esta issue, registrar como tal.

## Atualizações de spec a discutir
- **S-3 (aberta desde a review-001). RN-01, Revisão:** em "aprovada", a barra mantém "Iniciar revisão" como secundária, e com sessão aguardando resposta "Parar revisão" e "Parar QA" seguem como secundárias. A tabela não lista esses casos.
- **S-4 (aberta desde a review-001). RN-03:** a sub-aba "Decisão" fica vazia enquanto não há decisão; falta uma frase de vazio ou o registro de que ela fica vazia.

## Divergências entre o relatório do implementador e a evidência
- Os itens 3 e 4 do Lote 1 da review-001 pediam a atualização da `spec.md`, e ela não foi feita (só o código e o teste do item 3) → M-1.
- `etapa.md` foi gravado como `etapa: review`, `lote: 2`; não há "Registro de execução" das correções nos arquivos `task_NN.md`. Não é exigido pela review-001, mas o histórico das correções fica só no código.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | docs | low | M-1 | task_02, task_05 | — |
| 2 | test | high | M-2 | task_05, task_06 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1: registrar S-1 e S-2 na spec · docs · low

> Edite só `docs/specs/repaginacao-das-etapas/spec.md`. Leia antes `reviews/review-001.md` (seção "Decisões da pessoa operadora") e `reviews/review-002.md` (M-1).
> 1. REQ-005 e B-01: descreva o caso sem planejamento (`planning.status` nulo, por exemplo esperando publicação): a lista tem só Detalhes, que é a aba inicial apenas nesse caso, e a barra mostra "Trabalho ainda não iniciado" com a explicação atual enquanto o trabalho não começou. Ajuste o REQ-003 para citar essa exceção.
> 2. REQ-015: tire "Iniciar revisão com bloqueio" da lista e registre que os bloqueios da revisão (critérios ausentes, tarefas faltando) aparecem no dialog, com "Revisar mesmo assim".
> 3. Histórico: uma linha de 2026-12-09 com as duas decisões.
>
> Não altere código. Ao terminar, mostre `git diff docs/specs/repaginacao-das-etapas/spec.md`.

### Lote 2: lentidão dos e2e de Revisão e QA em paralelo · test · high

> Leia `reviews/review-002.md` (M-2), a skill `e2e-environment` e `.agents/rules/e2e-testing.md`.
> 1. **M-2** (task_05 · V-12d, task_06 · V-12e): com `E2E_DATABASE_NAME=flow_dev_e2e_issue38`, rode `pnpm --dir apps/web test:e2e e2e/work-stage-layout.spec.ts e2e/work-accounts.spec.ts e2e/direct-execution-review.spec.ts e2e/review-fix-batches.spec.ts e2e/qa-cycle.spec.ts e2e/publication.spec.ts --trace on` e use os traces para achar onde `direct-execution-review` e `qa-cycle` gastam o tempo em paralelo. Corrija a causa: espere pelo estado certo em vez de esperas longas, tire passos redundantes ou divida a jornada de `direct-execution-review` em testes independentes, cada um com o próprio seed. Se a causa estiver fora desta feature (por exemplo, o deadlock do purge), registre a evidência e não mascare.
>
> Restrições: não aumente `timeout`/`testTimeout`, não reduza workers, sem `test.skip`/`fixme` novos, testes independentes e com locators acessíveis.
> Ao terminar, mostre a saída de duas execuções seguidas do comando em lote acima, ambas verdes, e de `pnpm --dir apps/web typecheck` e `pnpm lint`.
