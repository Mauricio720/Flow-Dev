---
title: "Revisão de conformidade 003: Etapa de QA (feature inteira, após as correções da review-002)"
type: test
complexity: medium
verdict: REPROVADO
lotes: 1
---

# Revisão de conformidade 003: Etapa de QA (feature inteira, após as correções da review-002)

> **Data:** 2026-11-29 · **Escopo:** feature inteira, com foco nas correções da review-002 (retentativa do QA na rodada 1 e registros) e no que elas tocaram (`reviewStepActions.ts`, testes de ações, registros das tarefas) · **Intervalo:** mudanças não commitadas sobre `main` (`3e57ca4`)
> **Spec:** `docs/specs/etapa-de-qa/spec.md`, `_tasks.md`, `task_01.md` a `task_07.md`, `reviews/review-001.md` e `review-002.md` · **Regras lidas:** `AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`; skills `layered-backend`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

O bloqueante da review-002 foi corrigido. O teste agora sai do estado real (`bloqueada` no teste da rodada 1, sem rodada inserida à mão) e prova a mesma sessão até "Aprovado na rodada 1" e a sessão substituta. Os dois menores também foram resolvidos. Não há defeito de comportamento aberto.

A reprovação vem só do gate de §24. A jornada V-11b falhou em uma de três execuções nesta sessão, por estourar o limite de 30 s do teste. As duas que passaram levaram 27,6 s e 29,5 s, a menos de meio segundo do limite. O `AGENTS.md` proíbe aumentar o timeout, então o tempo da jornada precisa ser reduzido ou explicado. Se você aceitar o risco, este achado sozinho não muda o comportamento da feature.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 1 | 0 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 172 arquivos, 1101 testes | ✅ |
| `pnpm --dir packages/api test:integration` (sem `TEST_DATABASE_URL`) | exit 0 · 286 arquivos (2 pulados), 1208 testes passando, 5 pulados (opt-in, fora desta feature) | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 151 arquivos, 896 testes | ✅ |
| `pnpm typecheck` · `pnpm lint` · `pnpm build` | exit 0 nos três | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 | ✅ |
| `test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts`, execução 1 (logo depois do build, load average 12,6) | exit 1 · 3 passed, 1 failed: V-11b, `qa-cycle.spec.ts:64`, esperando `getByText('Aprovado na rodada 2')`, aos 30,8 s. A tela mostrava "Rodada 1 · Executando com Claude Code · Opus · Médio" e a rodada 1 Reprovada; o ciclo seguia, só não terminou dentro do limite | ❌ |
| mesma execução, 2 (load ≈ 10,7) | exit 0 · 4 passed · V-11b em 27,6 s | ✅ |
| mesma execução, 3 (load ≈ 9,1) | exit 0 · 4 passed · V-11b em 29,5 s | ✅ |

## Conferência dos achados da review-002

| Achado | Status | Evidência |
|---|---|---|
| B-1 (retentativa do QA na rodada 1) | ✅ | `reviewStepActions.ts`, em `retry`: `needsReport = role === "execute" \|\| (cycle.kind === "qa" && role === "qa" && cycle.round > FIRST_ROUND)`. `qa-cycle-actions.test.ts:55` (`it.each([false, true])`): o roteiro chega a `failed / qa / 1` sem rodadas no banco; com a mesma sessão, ela recebe o texto exato de §7.5 e o ciclo termina `approved` na rodada 1, com relatório e versão; com a substituta, a sessão nova tem `attempt = 2`, a chave de §7.5 e o prompt de teste. O caso que inseria uma rodada impossível foi substituído. Rodadas 2 em diante e o papel `execute` continuam exigindo o relatório, como antes. A Revisão (`kind = 'review'`) não passa por essa condição |
| M-1 (registro da 07.2) | ✅ | A 07.2 agora diz "O teste usa o timeout padrão" e remete à seção "Correção M-3" |
| M-2 (registros nas tarefas) | ✅ | Seções de correção da review-001 e da review-002 em `task_02.md:134`, `task_03.md:117`, `task_04.md:179`, `task_05.md:110` e `task_06.md:184`, com comandos e resultados; `reviews/etapa.md` estava em `etapa: review` |

**Regressão:** a única mudança de produção desde a review-002 é uma condição em `reviewStepActions.ts` (85 linhas, dentro do limite). As suítes `review-cycle-*` e `qa-cycle-*` passaram completas. Os itens da spec marcados ✅ na review-002 continuam ✅.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-022 / §7.1 "Tentar de novo" / US-02 cen. 4 | ✅ | ver B-1 acima |
| §7.5 sessão substituta ("na rodada 1, o teste") | ✅ | `qa-cycle-actions.test.ts:55`, caso com substituta |
| V-11 / §24 (spec do V-11 verde) | 🟡 | 2 de 3 execuções verdes nesta sessão e 2 de 3 no registro da Correção M-3; a margem medida é de 0,5 a 2,4 s (I-1) |
| Demais REQ, NFR, B-xx, DEC e "não muda" | ✅ | Como na review-002; nenhum arquivo deles mudou |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Máx. 100 linhas por `.ts`, funções ≤ 30 linhas, sem comentários, sem strings mágicas (`code-standards.md`) | ✅ | `reviewStepActions.ts` 85 linhas; `FIRST_ROUND` com nome |
| Não aumentar timeout nem reduzir workers (`AGENTS.md:42`) | ✅ | Nenhum `test.slow()` nem timeout alterado |
| Investigar a causa da lentidão (`AGENTS.md:42`) | 🟡 | A Correção M-3 mediu, mas deixou a causa como hipótese; ver I-1 |

## Achados

### I-1 (Importante) — A jornada V-11b roda no limite do timeout e falha sob carga
- **Onde:** `apps/web/e2e/qa-cycle.spec.ts:44-68`. O teste inteiro faz login, liga o clone pela tela de configurações (`linkClone`), inicia o QA, espera o plano, a Reprovada, a captura e Executando, envia uma mensagem pelo terminal e espera "Aprovado na rodada 2", tudo dentro dos 30 s padrão do teste.
- **Contra:** §24, "o spec do V-11 verde"; `AGENTS.md:42`; `software-testing` (um teste intermitente cobrindo a jornada crítica).
- **Problema:** nesta sessão, falhou uma vez em três e passou em 27,6 s e 29,5 s. O registro da M-3 mostra o mesmo padrão (18 s sem concorrência, timeout com concorrência). Não há defeito de produto: na falha, o ciclo estava em Executando com a rodada 1 Reprovada e seguia normalmente. O problema é que o orçamento de tempo do teste não comporta a jornada quando a máquina está carregada. Consequência: o gate da feature passa ou falha conforme a carga da máquina.
- **Correção esperada:** reduzir o tempo da jornada sem aumentar timeout e sem tirar asserções da spec. Primeiro, medir com o trace do Playwright e os horários do log do worker onde vão os ~28 s (UI de `linkClone`, abertura de sessões, ticks, leituras a cada 3 s até cada estado aparecer). Depois, cortar o que não é a jornada de QA. Por exemplo, ligar o clone por um seed (como outras specs fazem pela skill `e2e-environment`), em vez de passar pela tela de configurações, que já tem seu próprio teste (E2E-010). O resultado esperado é V-11b verde em três execuções seguidas, com margem confortável sob o limite padrão. Se mesmo assim não couber, registrar a medição e levar a decisão à operadora, sem `test.slow()`.

## Atualizações de spec a discutir
- **S-2 (continua aberta desde a review-001):** (a) o texto "não é novo" é usado também para relatório fora de `docs/qa/reports/`, sem `.md` ou não gravado na vez; (b) depois de "Pedir correção", uma Execução substituta recebe o prompt inicial, e não o de ressalvas como na Revisão. As duas seguem §7.4 e §7.5 ao pé da letra, mas falta a confirmação da operadora.

## Divergências entre o relatório do implementador e a evidência
- `task_04.md:184` registra 1.208 testes de integração; esta sessão confirmou 1.208. O registro não fala do Playwright depois da correção do B-1; esta revisão rodou e encontrou I-1.
- Nenhuma outra divergência.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | test | medium | I-1 | task_07 · 07.2 | — |

### Lote 1 — Tempo da jornada V-11b · test · medium

> Leia antes `docs/specs/etapa-de-qa/reviews/review-003.md` (I-1), `AGENTS.md` (verificação e a proibição de aumentar timeout), `.agents/rules/e2e-testing.md` e as skills `e2e-environment` e `software-testing`.
> 1. **I-1** (task_07 · 07.2) — `apps/web/e2e/qa-cycle.spec.ts` e, se precisar, os fixtures em `apps/web/e2e/fixtures/`: meça onde vai o tempo do V-11b com `--trace on` e os horários do log do worker. Corte o que não pertence à jornada de QA, por exemplo trocando o `linkClone` pela tela por um seed do clone verificado. Mantenha todas as asserções atuais: plano com fluxograma desenhado, Reprovada com a captura carregada, Executando, mensagem pelo terminal e "Aprovado na rodada 2" sem recarregar. Não aumente timeouts, não use `test.slow()`, não reduza workers e não troque a leitura periódica do produto (REQ-035, 3 s).
> 2. Registre na task_07 as medições de antes e depois e a causa encontrada.
>
> Ao terminar, rode e mostre: `pnpm --dir apps/web e2e:prepare` e depois `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts e2e/terminal-execution.spec.ts` três vezes seguidas, com a duração do V-11b em cada uma, mais `pnpm --dir apps/web test` e `pnpm typecheck`. Não marque como concluído sem essa saída.
