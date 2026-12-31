# Revisão da execução — Issue #85

veredito: aprovada

Revisão em 2026-12-31 contra os critérios aprovados (versão 1). Não há commits do trabalho: a comparação foi feita sobre as mudanças não commitadas em `main` (base `543c59b`).

| Critério | Situação | Evidência ou motivo |
|---|---|---|
| CA-01 | cumprido | `apps/web/src/features/issues/issue-composer/hooks/usePublication.ts:35` e `:44` (nasce e volta a `true` na prévia); `PublicationPreview.test.tsx` V-08a e V-08b |
| CA-02 | cumprido | `AssignToSelfOption` segue editável e `usePublication.ts:55` envia o valor da tela; `PublicationPreview.test.tsx` V-08b envia `false` após desmarcar |
| CA-03 | cumprido | `usePublication.ts:44`; `PublicationPreview.test.tsx` V-08d e V-08e |
| CA-04 | cumprido | A regra e as mensagens de recusa não mudaram; `PublicationPreview.test.tsx` V-08c (três motivos) e V-08d (publica com `false` após desmarcar); integração `ready` e `task-publication` passou |
| CA-05 | cumprido | `packages/api/src/application/agent-accounts/accountFailoverDao.ts:3-5`, usado em `accountFailoverService.ts:44`, `accountSwitchService.ts:38` e `workAccountOpening.ts:13`; testes V-02b, V-04p e V-03f; e2e `account-failover.spec.ts` passou |
| CA-06 | cumprido | `failoverOf` só aplica o padrão quando não há registro; testes V-02h, V-04k, V-03e, V-08d e V-10b |
| CA-07 | cumprido | Testes V-02h (grava desligado a partir da versão 0 e relê), V-02i e V-02j (leitor recebe `FORBIDDEN`) |
| CA-08 | cumprido | `docs/specs/atribuicao-e-ready-na-publicacao/spec.md:15,96,118`; `docs/specs/troca-automatica-de-conta/spec.md:87,94,129,198,200,298,366` |

## Verificação

- Componentes `PublicationPreview` e `AccountFailover`, repetidos nesta revisão: 11 de 11 passaram.
- Integração `account-failover`, `account-switch`, `session-limit-switch`, `work-account-failover`, `task-publication` e `ready`, repetidos nesta revisão: 89 de 89 passaram.
- Typecheck de `apps/web` e `packages/api` e lint de `apps/web`, da execução: sem erros (1 aviso em `useConversationScroll.ts`, arquivo não alterado).
- E2E, da execução, sem repetição: `account-failover.spec.ts` passou; `publication.spec.ts` (V-12) falhou na rodada conjunta e passou sozinho (instável); `task-workspace.spec.ts` passou, com 16 `test.fixme` anteriores pulados.

## Observações para a operadora (não mudam o veredito)

- A árvore tem também um trabalho de reconciliação de publicação, alheio a esta Issue, editado na mesma pasta durante a execução. Ele não foi avaliado e precisa ficar fora do commit desta Issue.
- Nenhum e2e ativo cria uma Issue (o E2E-014 é `test.fixme`); a atribuição marcada por padrão está coberta por testes de componente.
