---
status: completed
title: Sub-aba Bugs com cartões e capturas
type: frontend
complexity: medium
---

# Task 05: Sub-aba Bugs com cartões e capturas

## Visão geral
Acrescenta a terceira sub-aba do QA, "Bugs", que lista os bugs do ciclo em cartões que abrem os detalhes e as capturas em miniatura, com diálogo de ampliação. Skills: `nextjs-folder-structure` e `trpc-nextjs` (consumo de `qa.bugs`).

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.claude/rules/code-standards.md`) antes de começar; aplique as skills obrigatórias indicadas abaixo.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- REQ-007: sub-aba "Bugs" depois de "Plano de QA" e "Rodadas" sempre que houver ciclo.
- REQ-009: cartão com título, impacto, situação, persona e passo (quando existem) e "Achado na rodada N" + "· atualizado na rodada M" quando M ≠ N.
- REQ-011: "Nenhum bug ainda." (nenhuma rodada com veredito) / "Nenhum bug encontrado neste ciclo.".
- REQ-012: cartão indisponível com o ID e "Detalhes indisponíveis: o documento deste bug não foi capturado.".
- REQ-013: "Carregando os bugs…"; falha → mensagem atual de conteúdo indisponível do QA.
- REQ-014 a REQ-018: partes "O que aconteceu", "Como reproduzir", "Esperado", "Obtido", "Capturas"; miniatura com legenda (alt ou "Captura N"); diálogo com tamanho real, Esc/"Fechar" devolvem o foco; falha com o motivo (textos atuais); "Sem capturas.".
- NFR-01: cartões e miniaturas pelo teclado; miniatura é botão "Ampliar captura: <legenda>"; diálogo com título.
- NFR-02: uma requisição `qa.bugs` por ciclo; miniaturas com `loading="lazy"`.
- NFR-03: texto dos bugs pelo Markdown seguro.
- Não muda (§9): sub-aba padrão do QA.

## Interfaces
- **Consome:** `tasks.qa.bugs` e `QaBug`/`QaBugs` (task_03); `statusLabel`, `impactLabel` e `qaCopy` (task_04); `qaImageSource.ts` (URL `/api/qa-images/[id]`); `qaFailure.ts` (textos de falha); `StageSubTabsConfig` em `subTabModel.ts`.
- **Produz:** componentes `QaBugList`, `QaBugCard`, `QaCaptureGallery`, `QaCaptureDialog`; função `fetchQaBugs` em `qaClient.ts` e hook `useQaBugs(cycleId)` com chave por ciclo e número de rodadas com veredito.

## Mini-tarefas

- [x] **05.1 — Sub-aba, busca e estados da lista**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaClient.ts`, `apps/web/src/features/issues/assigned-work/qaContract.ts`, `apps/web/src/features/issues/assigned-work/subTabModel.ts`, `apps/web/src/features/issues/assigned-work/stageBarCopy.ts`, `apps/web/src/features/issues/assigned-work/qaCopy.ts`, `apps/web/src/features/issues/assigned-work/components/QaStage.tsx` (alterar); `apps/web/src/features/issues/assigned-work/hooks/useQaBugs.ts` (criar), `apps/web/src/features/issues/assigned-work/components/QaBugList.tsx` (criar), `apps/web/src/features/issues/assigned-work/components/QaBugList.test.tsx` (criar), `apps/web/src/features/issues/assigned-work/subTabModel.test.ts` (alterar)
  - **Testes:** V-10a, V-10b, V-10c, V-10d, V-10e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaBugList.test.tsx src/features/issues/assigned-work/subTabModel.test.ts src/features/issues/assigned-work/components/QaSubTabs.test.tsx` passa
- [x] **05.2 — Cartão com detalhes, galeria e diálogo**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/components/QaBugCard.tsx`, `apps/web/src/features/issues/assigned-work/components/QaCaptureGallery.tsx`, `apps/web/src/features/issues/assigned-work/components/QaCaptureDialog.tsx`, `apps/web/src/features/issues/assigned-work/components/QaBugCard.test.tsx` (criar)
  - **Testes:** V-11a, V-11b, V-11c, V-11d, V-11e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QaBugCard.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros

## Detalhes de implementação
Siga o padrão de sub-abas da Issue #38 (`StageSubTabsConfig`, `StageSubTabs.tsx`) e a busca de `useQaContent.ts`. Para o diálogo, reaproveite o componente de diálogo já usado no projeto (ver `QaStartDialog`/terminal) que já trata Esc e foco. A ordem vem pronta do servidor; a tela não reordena.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/hooks/useQaContent.ts`, `apps/web/src/features/issues/assigned-work/components/QaStage.tsx`, `apps/web/src/features/issues/assigned-work/components/StageSubTabs.tsx`, `apps/web/src/features/issues/assigned-work/qaFailure.ts`, `apps/web/src/features/issues/assigned-work/qaImageSource.ts`.

### Decisões relacionadas
- DEC-03, DEC-04 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-10a: QA com ciclo e sem rodada pronta → três sub-abas na ordem "Plano de QA", "Rodadas", "Bugs"; sub-aba padrão continua Plano de QA · componente
- [x] V-10b: nenhuma rodada com veredito → "Nenhum bug ainda." · componente
- [x] V-10c: rodadas com veredito e `bugs: []` → "Nenhum bug encontrado neste ciclo." · componente
- [x] V-10d: carregando → "Carregando os bugs…"; erro → mensagem atual de conteúdo indisponível do QA · componente
- [x] V-10e: bug com `foundInRound 1`, `lastRound 2`, verified → cartão com título, "Verificado", impacto, persona, passo e "Achado na rodada 1 · atualizado na rodada 2"; bug `available: false` → ID e "Detalhes indisponíveis: o documento deste bug não foi capturado." · componente
- [x] V-11a: abrir cartão com resumo, passos, esperado, obtido e 2 capturas → quatro partes com seus títulos e 2 botões "Ampliar captura: <legenda>" com `loading="lazy"`; captura sem alt → "Captura 2" · componente
- [x] V-11b: acionar "Ampliar captura: Rodapé no celular" → diálogo com título e legenda; Esc fecha e o foco volta ao botão · componente
- [x] V-11c: acionar "Fechar" no diálogo → fecha e devolve o foco · componente
- [x] V-11d: captura com `failure: "limit"` → legenda com o texto atual de falha "limite", sem miniatura · componente
- [x] V-11e: bug sem imagens (rodada antiga, B-06) → "Sem capturas."; texto com `<script>` aparece escapado (NFR-03) · componente

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Typecheck e lint de `apps/web` sem erros; arquivos ≤ 100 linhas.

## Registro de execução

### 2026-12-09
- 05.1: `pnpm --dir apps/web exec vitest run .../QaBugList.test.tsx .../subTabModel.test.ts .../QaSubTabs.test.tsx` → 19 testes passaram.
- 05.2: `pnpm --dir apps/web exec vitest run .../QaBugCard.test.tsx` → 5 testes passaram; `pnpm --dir apps/web typecheck` sem erros.
- Final: `pnpm --dir apps/web test` → 1113 passaram, 2 falharam em `ReviewRetryField.test.tsx` (as mesmas 2 falham num checkout limpo do HEAD `da6a5a8`; fora do escopo). `pnpm typecheck` e `pnpm lint` sem erros.
- Fora da lista de arquivos:
  - `hooks/useQaContent.ts`: chama `useQaBugs` (spec §13), para o resultado sobreviver à troca de sub-aba (uma leitura por ciclo, NFR-02). A leitura só acontece depois de a sub-aba ser aberta.
  - `components/QaBugDetails.tsx` (novo): as partes do bug, separadas de `QaBugCard.tsx`.
  - `test/qa.ts` (`qaBugOf`) e `test/setup.ts` (mock de `qa.bugs`).
  - `components/QaSubTabs.test.tsx` V-04e: passa a esperar o caminho do relatório, que agora só aparece com o conteúdo (REQ-005).
- `QaBugCard.tsx` foi criado já na 05.1, só com o cabeçalho, porque o V-10e depende dele.
- Capturas usam `next/image` com `unoptimized`, como o restante do app. O título do diálogo é o título do bug; a legenda vai na figura.
