---
title: "Revisão de conformidade 001: Clareza dos documentos da etapa de Review (Issue #45)"
type: backend
complexity: medium
verdict: REPROVADO
lotes: 2
---

# Revisão de conformidade 001: Clareza dos documentos da etapa de Review (Issue #45)

> **Data:** 2026-12-14 · **Escopo:** feature inteira (execução direta), mudanças não commitadas · **Intervalo:** `main...HEAD` (sem commits na branch `flow/issue-45`) + working tree
> **Spec:** `docs/specs/clareza-da-revisao/criterios.md` (versão 1) e Issue #45 · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `nextjs-folder-structure`, `layered-backend`, `trpc-nextjs`, `e2e-environment`, `software-testing`

## Veredito: REPROVADO

A tela e a API cumprem os critérios no formato que os testes usam, mas o leitor de achados descarta achados reais em 9 dos 67 relatórios do repositório: os que agrupam por tarefa (`## Achados por tarefa` ou `### B-1 (Bloqueante) · task_04 — título`). Nesses casos a rodada mostra "Nenhum achado nesta rodada." ou uma contagem só com os menores numa rodada reprovada (CA-02, CA-03). Fora isso, só um ajuste de texto em CA-09.

| Bloqueante | Importante | Menor | Depende de você |
|---|---|---|---|
| 0 | 1 | 1 | 0 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 | ✅ |
| `pnpm --dir apps/web exec eslint src/features/issues/assigned-work src/test e2e/direct-execution-review.spec.ts e2e/fixtures/sessionScript.ts` | exit 0, sem avisos | ✅ |
| `packages/api` lint | o pacote não tem script nem configuração de ESLint | — |
| `pnpm --dir packages/api exec vitest run src/application/services/review/reviewReportSummary.test.ts` | exit 0 · 9 passed | ✅ |
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/Review` | exit 0 · 73 passed | ✅ |
| `pnpm --dir apps/web test` | exit 0 · 211 arquivos, 1173 passed | ✅ |
| `pnpm --dir packages/api test` | exit 0 · 201 arquivos, 1234 passed | ✅ |
| `pnpm --dir packages/api test:integration` | exit 1 · 1 failed / 1486 passed / 5 skipped; falha: `session-latency.test.ts` ("expected 2042 to be less than or equal to 2000") | ⚠️ preexistente |
| `vitest run --config vitest.integration.config.ts test/session-latency.test.ts test/review-content.test.ts` | exit 0 · 5 passed | ✅ |
| `E2E_DATABASE_NAME=flow_dev_e2e_issue45 pnpm --dir apps/web e2e:prepare` | banco recriado e migrado | ✅ |
| `pnpm --dir apps/web test:e2e e2e/direct-execution-review.spec.ts` (1ª) | 1 failed: timeout de 30 s esperando a aba "Publicação", antes de chegar à Revisão (servidor frio) | ⚠️ |
| idem (2ª) | 1 passed (28,2 s) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 43 arquivos, nenhuma categoria de alerta; asserções removidas em 4 testes (conferidas: trocam o link `review-00N.md` pelo novo conteúdo, coerente com CA-01) | — |
| leitura de `reviewReportSummary` sobre os 67 `docs/specs/*/reviews/review-*.md` (script `tsx` descartável) | 9 relatórios com achados no título que o leitor não devolve | ❌ (I-1) |

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| CA-01 lista, padrão, `aria-current`, só a escolhida aberta, sem link nem visualizador | ✅ | `ReviewRoundList.tsx:20-38`, `reviewRoundModel.ts:6-11`, `useReviewRounds.ts:12-21`; `ReviewRoundList.test.tsx` (3 casos, inclusive `artifacts.get` não chamado) |
| CA-02 veredito do banco, motivo sem tabela, contagem, "Nenhum achado nesta rodada." | 🟡 | `ReviewRoundSummary.tsx:11-44`, `reviewReportSummary.ts:19-23`, `reviewRoundModel.ts:15-20`; testes ok, mas em relatórios agrupados por tarefa a contagem e o "Nenhum achado" ficam errados (I-1) |
| CA-03 cartões recolhidos, ordem por gravidade, partes existentes | 🟡 | `reviewReportFindings.ts:16-51`, `ReviewFindingCard.tsx`; `ReviewFindingCard.test.tsx`, `reviewReportSummary.test.ts`; perde achados com texto entre a gravidade e o separador ou sob "Achados por tarefa" (I-1) |
| CA-04 "O que depende de você" / "Atualizações de spec a discutir" | ✅ | `reviewReportSummary.ts:25-30`, `markdownSections.ts:3-5`; testes de nível, acento e substituição |
| CA-05 lotes entre o resumo e o relatório completo | ✅ | `ReviewRounds.tsx:13-22`; `ReviewRounds.test.tsx` confere a ordem e a ausência do bloco |
| CA-06 "Ver relatório completo" recolhido, caminho, sem frontmatter | ✅ | `ReviewFullReport.tsx:15-23`; `ReviewFullReport.test.tsx` |
| CA-07 relatórios antigos mostram o que existe | ✅ | `legacy-review-001.md`, relatório livre e sem "Veredito" testados; omissões de partes legadas ("**Local:**" no lugar de "**Onde:**") são aceitáveis |
| CA-08 `status`, `alert`, `missing`, `too_large` sem resumo | ✅ | `ReviewFullReport.tsx:11-14`, `ReviewRoundSummary.tsx:35`, `reviewContentService.ts:13-21`; `ReviewFullReport.test.tsx` (4 casos), `review-content.test.ts` CA-08 |
| CA-09 mesma checagem de `review.get`; rodada inexistente → `task_unavailable` | 🔀 (texto) | `reviewCycleController.ts:42-45` usa `requireReadTask`; rodada/ciclo inexistente ou de QA → `task_unavailable` (teste). Quem não tem acesso ao projeto recebe `FORBIDDEN` (`access_revoked`), como `review.get` e `qa.content`; o critério diz `task_unavailable` (M-1) |
| CA-10 execução direta igual | ✅ | `review-content.test.ts` CA-10 (ciclo `criteria`), `ReviewStageDirect.test.tsx` CA-10, e2e V-14a |
| CA-11 o que não muda | ✅ | Progresso, barra, ciclo, prompts, veredito e lotes intocados; sub-aba padrão via `reviewSubTab(view.cycle)` igual; suítes completas verdes. `ReviewBar.test.tsx` mudou só na linha da lista de rodadas (sai o nome do arquivo, CA-01) |
| Testes previstos | ✅ | Todos existem com os nomes da seção "Testes previstos", inclusive o e2e |
| Fora de escopo | ✅ | Sem `correcoes-NNN.md`, sem lista do ciclo, sem migration, prompt e template do relatório intocados; o visualizador genérico continua em outras telas. A extração de `markdownSections.ts` e `roundReportVersion.ts` é um refactor de apoio sem mudar o QA (suítes do QA verdes) |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md` "Comments") | ✅ | nenhum comentário novo |
| `.ts` ≤ 100 linhas | ✅ | maior novo: `reviewReportFindings.ts` com 51 |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, ≤ 3 `if` encadeados | ✅ | |
| Sem linhas em branco dentro de funções | ✅ | |
| Números e strings mágicas em constantes | ✅ | `MAX_REPORT_BYTES`, `REVIEW_CYCLE_KIND`, títulos e rótulos em constantes; strings de `qaReportSummary.ts` já existiam |
| Camadas: rota fina → controller → serviço → DAO (contrato em `application/`, implementação em `infra/`) (`layered-backend`) | ✅ | `routers/review.ts:12`, `reviewCycleController.ts:42`, `reviewContentService.ts`, `reviewContentDao.ts` + `drizzleReviewContentDao.ts` |
| Autorização no servidor (`trpc-nextjs`, CA-09) | ✅ | `requireReadTask` + filtro por `projectId`/`taskId`/`kind` no DAO |
| Pastas do frontend (`nextjs-folder-structure`) | ✅ | componentes, hook, cópias e modelo dentro de `features/issues/assigned-work` |
| E2E com locators acessíveis (`e2e-testing.md` §4) | ✅ | `getByRole("article")`, `getByRole("list")`, `getByText` |
| Não aumentar timeouts/reduzir workers (`AGENTS.md`) | ✅ | nada alterado |

## Achados

### I-1 (Importante) — Achados de relatórios agrupados por tarefa somem do resumo
- **Onde:**
  - `packages/api/src/application/services/review/reviewReportFindings.ts:7` — `const FINDINGS_TITLE = "achados";` (só aceita o título exato)
  - `packages/api/src/application/services/review/reviewReportFindings.ts:8` — `/^([BIM]-\d+)\s*\((Bloqueante|Importante|Menor)[^)]*\)\s*[:—–-]\s*(.+)$/i` (exige o separador logo depois do parêntese)
  - `packages/api/src/application/services/review/reviewReportFindings.ts:18`
- **Contra:** CA-02 ("Nenhum achado nesta rodada." só quando a rodada não tem achados; contagem por gravidade), CA-03 (cada achado vira um cartão), decisão da operadora "nos relatórios antigos aparece o que existir".
- **Problema:** a própria skill de revisão manda agrupar achados por tarefa, e 9 dos 67 relatórios do repositório fazem isso: `docs/specs/sessao-no-flow-dev/reviews/review-001.md`, `-002`, `-003`, `-005`, `-007`, `-008` e `docs/specs/sessao-do-codex/reviews/review-001.md`, `-002`, `-003`. Os títulos vêm como `### B-1 (Bloqueante) · task_04 (04.3) — parar o serviço…` ou ficam sob `## Achados por tarefa`. Resultado medido:
  - `sessao-no-flow-dev/review-003.md` (Reprovada, 5 achados) → 0 achados: a tela diz "Nenhum achado nesta rodada.";
  - `sessao-no-flow-dev/review-001.md` (Reprovada, 11 achados) → 4: a contagem mostra só "Menor 4" e o B-1 e os I-1 a I-5 desaparecem;
  - `sessao-do-codex/review-002.md` (8 achados) → 0.

  Isso não é "omitir a parte ausente" (CA-07): a parte existe e a tela afirma o contrário, escondendo justamente os bloqueantes.
- **Correção esperada:** a seção de achados é reconhecida por título que começa com "achados" (como já é feito com "veredito"), e o título do achado aceita um trecho opcional entre o parêntese da gravidade e o separador (`· task_04 (04.3) —`), mantendo o título depois do separador. Os relatórios citados devolvem todos os achados, na ordem por gravidade. Nada muda nos relatórios que já funcionam.
- **Teste de regressão:** em `reviewReportSummary.test.ts`, um caso com `## Achados por tarefa` e títulos `### B-1 (Bloqueante) · task_03 / 03.1 — Sessão publicada cedo` e `### I-1 (Importante) · task_05 / 05.2 — Latência` devolve `["B-1", "I-1"]` com os títulos "Sessão publicada cedo" e "Latência". Falha hoje (devolve `[]`).
- **Conferência:** `pnpm --dir packages/api exec vitest run src/application/services/review/reviewReportSummary.test.ts` → passa, com o caso novo; e `cd packages/api && pnpm exec tsx -e 'import {readFileSync} from "node:fs"; import {reviewReportSummary} from "./src/application/services/review/reviewReportSummary"; for (const f of ["sessao-no-flow-dev/reviews/review-001.md","sessao-no-flow-dev/reviews/review-003.md","sessao-do-codex/reviews/review-002.md"]) console.log(f, reviewReportSummary(readFileSync("../../docs/specs/"+f,"utf8")).findings.length)'` → 11, 5 e 8.

### M-1 (Menor) — CA-09 diz `task_unavailable` para quem não tem acesso, mas o erro é o mesmo de `review.get`
- **Onde:**
  - `docs/specs/clareza-da-revisao/criterios.md` — linha do **CA-09** ("Um pedido para a rodada de um trabalho sem acesso, ou para uma rodada inexistente, é recusado com o mesmo erro do QA (`task_unavailable`).")
  - `packages/api/test/review-content.test.ts:44` — `rejects.toMatchObject({ code: "FORBIDDEN" })`
- **Contra:** CA-09 (primeira frase: "com a mesma checagem de acesso de `review.get`") e o comportamento de `qa.content`.
- **Problema:** o código segue a decisão tomada (mesma checagem de `review.get` e `qa.content`): sem acesso ao projeto → `FORBIDDEN` (`access_revoked`, `reviewCycleController.ts` `requireReadTask`); trabalho fora do projeto, ciclo ou rodada inexistente → `task_unavailable`. O texto do critério e do teste previsto ("pessoa sem acesso ao trabalho … recebem `task_unavailable`") diz outra coisa. É drift de texto, não de código.
- **Correção esperada:** no CA-09, trocar a frase por: "Quem não tem acesso ao projeto recebe o mesmo erro de `review.get` e `qa.content` (`access_revoked`, FORBIDDEN). Um pedido para um trabalho fora do projeto, um ciclo que não é de Review ou uma rodada inexistente é recusado com `task_unavailable`." e ajustar do mesmo jeito o item correspondente em "Testes previstos" (`review-content.test.ts: pessoa sem acesso…`). Sem mudança de código.
- **Teste de regressão:** não se aplica.
- **Conferência:** `grep -n "access_revoked" docs/specs/clareza-da-revisao/criterios.md` → ao menos uma linha, no CA-09.

## O que depende de você
Nada.

## Falhas preexistentes
- `pnpm --dir packages/api test:integration` falha em `test/session-latency.test.ts` ("expected 2042 to be less than or equal to 2000") só com a suíte inteira em paralelo; o arquivo passa sozinho (exit 0). O teste não é tocado por esta mudança e a mesma intermitência sob carga está registrada nas revisões anteriores da Issue #43.
- O e2e `direct-execution-review.spec.ts` falhou na primeira execução após `e2e:prepare` por timeout de 30 s na aba "Publicação", antes do trecho desta feature, e passou na segunda (28,2 s). É o servidor frio já observado nesta worktree; a folga do teste é pequena.

## Divergências entre o relatório do implementador e a evidência
- A nota da implementação afirma que "os achados seguem `### X-N (Gravidade) — título`" nos relatórios do repositório → 9 de 67 usam `### X-N (Gravidade) · task_… — título` e/ou `## Achados por tarefa`, e o leitor não os lê (I-1).

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | I-1 | — (execução direta) | — |
| 2 | docs | low | M-1 | — (execução direta) | — |

**Podem rodar em paralelo:** 1 e 2 (arquivos disjuntos).

### Lote 1 — Achados agrupados por tarefa · backend · medium

> Corrija sem alterar nada fora do listado. Leia antes `docs/specs/clareza-da-revisao/reviews/review-001.md` (achado I-1), `docs/specs/clareza-da-revisao/criterios.md` (CA-02, CA-03, CA-07) e `.claude/rules/code-standards.md`.
> 1. **I-1** — `packages/api/src/application/services/review/reviewReportFindings.ts`: reconheça a seção de achados por título que começa com "achados" (ex.: "Achados por tarefa"), e aceite no título do achado um trecho opcional entre o parêntese da gravidade e o separador (`### B-1 (Bloqueante) · task_04 (04.3) — título`), devolvendo como título só o texto depois do separador. Mantenha a ordem por gravidade e a ordem do relatório; não mude o resultado dos relatórios que já são lidos (`publicacao-review-001.md`, `legacy-review-001.md`, `direct-review-003.md`). Teste: em `reviewReportSummary.test.ts`, caso com `## Achados por tarefa`, `### B-1 (Bloqueante) · task_03 / 03.1 — Sessão publicada cedo` e `### I-1 (Importante) · task_05 / 05.2 — Latência` → ids `["B-1", "I-1"]` e esses títulos. Conferência: o comando `tsx -e` do I-1 imprime 11, 5 e 8.
>
> Restrições: arquivos `.ts` ≤ 100 linhas, funções ≤ 30 linhas, sem comentários, regex em constante com nome claro, sem novas dependências, sem mudar a API (`review.content`) nem a tela.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/review/reviewReportSummary.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/review-content.test.ts test/qa-content.test.ts` e `pnpm --dir packages/api typecheck`. Não marque como concluído sem essa saída.

### Lote 2 — Texto do CA-09 · docs · low

> Corrija só o texto. Leia antes o achado M-1 de `docs/specs/clareza-da-revisao/reviews/review-001.md`.
> 1. **M-1** — `docs/specs/clareza-da-revisao/criterios.md`: no CA-09, troque a frase sobre o erro por "Quem não tem acesso ao projeto recebe o mesmo erro de `review.get` e `qa.content` (`access_revoked`, FORBIDDEN). Um pedido para um trabalho fora do projeto, um ciclo que não é de Review ou uma rodada inexistente é recusado com `task_unavailable`."; em "Testes previstos", ajuste o item `review-content.test.ts: pessoa sem acesso…` para o mesmo comportamento. Conferência: `grep -n "access_revoked" docs/specs/clareza-da-revisao/criterios.md` → linha no CA-09.
>
> Restrições: não altere código nem testes.
