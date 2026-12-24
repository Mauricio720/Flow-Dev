---
title: "Revisão de conformidade 003: Troca automática de conta ao estourar o limite"
type: test
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 003: Troca automática de conta ao estourar o limite

> **Data:** 2026-12-18 · **Escopo:** feature inteira, depois da rodada de correções da review-002 (`reviews/correcoes-002.md`) · **Intervalo:** mudanças não commitadas sobre `HEAD` (a015550) na branch `flow/issue-52`
> **Spec:** `docs/specs/troca-automatica-de-conta/spec.md`, `_tasks.md`, `task_01.md` a `task_06.md` · **Regras lidas:** `AGENTS.md`, `.agents/rules/code-standards.md`, skill `software-testing`

## Veredito: APROVADO

O único achado da review-002 (M-1) foi corrigido. Agora o teste do "Tentar de novo" com a troca desligada prova o efeito real da ação. A rodada mudou só esse arquivo de teste, sem código de produção nem spec. Nenhum achado novo.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/account-switch-off-retry.test.ts` | exit 0 · 1 arquivo, 2 testes passaram | ✅ |
| `find apps packages/api/src packages/api/test docs -newer reviews/review-002.md` | só `account-switch-off-retry.test.ts`, `correcoes-002.md`, `etapa.md` e `_tasks.md`. Este último só por causa da linha da review-002 gravada por esta revisão | — |
| Suítes completas, typecheck, lint e e2e | não repetidos, porque nenhum código de produção mudou desde a review-002. Na review-002: `test` 1369 ✅, `test:integration` 1700 ✅, `typecheck` ✅, `lint` 0 erros ✅, e2e V-12 1 passou ✅. Na review-001: `apps/web test` 1321 ✅ | — |

## Conferência dos achados da review-002

| Achado | Conferência rodada | Resultado |
|---|---|---|
| M-1 | o teste acima passa; li o arquivo (`account-switch-off-retry.test.ts:36-51`) | ✅ corrigido |

O teste fez algo diferente do que a review-002 pediu, e com razão. A review-002 supôs que o retry abriria uma segunda sessão. O código mostra outra coisa: `needsReplacement` (`packages/api/src/application/services/review/reviewStepActions.ts:108-110`) só troca a sessão quando ela está `ended` ou `launch_failed`, ou quando a conta mudou. Com a sessão `interrupted`, o pedido volta para a mesma sessão, e esse é o comportamento de hoje (seção 9). Então a premissa da revisão anterior estava errada, não a correção.

O teste agora confere três coisas:
- o ciclo sai de `failed` (linha 46);
- a sessão interrompida recebe exatamente uma mensagem nova da pessoa (linha 47);
- ela continua sendo a única sessão do ciclo, em "Pessoal" e com `continuesSessionId: null` (linhas 49-50).

Sem `request(world, "retry")`, a asserção da linha 46 falha. Com isso, o teste deixa de passar quando a ação não acontece, que era o defeito apontado.

O `grep` da Conferência da review-002 não casa, porque ele vinha da premissa errada da segunda sessão. A prova válida é o teste rodado acima.

## Conformidade com a spec

Todos os itens seguem ✅ como na review-002:
- REQ-001 a REQ-020;
- US-01 a US-05;
- B-01 a B-08;
- NFR-01 a NFR-04;
- DEC-01 a DEC-05;
- migration 0071, S-1 e fora de escopo.

O item que mudou desta vez é o "Não muda #1" (troca desligada): ✅. Agora V-10b prova o "Continuar" do plano e o "Tentar de novo" da revisão na conta escolhida, sem sucessora.

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| `.ts` ≤ 100 linhas (`code-standards.md`) | ✅ | `account-switch-off-retry.test.ts` tem 52 linhas |
| Sem comentários, sem linhas em branco dentro de funções | ✅ | conferido no arquivo alterado |
| Asserção sobre efeito observável (`software-testing`) | ✅ | o estado do ciclo e as mensagens entregues, não chamadas de mock |

## Achados

Nenhum.

## O que depende de você
- **Verificação manual (§22), das revisões anteriores, ainda aberta:** o texto real de limite das CLIs atuais e a troca com assinaturas reais do Claude Code e do Codex. Conferir também se o agente de fato continua bem a partir da conversa em texto da cadeia, com a mensagem pendente no fim.

## Falhas preexistentes
Nenhuma.

## Divergências entre o relatório do implementador e a evidência
Nenhuma. O desvio que `correcoes-002.md` registra confere com o código (`reviewStepActions.ts:108-110`) e com o teste rodado.

## Prompt de correção

Nenhuma correção.
