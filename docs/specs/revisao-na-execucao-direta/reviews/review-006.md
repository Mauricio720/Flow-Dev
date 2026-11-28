---
title: "Revisão de conformidade 006: Critérios aprovados, revisão e escolha de modelo na execução direta"
type: refactor
complexity: high
verdict: REPROVADO
lotes: 1
---

# Revisão de conformidade 006: Critérios aprovados, revisão e escolha de modelo na execução direta

> **Data:** 2026-11-28 · **Escopo:** feature inteira, **revisão final** (as 7 tarefas estão `completed`, 24/24; o pedido falava em tarefas não concluídas, mas o checker confirma a task_06 fechada desde a review-005) · **Intervalo:** mudanças não commitadas sobre `f7aa529` (branch `flow/issue-22`), comparadas com `origin/main` em `8f86de9`
> **Spec:** `docs/specs/revisao-na-execucao-direta/spec.md`, `_tasks.md`, `task_01.md`–`task_07.md`; `docs/specs/publicacao-com-commits-e-pr/spec.md` e `task_02.md` (na main) · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `software-testing`, `e2e-environment`

## Veredito: REPROVADO

O código desta branch cumpre a spec, e a regra da publicação (V-13) está provada na main. O problema é que a feature foi dada como concluída sem nunca ter rodado junto com a main que entrega essa regra.
- **Base desatualizada:** a branch parte de `f7aa529`, e a main andou 23 commits depois disso.
- **Conflitos:** juntar as duas dá conflito em 12 arquivos.
- **Arquivo apagado na main:** a Issue #13 removeu o `ExecutionHistory.tsx`, onde mora a REQ-015, e redesenhou o `OperatorStages.tsx`, onde mora a REQ-017.
- **Gate nunca exercitado ponta a ponta:** a REQ-021 vive na main e a aba Revisão da rota direta vive nesta branch. A V-14 rodou contra a interface antiga.

Por isso a afirmação "feature concluída" da review-005 não se sustenta antes da integração (I-1).

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 1 | 0 | 5 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `tasks_status.py docs/specs/revisao-na-execucao-direta` | 7 tarefas, 24/24 mini-tarefas, "Feature concluída", validação OK | ✅ |
| `git merge-base --is-ancestor f7aa529 origin/main` | `f7aa529` é ancestral; `f7aa529..origin/main` tem 23 commits | — |
| `git merge-tree --write-tree origin/main <git stash create>` (sondagem só de leitura do estado atual contra a main) | exit 1 · conflitos em `ExecutionHistory.tsx` (apagado na main, modificado aqui), `OperatorStages.tsx`, `ReviewStage.tsx`, `test/reviewStage.tsx`, `drizzle/meta/_journal.json`, `reviewCycleService.ts`, `taskErrors.ts`, `taskErrorMapper.ts`, `infra/database/schema.ts`, `reviewComposition.ts`, `test/databaseMigrations.ts`, `test/review-cycle-support.ts` | ❌ (I-1) |
| `pnpm --dir packages/api exec vitest run src/application/services/publication/publicationRules.test.ts` em worktree temporário de `origin/main` (removido depois) | exit 0 · 1 arquivo, 19 testes | ✅ V-13 |
| Suítes desta branch (API 978, integração 1038 + 5 pulados, web 750, typecheck, lint, e2e V-14) | não repetidas: o código não mudou desde a review-004 (API) e a review-002 (web/e2e), quando todas passaram. Só a `task_06.md` e o `_tasks.md` mudaram | — |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001…REQ-014, REQ-016, REQ-018…REQ-020, RN-01…RN-09, B-01…B-09, NFR-01…04, DEC-01…04, "não muda" | ✅ na branch | inalterados e verdes desde a review-004 |
| REQ-021 / RN-08 / US-03 cen. 3 / V-13a–d | ✅ regra · 🟡 integração | `origin/main:packages/api/src/application/services/publication/publicationRules.ts:9-15` exige o último ciclo `approved`/`accepted` em qualquer rota; `publicationRules.test.ts` (19 testes) cobre sem ciclo, approved, accepted, caveats e ciclo novo sobre aprovação antiga. A dona única foi respeitada: `publicacao-com-commits-e-pr/task_02.md:47-49` na main. Na main sozinha, porém, a rota direta não tem aba Revisão para criar o ciclo, e nesta branch não há publicação. O cenário US-03/3 ("revisão aprovada libera a Publicação da rota direta") nunca foi exercitado nas duas partes juntas |
| REQ-015 (histórico "PRD → Execução direta · Opus · Máximo → Sonnet · Alto") | 🟡 | implementado em `ExecutionHistory.tsx`, que a main apagou em `e249c1f` (Issue #13). O histórico agora fica em `SessionDialogPanel.tsx`, e a mudança precisa ser reaplicada lá |
| REQ-017 (aba Revisão na rota direta) | 🟡 | `OperatorStages.tsx` foi reescrito na main (abas `review.tab`, `publication.tab`, `withSessionAttention`); a condição `tasks.readable \|\| directReviewAvailable(detail)` conflita e precisa ser reaplicada |
| V-14 (jornada e2e) | 🟡 | passou na review-002 contra a interface de `f7aa529`. Na main, iniciar a sessão abre um diálogo de terminal que cobre a tela, e a jornada precisa rodar de novo depois da integração |
| D-01 (migration 0060, "confira no merge") | 🟡 | a main tem `0058` e `0059`; a `0060` continua livre, mas `_journal.json` e `FEATURE_MIGRATIONS` conflitam |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Regras de código (`code-standards.md`) | ✅ | sem mudanças desde a review-004 |
| Verificação proporcional e e2e do spec afetado (`AGENTS.md`, "Verificação") | 🟡 | as provas da V-14 e das REQ-015/017 valem para a base antiga. Depois da integração, o build e o spec afetado precisam rodar de novo (I-1) |

## Achados

### I-1 (Importante) — Feature dada como concluída sem integração com a main que entrega o gate · task_06 · 06.2 (e task_05 · 05.4/05.5, task_07 · 07.1)
- **Onde:** `docs/specs/revisao-na-execucao-direta/task_06.md`, registro "2026-11-28 · 06.2 — evidência compartilhada": "No worktree isolado de `origin/main` … passou". `_tasks.md` diz "Feature concluída". O `git merge-tree` contra `origin/main` conflita em 12 arquivos, entre eles `ExecutionHistory.tsx` (modify/delete) e `OperatorStages.tsx`.
- **Contra:** §24 Definição de pronto (suítes, typecheck, lint e V-14 verdes no código entregue); D-01 ("Confira no merge"); `_tasks.md` item 7 ("Não declarar a feature completa enquanto V-13 depender da #20 sem evidência").
- **Problema:** a evidência da V-13 é real, mas foi colhida num tree que não contém esta feature, e as provas desta feature foram colhidas num tree sem a #20 e sem o redesenho da #13. Três requisitos de tela (REQ-015, REQ-017, US-03/3) e a jornada V-14 dependem de arquivos que a main reescreveu ou apagou. Resolver esses conflitos é reimplementar parte da task_05 na estrutura nova, não uma mesclagem mecânica.
- **Correção esperada:** a branch integrada com `origin/main`, com conflitos resolvidos preservando as duas intenções:
  - REQ-015 no `SessionDialogPanel`;
  - REQ-017 nas abas novas, ao lado da Publicação;
  - 0060 depois da 0059 no journal e em `FEATURE_MIGRATIONS`.

  Depois, todas as suítes da §24 e a V-14 verdes no tree integrado, e uma prova de que a rota direta com revisão aprovada libera a Publicação (US-03/3).

## Atualizações de spec a discutir
As cinco da review-004/005 continuam abertas:
- timeline com o discriminante `type` em vez de `kind`;
- `CriteriaView.proposedAt`, `criteria_not_found` e `switchChoice` fora dos contratos da §15;
- CHECK do caminho e FK `artifact_id` na 0060, além da §14;
- §16 item 1: o bloco é gravado e só escondido na leitura;
- DEC-04: sessão encerrada com `route_switch_choice_rejected` e nota.

Os itens V-13a–d continuam desmarcados em `publicacao-com-commits-e-pr/task_02.md:92-95` na main, embora a regra e os testes existam e passem. Isso é acompanhamento da #20; vale alinhar quando a integração tocar esse arquivo.

## Divergências entre o relatório do implementador e a evidência
- review-005 / `_tasks.md`: "Feature concluída". → O tree desta branch não contém o gate, e juntá-lo com a main conflita em 12 arquivos; nenhuma prova foi colhida no código integrado.
- review-005: "Rechecados na review-004; mudanças de código não foram alteradas nesta conclusão." → Correto para a branch isolada, mas não cobre a integração.

## Prompt de correção

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | refactor | high | I-1 | task_05, task_06, task_07 | — |

### Lote 1 — Integrar a feature com `origin/main` e provar de novo · refactor · high

> Antes de começar, leia `docs/specs/revisao-na-execucao-direta/reviews/review-006.md` (I-1), a spec (REQ-015, REQ-017, REQ-021, US-03/3, D-01, §24), `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md` e as skills `git-rebase`, `nextjs-folder-structure`, `e2e-environment` e `software-testing`. Não faça push nem PR sem pedido.
>
> 1. **Guarde o trabalho e integre.** Guarde o trabalho atual num commit WIP local, sem `git stash` puro, porque o stack é compartilhado. Integre com `origin/main` (`8f86de9` ou mais nova) pela skill `git-rebase`, preservando as duas intenções.
>    - `_journal.json` e `test/databaseMigrations.ts`: a `0060_acceptance_criteria` entra depois da `0059_task_publications`.
>    - `taskErrors.ts`, `taskErrorMapper.ts`, `schema.ts`, `reviewCycleService.ts`, `reviewComposition.ts` e `review-cycle-support.ts`: una os motivos, as tabelas e as dependências das duas features.
> 2. **REQ-015:** reaplique a linha "PRD → Execução direta · {modelo} · {esforço} → {modelo} · {esforço}" onde a main mostra o histórico de sessões (`SessionDialogPanel.tsx`), reaproveitando `switchChoiceChange`. Leve o V-12k (`ExecutionHistorySwitch.test.tsx`) para o componente novo.
> 3. **REQ-017:** reaplique `directReviewAvailable` no `OperatorStages.tsx` da main, para a aba Revisão aparecer na rota direta com sessão de rota, ao lado da aba Publicação. Ajuste `OperatorStagesReview.test.tsx` (V-12h) e o `test/reviewStage.tsx` à estrutura nova.
> 4. **US-03/3 integrado:** acrescente uma prova de que, na rota direta, a Publicação fica bloqueada com "Publique depois de uma revisão aprovada" sem ciclo e liberada com o último ciclo Aprovado. Use um teste de componente ou de serviço com a fonte real da elegibilidade, e um passo final opcional na V-14.
> 5. **V-14:** atualize `e2e/direct-execution-review.spec.ts` ao fluxo da main, em que iniciar a sessão abre o diálogo do terminal, sem sleeps nem timeouts maiores.
> 6. **Registro:** anote a integração nos registros das tasks 05, 06 e 07.
>
> Verificação, no tree integrado e uma vez:
> - `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration`, sem `TEST_DATABASE_URL`;
> - `pnpm --dir apps/web test`, `pnpm typecheck`, `pnpm lint` e `pnpm build`;
> - `pnpm --dir apps/web e2e:prepare && pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts`;
> - `pnpm --dir apps/web test:e2e e2e/route-switch.spec.ts` e o spec e2e da publicação da #20, se existir.
