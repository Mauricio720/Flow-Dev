---
status: completed
title: Captura das imagens dos bugs no registro da rodada
type: backend
complexity: high
---

# Task 02: Captura das imagens dos bugs no registro da rodada

## Visão geral
Ao registrar uma rodada de QA, o `QaRoundRecorder` passa a buscar a versão de cada bug citado pelo relatório e a copiar as capturas desses bugs para `task_qa_images`, com prioridade sobre as do relatório e limite total de 40 (DEC-03). Sem migration. Skill: `layered-backend`.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar; aplique as skills obrigatórias indicadas abaixo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-021: QUANDO uma rodada é registrada, o sistema DEVE copiar também as capturas citadas pelos documentos dos bugs que o relatório cita, com as mesmas regras de validação (`outside`, não imagem, grande demais, `limit`).
- Regra "Versão de um bug numa rodada" (§7): última versão de `docs/qa/bugs/<ID>.md` com `captured_at` ≤ instante do registro.
- Regra "Limite de capturas" (§7), B-05, B-07: 40 por rodada e 5 MB por captura, somando bugs e relatório; bugs primeiro (em ordem de ID), depois o relatório; uma imagem citada nos dois conta e grava uma vez.
- §19: o log `qa_images_captured` ganha o campo `bugImageCount`.
- Não muda: veredito decidido pelo documento de etapa (§9).

## Interfaces
- **Consome:** `citedBugIds` e `parseBugDocument` (task_01); `QaImageCapture`, `qaImageRefs`, `QaRoundRecorder`, `QaContentDao`.
- **Produz:**
  - Em `QaContentDao`: `bugVersionsAt(input: { taskId: string; paths: string[]; at: Date }): Promise<{ path: string; markdown: string }[]>` (última versão por caminho até `at`), implementado em `DrizzleQaContentDao`. A task_03 reutiliza este método.
  - `qaImageRefs` aceitando vários documentos de origem: `imageRefsFromSources(sources: { path: string; markdown: string }[]): QaImageRef[]` com `sourcePath` resolvido em relação a cada documento e deduplicado.

## Mini-tarefas

- [x] **02.1 — Referências de imagem de vários documentos, com prioridade e limite**
  - **Arquivos:** `packages/api/src/application/services/review/qaImageRefs.ts` (alterar), `packages/api/src/application/services/review/qaImageRefs.test.ts` (alterar), `packages/api/src/application/services/review/qaImageCapture.ts` (alterar), `packages/api/src/application/services/review/qaImageCapture.test.ts` (alterar)
  - **Testes:** V-05d, V-05e
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/review/qaImageRefs.test.ts packages/api/src/application/services/review/qaImageCapture.test.ts` passa
- [x] **02.2 — Versões dos bugs até o registro e cópia no recorder**
  - **Arquivos:** `packages/api/src/application/database/dao/qaContentDao.ts` (alterar), `packages/api/src/infra/database/dao/review/drizzleQaContentDao.ts` (alterar; se passar de 100 linhas, extrair a consulta para `drizzleQaBugVersions.ts`), `packages/api/src/application/services/review/qaRoundRecorder.ts` (alterar), `packages/api/src/application/services/review/reviewLog.ts` (alterar, `bugImageCount`), `packages/api/test/qa-image-capture.test.ts` (alterar)
  - **Testes:** V-05a, V-05b, V-05c, V-05f
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-capture.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros

## Detalhes de implementação
Fluxo da spec §16.1. O instante do registro é o mesmo `reviewed_at` gravado por `recordReview`; versões ficam em `task_artifact_versions` ligadas a `task_artifacts.relative_path`. Os testes de integração usam o leitor binário real sobre diretório temporário, como hoje em `qa-image-capture.test.ts`, e `captured_at` fixo nos seeds.

### Arquivos relevantes
- `packages/api/test/qa-image-capture.test.ts`: padrão de seed e checkout temporário.
- `packages/api/src/infra/database/schema/tasks/qaImages.ts`: unicidade `(round_id, source_path)`.

### Decisões relacionadas
- DEC-01, DEC-03 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-05a: relatório cita 1 bug cuja versão tem 2 capturas válidas no checkout → 2 linhas em `task_qa_images` com `source_path` relativo ao documento do bug resolvido · recorder + Postgres real + leitor real
- [x] V-05b: 39 imagens no relatório + 2 de bug → as 2 do bug gravadas, 38 do relatório gravadas e a última do relatório com falha `limit` (B-05) · recorder + Postgres real
- [x] V-05c: mesma imagem citada pelo relatório e por um bug → uma linha só, contada uma vez no limite (B-07) · recorder + Postgres real
- [x] V-05d: `imageRefsFromSources` com bug e relatório → bugs primeiro em ordem de ID, depois o relatório, sem duplicata · função pura
- [x] V-05e: captura de bug com caminho `../../../fora.png` → falha `outside` · unidade com leitor dublê
- [x] V-05f: versão do bug capturada depois do `reviewed_at` → ignorada, vale a anterior; log `qa_images_captured` traz `bugImageCount` correto · recorder + Postgres real

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `qa-image-capture.test.ts` existente continua verde sem mudar asserções antigas.
- Typecheck e lint de `packages/api` sem erros; sem migration.

## Registro de execução

- 2026-12-09 — Início após Task 01 concluída. Skills `layered-backend` e `software-testing` lidas; spec e regras globais conferidas.
- 2026-12-09 — 02.1 concluída. `pnpm --dir packages/api exec vitest run src/application/services/review/qaImageRefs.test.ts src/application/services/review/qaImageCapture.test.ts`: 2 arquivos, 7 testes aprovados. Ajuste ao cenário V-05e: `../../../fora.png` a partir de `docs/qa/bugs/<id>.md` resolve para a raiz do checkout, não para fora; o teste usa quatro níveis para verificar a rejeição de caminho externo.
- 2026-12-09 — 02.2 concluída. `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/qa-image-capture.test.ts`: 1 arquivo, 9 testes aprovados com Postgres e checkout reais; `pnpm --dir packages/api typecheck`: sem erros. Incluído `qa-round-recorder-support.ts` e `qa-round-recorder-capture.test.ts` como apoio aos quatro cenários do recorder, porque manter o arquivo de integração listado abaixo de 100 linhas exigia separar a montagem e os cenários; o arquivo prescrito importa a suíte adicional para que o comando “Pronto quando” a execute. Uma primeira asserção esperava 40 linhas, mas a regra persiste também a linha excedente com falha `limit`; corrigida para 41 referências persistidas (40 aceitas + 1 excedente), mantendo 40 capturas dentro do limite.
