---
title: "Revisão de conformidade 001: Clareza do relatório de QA e dos bugs"
type: backend
complexity: medium
verdict: APROVADO COM RESSALVAS
lotes: 2
---

# Revisão de conformidade 001: Clareza do relatório de QA e dos bugs

> **Data:** 2026-12-09 · **Escopo:** feature inteira (task_01 a task_06, todas `completed`, 14/14 mini-tarefas) · **Intervalo:** mudanças não commitadas sobre `da6a5a8` (`git diff HEAD` + arquivos novos)
> **Spec:** `docs/specs/clareza-do-qa-e-bugs/spec.md`, `_tasks.md`, `task_01.md`…`task_06.md` · **Regras lidas:** `AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md`, skills `layered-backend`, `trpc-nextjs`, `nextjs-folder-structure`, `e2e-environment`, `software-testing`

## Veredito: APROVADO COM RESSALVAS

Todos os REQ, casos de borda, "não muda" e testes V-01 a V-14 estão implementados e passam com evidência própria (unitários, integração com Postgres real, componentes e os dois e2e). Sobram 3 achados menores (duplicação que esconde um defeito em caminho de imagem com espaço, fixture "real" do V-03d que não é real, falta de prova de integração das capturas em `qa.bugs`) e 4 pontos de spec a discutir, um deles com impacto visível (capturas da seção "Verification" do bug não aparecem).

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 3 | 4 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir packages/api test` | exit 0 · 193 arquivos, 1206 testes | ✅ |
| `pnpm --dir packages/api test:integration` (1ª, em paralelo com a suíte web) | exit 1 · 1451 passaram, 1 falhou (`session-latency.test.ts`, limite de latência sob carga), 5 skipped | ❌ (carga da própria revisão) |
| `vitest run --config vitest.integration.config.ts test/session-latency.test.ts` | exit 0 · 1/1 | ✅ |
| `pnpm --dir packages/api test:integration` (confirmação, sozinha) | exit 0 · 355 arquivos, 1452 testes, 5 skipped (2 arquivos skipped já existentes) | ✅ |
| `pnpm --dir apps/web test` | exit 1 · 1113 passaram, 2 falharam em `ReviewRetryField.test.tsx` ("Unable to find role=group name Revisão") | ⚠️ pré-existente |
| mesmo `ReviewRetryField.test.tsx` num worktree limpo do HEAD `da6a5a8` | 2 falharam, 1 passou: as mesmas 2 falhas | confirma que não vem desta feature |
| `pnpm typecheck` | exit 0 | ✅ |
| `pnpm lint` | exit 0 | ✅ |
| `pnpm --dir apps/web e2e:prepare` | exit 0 · banco `flow_dev_e2e` recriado | ✅ |
| `pnpm --dir apps/web test:e2e e2e/qa-bugs.spec.ts e2e/qa-cycle.spec.ts` | exit 0 · 4 passed, 0 skipped, 0 flaky (48,7 s) | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 74 arquivos; dicas: 6 "comentários" (são títulos Markdown dentro de fixtures), asserções removidas (substituídas, ver abaixo), `QaDocuments.test.tsx` com 121 linhas | 0 confirmados |

Asserções removidas pelo scanner: as de `qa-content.test.ts`, `qa-cycle-rounds.test.ts`, `QaDocuments.test.tsx`, `QaSubTabs.test.tsx` e `qa-cycle.spec.ts` foram reescritas para o contrato novo (`summary`/`bugs`) e para o caminho deixar de ser título (REQ-005); nenhuma perdeu o efeito verificado. `QaDocuments.test.tsx` já tinha 121 linhas no HEAD (diff +3 −3) e é `.tsx`.

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| Regra "bug citado", B-01 | ✅ | `qaBugCitations.ts:1` regex `BUG-\d{8}-[a-z0-9]+(-…)*`, `Set` deduplica · V-01a–c |
| REQ-001 | ✅ | `QaRoundSummary.tsx:11-21,43-49` veredito primeiro, total/abertos, `impactCounts` só >0 · V-09a (ordem no DOM), V-13a |
| REQ-002, REQ-003, B-04 | ✅ | `qaReportSummary.ts:4-31` título normalizado (NFD, minúsculas, qualquer nível) · V-02a–d; `QaRoundSummary.tsx:23-31` · V-09c, "omits only the missing section" |
| REQ-004 | ✅ | `QaRoundSummary.tsx:12` · V-09c |
| REQ-005 | ✅ | `QaFullReport.tsx:16-22` `<details>` recolhido, caminho em `<p>` · V-09a/b, V-13a, V-14a |
| REQ-006 | ✅ | `qaContentService.ts:26-28` `summary` nulo e `bugs: []`; `QaFullReport.tsx:14` · V-06c, V-09d |
| REQ-007 | ✅ | `QaStage.tsx:53` terceira sub-aba só com ciclo · V-10a |
| REQ-008, B-08 | ✅ | `qaCycleBugs.ts:31-38` primeira/última rodada; `drizzleQaContentDao.ts` `verdictRoundsOfCycle` só rodadas com veredito · V-07a, V-07d, V-13b |
| REQ-009, B-02, B-03 | ✅ | `QaBugCard.tsx:9-20`, `qaCopy.ts` `qaBugRounds` · V-10e, V-03b/c |
| REQ-010 | ✅ | `qaBugOrder.ts:1-21` situação→impacto→ID, ignora espaços e maiúsculas · V-07b, V-07c, V-07e |
| REQ-011 | ✅ | `QaBugList.tsx:13,16` · V-10b, V-10c |
| REQ-012 | ✅ | `qaCycleBugs.ts:63-65`, `QaBugCard.tsx:23-29` · V-06d, V-07e, V-10e |
| REQ-013 | ✅ | `QaBugList.tsx:14-15` · V-10d |
| REQ-014 | ✅ | `QaBugDetails.tsx:17-33` · V-11a |
| REQ-015 | 🟡 | `QaCaptureGallery.tsx:39` legenda alt ou "Captura N" · V-11a. Só as imagens da seção "Evidence" entram (`qaBugDocument.ts:72`); ver S-1 |
| REQ-016, NFR-01 | ✅ | `QaCaptureDialog.tsx:15-37` com `useDialogFocus`; botão "Ampliar captura: …" · V-11b, V-11c, V-13c |
| REQ-017, B-05 | ✅ | `QaCaptureGallery.tsx:17` textos de `qaImageSource`; `qaImageRefs.ts` limite somado · V-11d, V-05b |
| REQ-018, B-06 | ✅ | `QaCaptureGallery.tsx:31` · V-11e |
| REQ-019, REQ-020 | ✅ | `qaPrompts.ts:6` · V-04a/b (teste e reteste) |
| REQ-021, B-07, regra do limite | ✅ | `qaRoundRecorder.ts:25-28,34-44` bugs em ordem de ID antes do relatório · V-05a–f com Postgres e checkout reais |
| Regra "versão de um bug numa rodada" | ✅ | `drizzleQaContentDao.ts` `bugVersionsAt` com `lte(captured_at, at)`; captura acontece antes de `at` (`qaStepTurn.ts:27-30`) · V-05f, V-06b |
| §18 permissões | ✅ | `qaCycleController.ts:50-53` `requireReadTask`; DAO filtra `taskId`, `projectId`, `kind = 'qa'` · V-08a, V-08b |
| §19 log `bugImageCount` | ✅ | `qaRoundRecorder.ts:49` · V-05a, V-05c, V-05f |
| NFR-02 | ✅ | uma chamada `qa.bugs` por ciclo e nº de rodadas com veredito (`useQaBugs.ts:14`), só depois de abrir a sub-aba; uma consulta de rodadas e uma de versões; `loading="lazy"` · V-11a |
| NFR-03 | ✅ | seções e partes via `QaMarkdownView` com `images={[]}` · V-11e |
| Não muda #1–#3 (sub-aba padrão, lista de rodadas, Plano de QA) | ✅ | V-10a, V-12a (`QaSubTabs`/`QaDocuments` sem mudar asserções do plano) |
| Não muda #4 (veredito pelo documento de etapa) | ✅ | `qaStepTurn.ts` intocado; recorder só acrescenta capturas |
| Não muda #5 (imagens só pela rota autorizada) | ✅ | `QA_IMAGE_ROUTE`; V-13c confere `/api/qa-images/<uuid>` |
| Não muda #6, #7 (Revisão e pedido à Execução) | ✅ | recorder só busca bugs com `cycle.kind === "qa"`; prompt de execução intocado |
| §14/§20 sem migration | ✅ | nenhum arquivo em `migrations`/`schema` alterado |
| DEC-01 a DEC-04 | ✅ | citações pelo relatório; seções da sessão + contagens do Flow Dev; mesma `task_qa_images`; leitura no servidor |
| Fora de escopo (Plano de QA, edição de bug, Revisão) | ✅ | nada acrescentado |
| V-13, V-14 (e2e) | ✅ | 4 passed na execução desta revisão |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md`, "Comments") | ✅ | nenhum comentário novo; as dicas do scanner são Markdown em fixtures |
| `.ts` ≤ 100 linhas (`code-standards.md`, "File Size") | ✅ | maior `.ts` novo/alterado: `qa-cycle-actions.test.ts` e `qa-image-capture.test.ts` com 100 |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem linha em branco interna | ✅ | conferido nos arquivos novos |
| Constantes no lugar de strings mágicas (`code-standards.md`, "Magic Numbers and Strings") | 🟡 | `docs/qa/bugs/${id}.md` repetido em 4 arquivos (M-1) |
| Camadas (`layered-backend`) | ✅ | router → controller (`requireReadTask`) → serviço → DAO; funções puras em `services/review/` |
| tRPC (`trpc-nextjs`) | ✅ | `qaBugsInputSchema` estrito, saída inferida, erros por `mapTaskError` |
| Pastas do frontend (`nextjs-folder-structure`) | ✅ | tudo em `features/issues/assigned-work/{components,hooks}` |
| E2E (`e2e-testing.md`) | ✅ | `getByRole`/`getByText`, seed e limpeza próprios, sem credenciais |
| Testes (`software-testing`) | 🟡 | asserções específicas e Postgres real; V-03d não usa o exemplo real (M-2); `qa.bugs.images` sem prova de integração (M-3) |

## Achados

### M-1 (Menor) — Caminho do bug e imagens re-serializadas em vários lugares; imagem com espaço no caminho some
- **Onde:** `packages/api/src/application/services/review/qaRoundRecorder.ts:35,38,42` — "`docs/qa/bugs/${id}.md`" e "`images.map(({ alt, path: imagePath }) => `![${alt}](${imagePath})`)`"; `qaCycleBugs.ts:48,68` (mesma reconstrução); `qaRoundBugs.ts:8`; `qaContentService.ts:31`. Também os leitores de título duplicados em `qaReportSummary.ts:4-24` e `qaBugDocument.ts:14-28`.
- **Contra:** `code-standards.md` "Magic Numbers and Strings"; REQ-015/REQ-021.
- **Problema:** o caminho do documento de bug está escrito à mão em 4 arquivos. As imagens já extraídas pelo `parseBugDocument` são convertidas de volta em Markdown só para passar de novo pela regex de `qaImageRefs`. `qaBugDocument` aceita `![alt](<../evidence/a b.png>)` e devolve `../evidence/a b.png`; o Markdown reconstruído fica `![alt](../evidence/a b.png)`, que a regex de `qaImageRefs.ts:7` não aceita (sem `<…>` não pode haver espaço). Resultado: a captura não é copiada nem listada, sem motivo de falha na tela.
- **Correção esperada:** uma constante/função única para o caminho do bug (ex.: `qaBugPath(id)` em `qaBugCitations.ts`) e uma forma de gerar `QaImageRef` direto de `{ alt, path }[]` com um documento de origem, usada pelo recorder e por `qaCycleBugs`, sem reconstruir Markdown. Teste unitário com caminho entre `<…>` contendo espaço.

### M-2 (Menor) — O V-03d não usa o exemplo real de `docs/qa/bugs/`
- **Onde:** `packages/api/src/application/services/review/qaBugDocument.test.ts:25-42` — "`## Evidence\n- screenshot: ../evidence/rodape.png`" e `images: []` na linha 85.
- **Contra:** spec §23 V-03 ("exemplo real de `docs/qa/bugs/`"); `task_01.md` 01.2.
- **Problema:** o fixture é uma versão reescrita. O documento real `docs/qa/bugs/BUG-20261130-email-footer-links-run-together.md` tem `- **Severity:** Medium · **Priority:** P2`, `- **Charter:**` e `- **Environment:**` dentro de "Reproduction", uma imagem em lista na seção "Evidence" e outra imagem em "Verification". O teste não prova que o leitor lida com esse formato: que o item com imagem em lista vira captura, que a imagem de "Verification" não entra e que os itens de Charter e Environment não entram nos passos. Hoje o código acerta esses casos (conferido lendo o código), mas uma regressão passaria.
- **Correção esperada:** V-03d com o conteúdo real (cópia literal de um documento de `docs/qa/bugs/`), checando título, impacto, situação, passos (só os numerados), "Obtido" sem texto de evidência e `images` igual à imagem de "Evidence".

### M-3 (Menor) — `qa.bugs` não tem prova de integração para `images`
- **Onde:** `packages/api/src/application/services/review/qaCycleBugs.ts:67-73` (cruza as imagens do documento com as linhas de `task_qa_images` da última rodada); `packages/api/test/qa-bugs.test.ts` não semeia `task_qa_images`.
- **Contra:** REQ-015, REQ-017, B-06 (spec §15 "images: da última rodada que cita o bug").
- **Problema:** só o e2e V-13c passa por aqui, e só no caminho feliz. Passariam sem teste: usar as imagens da primeira rodada em vez da última, perder o `failure` (`limit`, `outside`) ou mostrar uma imagem de rodada antiga sem linha (B-06).
- **Correção esperada:** um caso em `qa-bugs.test.ts`. O bug com duas capturas é citado nas rodadas 1 e 2, as linhas de `task_qa_images` de cada rodada têm ids diferentes e uma das capturas da rodada 2 tem `failure: "limit"`. O resultado deve ter os ids da rodada 2 e o `failure` preservado. Uma imagem do documento sem linha não deve aparecer em `images`.

## Atualizações de spec a discutir
- **S-1 (capturas fora de "Evidence"):** REQ-015 diz "cada captura citada no documento do bug", mas a task_01 e o código limitam à seção "Evidence" (`qaBugDocument.ts:72`). O modelo real do registro põe a captura do reteste em "## Verification" (`docs/qa/bugs/BUG-20261130-email-footer-links-run-together.md`, última linha). Um bug "Verificado" mostra só a captura do defeito, sem a prova da correção. Decidir: (a) a spec passa a dizer "capturas da seção de evidências" (o código fica como está); ou (b) incluir também "Verification" no leitor, no recorder e na leitura (correção de código, complexidade medium).
- **S-2 (total de bugs com documento ausente):** a coluna "Falha que detecta" do V-06 cita "contagem com bug indisponível", mas REQ-001 manda contar "o total de bugs citados". O código conta o bug indisponível no total e o deixa fora das contagens por impacto e dos abertos (`QaRoundSummary.tsx:13-14`). Deixar isso escrito na spec.
- **S-3 (singular):** a tela usa "1 bug nesta rodada · 1 aberto" (`qaCopy.ts`, `qaRoundBugsTotal`). A spec só tem a forma plural. Registrar.
- **S-4 (contrato do DAO):** `QaBugVersionInput.atByPath` e `QaRoundContent.reviewedAt` foram acrescentados (registrado nas tasks 02/03). A spec §13/§15 não os menciona. Atualizar a seção técnica.

## Divergências entre o relatório do implementador e a evidência
- task_05/06: "`pnpm --dir apps/web test` → 2 falharam em `ReviewRetryField.test.tsx` já no HEAD": **confirmado** nesta revisão num worktree limpo de `da6a5a8`.
- task_06: "V-13c falhou uma vez com `next dev` frio": nesta revisão os 4 e2e passaram de primeira logo após `e2e:prepare`. Não houve reprodução.
- §24 da spec pede `pnpm --dir apps/web test` verde: não está verde só por causa das 2 falhas pré-existentes, fora do escopo desta feature.
- Fora isso, nenhuma: as mini-tarefas marcadas e os testes atribuídos existem e passam.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | backend | medium | M-1, M-2 | task_01, task_02, task_03 | — |
| 2 | test | medium | M-3 | task_03 | 1 |

**Podem rodar em paralelo:** não; o lote 2 lê `qaCycleBugs.ts`, que o lote 1 altera.

### Lote 1 — Caminho do bug único e referências de imagem sem reconstruir Markdown · backend · medium

> Corrija, nesta ordem, sem alterar nada fora do listado. Leia antes `docs/specs/clareza-do-qa-e-bugs/reviews/review-001.md` (M-1, M-2), a spec (`spec.md` REQ-015, REQ-021, DEC-03) e `.claude/rules/code-standards.md`.
> 1. **M-1** (task_02 · 02.1–02.2, task_03 · 03.1–03.2) — em `packages/api/src/application/services/review/`: crie uma única função para o caminho do documento de bug (`docs/qa/bugs/<ID>.md`) e use-a em `qaRoundBugs.ts`, `qaContentService.ts`, `qaRoundRecorder.ts` e `qaCycleBugs.ts`. Em `qaImageRefs.ts`, exponha um jeito de gerar `QaImageRef[]` a partir de `{ alt, path }[]` com o caminho do documento de origem, mantendo a mesma resolução relativa, o `outside`, a deduplicação, o limite de 40 e a prioridade dos bugs. Use essa função no recorder (via `QaImageCapture`) e em `qaCycleBugs.bugImages`, sem montar `![alt](path)`. Resultado: uma captura de bug escrita `![x](<../evidence/a b.png>)` é copiada no registro e aparece em `qa.bugs`. Teste: caso novo em `qaImageRefs.test.ts` com um caminho que tem espaço; V-05a–f e V-05d continuam verdes sem mudar as asserções.
> 2. **M-2** (task_01 · 01.2) — `qaBugDocument.test.ts`: troque o fixture do V-03d por uma cópia literal de `docs/qa/bugs/BUG-20261130-email-footer-links-run-together.md` e verifique título, impacto `Friction`, situação `verified`, passos só com os 3 itens numerados, "Obtido" sem texto de evidência e `images` igual a `[{ alt: "HTML do e-mail com o rodapé colado", path: "../evidence/2026-11-30-notificacoes-por-email-rodada-1/CH-event-email-lands-on-work-02-email-html.png" }]` (a imagem de "Verification" fica fora enquanto S-1 não for decidido). Se o arquivo passar de 100 linhas, mova o fixture para um arquivo de apoio ao lado.
>
> Restrições: arquivos `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem linhas em branco dentro de funções, sem dependência nova, sem migration.
> Ao terminar, rode e mostre a saída de: `pnpm --dir packages/api exec vitest run src/application/services/review/qaImageRefs.test.ts src/application/services/review/qaImageCapture.test.ts src/application/services/review/qaBugDocument.test.ts`, `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-capture.test.ts test/qa-bugs.test.ts test/qa-content.test.ts` e `pnpm --dir packages/api typecheck`. Não marque como concluído sem essa saída.

### Lote 2 — Prova de integração das capturas em `qa.bugs` · test · medium

> Depois do lote 1. Leia `reviews/review-001.md` (M-3) e a spec (§15 `QaBug.images`, REQ-015, REQ-017, B-06).
> 1. **M-3** (task_03 · 03.2) — em `packages/api/test/qa-bugs.test.ts` (ou num arquivo novo importado por ele, se passar de 100 linhas): semeie um bug com duas capturas em "Evidence", citado nas rodadas 1 e 2 com veredito. Cada rodada deve ter suas próprias linhas em `task_qa_images`, e na rodada 2 uma das capturas tem `failure: "limit"`. Num segundo caso, o documento cita uma imagem sem linha na rodada (B-06). Espere `images` com os `imageId` da rodada 2, o `failure: "limit"` preservado e a imagem sem linha ausente. Os valores esperados vêm dos seeds, não do código.
>
> Restrições: Postgres real (sem `TEST_DATABASE_URL`), arquivos ≤ 100 linhas, sem comentários.
> Ao terminar, rode e mostre: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-bugs.test.ts` e `pnpm --dir packages/api typecheck`.
