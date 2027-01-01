---
title: "Revisão de conformidade 002: Issues vinculadas ao mapa"
type: backend
complexity: medium
verdict: APROVADO COM RESSALVAS
lotes: 2
---

# Revisão de conformidade 002: Issues vinculadas ao mapa

> **Data:** 2027-01-01 · **Escopo:** correções da revisão 001 e tudo o que elas tocaram, na feature inteira (Issue #90) · **Intervalo:** `ce33e10` + árvore de trabalho não commitada
> **Spec:** `docs/specs/issues-vinculadas-ao-mapa/spec.md`, `_tasks.md`, `task_01.md` a `task_09.md`, `reviews/review-001.md`, `reviews/correcoes-001.md` · **Regras lidas:** `AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`, `.agents/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment` e `software-testing`

## Veredito: APROVADO COM RESSALVAS

Os 18 achados da revisão 001 foram corrigidos e conferidos nesta sessão. Os dois defeitos extras que a execução encontrou ao escrever os testes também estão corrigidos. Restam três achados menores: um caso raro no corte de 20 alvos, uma duplicação de código e uma linha desatualizada na spec.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 0 | 3 | 3 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web lint` | exit 0 · 0 erros, 1 aviso em `useConversationScroll.ts:10` | ✅ |
| `git diff --check` | exit 0 | ✅ |
| `vitest run` unitário da API (26 arquivos: os da revisão 001, `issueAuthorMapTargets` e `application-map`) | exit 0 · 240 passaram | ✅ |
| `vitest run --config vitest.integration.config.ts` (27 arquivos: mapa, vínculos, aceite, migrations, publicação, rascunhos, exclusão) | exit 0 · 142 passaram (eram 114) | ✅ |
| `vitest run` da web (51 arquivos: `application-map`, `map-targets`, `issue-composer` e `assigned-work` ligados aos vínculos) | exit 0 · 267 passaram | ✅ |
| `e2e:prepare` e, em um comando, `map-linked-issues`, `application-map-adjust`, `task-workspace` e `work-workspace` | exit 0 · 12 passaram, 18 pulados, 0 falhas | ✅ |
| `application-map.spec.ts` e `application-map-navigation.spec.ts` | não repetidos: passaram na revisão 001 (3 jornadas), e nenhum código do fluxo mudou depois | ✅ |
| Sondagem do corte de 20 alvos, com script fora do repositório | confirmou M-1 | — |
| `scan_diff.py --worktree --max-lines 100` | só `schema.ts` passa de 100 linhas, e já passava antes; nenhuma outra pista confirmada | — |

As suítes completas de unidade e integração ficam para a Regressão, e o e2e completo, para a branch base. Nenhum dos dois foi executado.

## Situação dos achados da revisão 001

| Achado | Situação | Evidência desta sessão |
|---|---|---|
| B-1 | ✅ corrigido | UUID gerado em `issueAuthorOutputSchema.ts:49`; `issue-author-map.test.ts:51` leva a saída bruta até o aceite pelo router |
| B-2 | ✅ corrigido | função única em `connectionLabel.ts`; `map-targets-draft.test.ts:26` confere "API → Banco" no alvo e no corpo |
| B-3 | ✅ corrigido | `issueAuthorPrompt.ts:18` e `:19` omitem as linhas; `issueAuthorImages.test.ts` passa sem mudar o texto esperado |
| I-1 | ✅ corrigido | `issueAuthorOutputSchema.test.ts:16`. Resta o caso raro de M-1 |
| I-2 | ✅ corrigido | `suggestedTargets.test.ts:24` e `:36`, conferidos pelo ID |
| I-3 | ✅ corrigido | `suggestedTargets.ts:72`; `issue-author-map-refinement-case.ts:11`, com mapa na revisão 9 e alvo na 3 |
| I-4 | ✅ corrigido | `taskStartCommandRules.ts:15` e `taskStart.ts:19`; `map-origin-start.test.ts:58` |
| I-5 | ✅ corrigido | `mapLinkWriter.ts`, `publishedWithTargets`; `map-links-edit.test.ts:41` |
| I-6 | ✅ corrigido | `mapPublicationGuard.ts:6`; `map-target-publication.test.ts:13` e `:38`; `map-target-worker.test.ts:21` e `:35` |
| I-7 | ✅ corrigido | todos os casos listados existem, com o ID no nome, e passaram. V-02d, V-03b e V-08f usam um segundo projeto real |
| I-8 | ✅ corrigido | V-01b, V-01c, V-02s, V-02t, V-06a, V-06d e V-06e comparam o valor completo |
| M-1 | ✅ corrigido | rollback da 0083 testado com recibo gravado; spec §14 e §20 |
| M-2 | ✅ corrigido | spec §13, §15 e "Histórico" |
| M-3 | ✅ corrigido | `mapLinksByTask.ts:9`; `map-links-read.test.ts` confere a ordem após edição |
| M-4 | ✅ corrigido | 96, 90 e 96 linhas |
| M-5 | ✅ corrigido | `grep` da Conferência sem saída |
| M-6 | ✅ corrigido | `rules.md:23` traz os dois campos |
| M-7 | ✅ corrigido | `map-entity-acceptance.test.ts:29` confere o texto do motivo |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| REQ-001 a REQ-004, BR-04, BR-05 | ✅ | `mapTargetSchema.test.ts`; V-03f em `map-targets-draft.test.ts:56`; V-14 no navegador |
| REQ-005, REQ-006 | ✅ | V-02s e V-02t em `issue-author-map.test.ts` |
| REQ-007 a REQ-009, BR-09 | ✅ | `issue-author-map.test.ts:51`; `map-entity-acceptance*.test.ts` |
| REQ-010 | 🟡 | sugestão inválida sai sozinha; acima de 20, pode tirar o lugar de uma válida (M-1) |
| REQ-011, BR-06, B-09 | ✅ | V-03g e V-03h em `map-targets-refinement.test.ts`; refinamento com mapa adiantado |
| REQ-012 a REQ-014, BR-03 | ✅ | `map-origin-start.test.ts`; V-15 no navegador. Ressalva de M-1 para a origem além da posição 20 |
| REQ-015 a REQ-018, BR-01, BR-02 | ✅ | V-04h a V-04k em `map-target-publication-legacy-cases.ts`; `map-target-worker.test.ts` |
| REQ-019, B-10 | ✅ | V-01b e V-01c em `mapTargetSection.test.ts`; conexão em `map-targets-draft.test.ts:26` |
| REQ-020, DEC-02 | ✅ | V-05b e V-05c em `map-links-publication.test.ts:40` e `:57` |
| REQ-021 a REQ-024, BR-07, BR-08 | ✅ | V-09b, V-09c e V-09d; V-16 no navegador |
| REQ-025 a REQ-028, permissões de §7 | ✅ | V-07i, V-08d e V-08f; `map-links-edit.test.ts`; `WorkMapNotice.test.tsx` |
| REQ-029 | ✅ | `issue-deletion-map-links.test.ts` |
| NFR-01 | ✅ | V-09g: primeira página de 1.000 vínculos abaixo de 300 ms; busca coberta na web |
| NFR-02, NFR-03, NFR-04 | ✅ | uma geração por pedido; testes de componente; registros sem nomes nem intenções |
| DEC-01 a DEC-06 | ✅ | sem mudança de decisão nas correções; DEC-13 em `arquitetura.md` |
| §9, comportamento que não muda | ✅ | V-04k confere o corpo antigo exato; prompt sem mapa idêntico ao anterior; `planEntityOperations.ts` e `draftRules.ts` foram tocados, mas não têm diferença nova |
| §14 e §20, migrations 0082 e 0083 | ✅ | V-13a a V-13e; rollback da 0083 |
| §15, erros | 🟡 | `mapLinks.add` responde `NOT_FOUND` para item de outro projeto, como pede §18; a tabela de §15 diz outra coisa (M-3) |
| §19, observabilidade | 🟡 | recusas registradas; a contagem de descartados ignora o excedente cortado na leitura (M-1) |
| Fora de escopo (§4) | ✅ | nada indevido; nenhuma dependência nova |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Até 100 linhas por `.ts` (`code-standards.md`, "File Size") | ✅ | maior arquivo tocado: `drizzleTaskCommandDao.ts`, com 99. `schema.ts` já passava antes |
| Funções até 30 linhas e 3 parâmetros, sem comentários | ✅ | arquivos das correções lidos por inteiro |
| Constantes no lugar de números soltos (`code-standards.md`, "Magic Numbers and Strings") | ❌ | M-2 |
| Camadas do backend e erros tRPC | ✅ | `taskStart.ts`, `mapPublicationGuard.ts`, `mapLinkService.ts:51` |
| E2E independente e com locators acessíveis | ✅ | sem mudança nos specs |

## Achados

### task_03 — Issue Author

#### M-1 (Menor) — O corte de 20 alvos acontece antes de descartar os inválidos
- **Onde:** `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:49` — `.slice(0, 20)`
- **Contra:** REQ-010 ("descartar só essa sugestão"), BR-03 e §19 (registro de descartados)
- **Problema:** só acontece se a IA devolver mais de 20 itens. A sondagem mostrou três efeitos:
  - com 5 apelidos inválidos seguidos de 20 válidos, sobraram 15 alvos em vez de 20;
  - com a origem na posição 21 e operação "Remover", ela voltou como "Alterar";
  - com 25 alvos válidos, o registro informou 0 descartados em vez de 5.
- **Correção esperada:** a leitura da saída preserva todos os itens. O corte em 20 acontece uma só vez, em `resolveSuggestedTargets`, depois de tirar inválidos e repetidos. O rascunho final continua com até 20 alvos.
- **Teste de regressão:** os três casos acima, partindo de `parseIssueAuthorOutput` e passando por `resolveSuggestedTargets`.
- **Conferência:** `pnpm --dir packages/api exec vitest run src/infra/issue-author src/application/services/map-links` → passa com os casos novos; `grep -n "slice(0, 20)" packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts` → nenhuma saída.

#### M-2 (Menor) — Normalização da intenção duplicada, com limites soltos
- **Onde:**
  - `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:49` — `20`
  - `packages/api/src/infra/issue-author/issueAuthorOutputSchema.ts:53` — `normalizeIntent`, com `500`
  - `packages/api/src/application/services/map-links/suggestedTargets.ts:8` — segunda `MAX_MAP_TARGETS`
  - `packages/api/src/application/services/map-links/suggestedTargets.ts:57` — outra `normalizeIntent`, com `500`
  - `packages/api/src/application/services/map-links/mapTargetSchema.ts:4` — a `MAX_MAP_TARGETS` original
- **Contra:** `code-standards.md`, "Magic Numbers and Strings"
- **Problema:** os limites de BR-05 e REQ-001 estão em vários lugares. Mudar um deles exige achar todos.
- **Correção esperada:** limites e normalização definidos uma vez em `map-links/` e importados pelos demais, sem mudar comportamento.
- **Teste de regressão:** não se aplica; os testes atuais cobrem o comportamento.
- **Conferência:** `grep -rnE "function normalizeIntent|MAX_MAP_TARGETS = " packages/api/src` → uma linha para cada; `pnpm --dir packages/api typecheck` → sem erros.

### task_06 — Vínculos

#### M-3 (Menor) — A tabela de erros da spec não reflete a resposta de `mapLinks`
- **Onde:** `docs/specs/issues-vinculadas-ao-mapa/spec.md:315`
- **Contra:** §18 (`spec.md:398`), que pede "não encontrado" para IDs de outro projeto
- **Problema:** a correção de V-08f fez `mapLinks.add` responder `NOT_FOUND` para item de outro projeto, o que está certo. A linha de `map_target_invalid` ainda diz "item de outro mapa", sem separar os casos. A execução anotou isso no registro, mas não na spec.
- **Correção esperada:** a linha passa a dizer: "em `tasks.start` e `saveDraft`, item inexistente, removido ou de outro mapa, e proposta alterada; em `mapLinks`, item removido. Em `mapLinks`, item inexistente ou de outro projeto responde `NOT_FOUND`". O caso de item repetido no rascunho continua citado. O "Histórico" ganha uma linha.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "map_target_invalid" docs/specs/issues-vinculadas-ao-mapa/spec.md` → a linha da tabela cita `mapLinks` e `NOT_FOUND`.

## O que depende de você
- **Decisão (da revisão 001):** confirmar as premissas P-01 a P-05 (§11). Opções: manter ou corrigir alguma. Recomendação: manter, porque o código já as segue.
- **Verificação manual (da revisão 001):** com Claude Code e com Codex reais, gerar um rascunho que cite partes existentes e uma parte nova, conferir os alvos e aceitar a parte nova. O formato pedido à IA mudou nas correções, e os testes usam respostas roteirizadas.
- **Verificação manual (da revisão 001):** publicar uma issue de teste e conferir no GitHub a seção "Alvos no mapa", com crase e `@nome` na intenção. Na hora do merge, a migration 0081 (`ajuste-rapido`) precisa entrar antes da 0082 e da 0083.

## Falhas preexistentes
- Nenhuma falha.
- As mesmas 18 jornadas de `task-workspace.spec.ts:88` e `work-workspace.spec.ts:45` seguem puladas por `test.fixme`, sem mudança neste trabalho. Não contam como verificadas.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma nas correções: as conferências repetidas nesta sessão deram o resultado registrado em `correcoes-001.md`.
- O registro afirma que os contraexemplos de I-8 foram aplicados e restaurados. Não repeti esse passo. A comparação com a cópia guardada na revisão 001 não mostrou sobra deles no código.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | M-1, M-2 | task_03 | — |
| 2 | docs | low | M-3 | task_06 | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1 — Um só corte de alvos · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/issues-vinculadas-ao-mapa/reviews/review-002.md` (M-1 e M-2), a `spec.md` (§7, §15, §19) e `.agents/rules/code-standards.md`.
> 1. **M-1** (task_03) — `issueAuthorOutputSchema.ts`, `suggestedTargets.ts`: a leitura da saída não corta a lista; `resolveSuggestedTargets` corta em 20 depois de tirar inválidos e repetidos, e a contagem de descartados inclui o excedente (REQ-010, §19). A leitura hoje valida com `issueDraftSchema`, que recusa mais de 20 alvos: ajuste sem afrouxar o limite do rascunho salvo nem do `saveDraft`. Testes: os três casos do relatório.
> 2. **M-2** (task_03) — `issueAuthorOutputSchema.ts`, `suggestedTargets.ts`, `mapTargetSchema.ts`: limites de 20 e 500 e `normalizeIntent` definidos uma vez em `map-links/`.
>
> Restrições: arquivos `.ts` até 100 linhas, funções até 30 linhas e 3 parâmetros, sem comentários, sem dependências novas. Intenção longa continua cortada em 500, e a vazia recebe o título. Não defina `TEST_DATABASE_URL`. Não rode suíte completa nem e2e.
> Ao terminar, mostre a saída das Conferências de M-1 e M-2 e de `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/issue-author-map.test.ts test/map-targets-draft.test.ts`. Registre em `reviews/correcoes-002.md`.

### Lote 2 — Tabela de erros da spec · docs · low

> Leia antes `docs/specs/issues-vinculadas-ao-mapa/reviews/review-002.md` (M-3).
> 1. **M-3** (task_06) — `spec.md`, tabela de erros de §15 e "Histórico": aplicar o texto descrito no achado.
>
> Restrições: mude só esses trechos; não altere requisitos, tarefas nem status.
> Ao terminar, mostre a saída da Conferência de M-3. Registre em `reviews/correcoes-002.md`.
