---
title: "Revisão de conformidade 003: Um trabalho por máquina, com troca explícita"
type: backend
complexity: low
verdict: APROVADO
lotes: 0
---

# Revisão de conformidade 003: Um trabalho por máquina, com troca explícita

> **Data:** 2026-12-24 · **Escopo:** correções da review-002 e tudo o que elas tocaram (feature inteira, não commitada) · **Intervalo:** `e3f3885...` árvore de trabalho
> **Spec:** `docs/specs/trabalho-por-maquina/spec.md` · **Registro conferido:** `reviews/correcoes-002.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `software-testing`, `e2e-environment`

## Veredito: APROVADO

Os quatro achados da review-002 foram corrigidos, e as correções não trouxeram problema novo. A trava do envio de anexos agora tem um teste que falha sem ela.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 0 | 2 |

## Correções da review-002

| Achado | Resultado | Evidência |
|---|---|---|
| I-1 Trava do anexo sem prova | ✅ Corrigido | `terminal-attachment-routes.test.ts` usa o serviço real em `notebook` com posse de `casa`; ao remover a trava numa cópia, V-02a falha |
| M-1 Leitura registrava recusa | ✅ Corrigido | `accountFailoverService.ts` lê com `requireOperateWithoutLog`; ao religar o registro na cópia, o caso novo falha; `set` continua recusando e registrando |
| M-2 Regra repetida | ✅ Corrigido | `executionReviewComposition.ts` usa `MachineBoundAuthorization`; nenhuma comparação de máquina na composição |
| M-3 Dois textos para a mesma recusa | ✅ Corrigido | `terminalAttachmentController.ts` usa `machineMessage`; o texto antigo não existe mais |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` · `pnpm --dir apps/web typecheck` | exit 0 · exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso em `useConversationScroll.ts:10` (não alterado) | ✅ |
| API integração, 73 arquivos (criados, alterados e os que cobrem as correções) | exit 0 · 316 passed | ✅ |
| API unidade, 19 arquivos | exit 0 · 101 passed | ✅ |
| Web unidade, 14 arquivos | exit 0 · 107 passed | ✅ |
| `test:e2e work-transfer.spec.ts` · `account-failover.spec.ts` | exit 0 · 1 passed em cada | ✅ |
| Remoção de 2 correções numa cópia em `/tmp`, depois apagada | as 2 detectadas | ✅ |
| `scan_diff.py --worktree --max-lines 100` | nenhum arquivo longo, dependência ou teste desligado; os avisos são a palavra "todo" | ✅ |

Os e2e de `worktree-choice`, `publication`, `regression-cycle` e `session-conversation` passaram na review-002 e não foram repetidos: as correções desta rodada não tocam esses fluxos. A suíte completa e o e2e completo ficam para a Regressão.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-003, NFR-01 | ✅ | V-01a a V-01g |
| REQ-004 | ✅ | V-02a a V-02i, agora com o anexo pela rota HTTP |
| REQ-005 a REQ-008 | ✅ | V-03a a V-03g, V-11b a V-11d |
| REQ-009 a REQ-015, REQ-020, NFR-02, NFR-03 | ✅ | V-04, V-05, V-11 |
| REQ-016 a REQ-019, REQ-021, REQ-022 | ✅ | V-05, V-06, V-07 |
| REQ-023 a REQ-029 | ✅ | V-08, V-09, V-10 |
| NFR-04 | ✅ | V-11k |
| US-01 a US-05 | ✅ | V-01 a V-12 |
| B-01 a B-12 | ✅ | V-02i, V-04 a V-08, V-11i |
| §9 "não muda" | ✅ | V-02h, V-03f, V-09e |
| DEC-01 a DEC-06 | ✅ | A regra da posse mora só em `MachineBoundAuthorization` e na transação |
| §19 logs | ✅ | `refused` só em ação recusada, com a ação real |
| §20 e §24 documentação | ✅ | `MIGRATION.md` e spec atualizados |
| Fora de escopo | ✅ | Nada a mais |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Limites de linhas, sem comentários, até 3 parâmetros (`code-standards.md`) | ✅ | |
| Camadas de backend (`layered-backend`) | ✅ | |
| Rotas e erros tRPC (`trpc-nextjs`) | ✅ | |
| Testes provam o efeito (`software-testing`) | ✅ | |
| Sem dependências novas nem testes desligados | ✅ | |

## Achados

Nenhum.

## O que depende de você
- **Verificação manual:** duas máquinas físicas no mesmo banco, com credencial real do GitHub: trazer um trabalho com commits enviados; depois, desligar a rede da dona com um agente rodando, forçar a troca após 2 minutos e conferir que o agente antigo para quando a rede volta. (da review-001)
- **Conferir as duas premissas de `_tasks.md`:** revisão da execução encerrada na troca forçada, com nova sessão na nova dona; planejamento, plano e contas bloqueados fora da dona (P-02). O código segue as duas. (da review-001)

## Falhas preexistentes
- `session-conversation.spec.ts` com os 4 testes em paralelo estoura 30 s, como registrado na review-001; um por vez, passam. A `main` corrige a causa em `c069e63`, ainda fora desta branch. Integre a `main` antes da Regressão.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. As quatro conferências de `correcoes-002.md` se confirmaram.

## Prompt de correção

Nenhuma correção.
