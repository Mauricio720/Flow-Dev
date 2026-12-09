---
status: completed
title: QA e Publicação com barra e dialogs
type: frontend
complexity: high
---

# Task 06: QA e Publicação com barra e dialogs

## Visão geral
Aplica a QA e a Publicação o padrão firmado na Revisão: barra com as ações, "Iniciar QA", "Tentar de novo" (QA), "Publicar", "Tentar de novo" e "Publicar de novo" (publicação) em `StartFormDialog`, sub-abas "Plano de QA"/"Rodadas" e "Remover worktree" na barra com o bloqueio explicado.

<critical>
- LEIA a spec (`spec.md`, nesta pasta) e as regras do projeto (`AGENTS.md`, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia a skill `nextjs-folder-structure` antes de criar arquivos de frontend.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec: nenhuma procedure, tabela ou estado novo.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- MANTENHA os rótulos visíveis e nomes acessíveis atuais (REQ-040); só mude onde os botões ficam. Atualize os testes existentes que quebrarem por estrutura, nunca o oráculo de comportamento.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- RN-01 (linhas QA e Publicação).
- REQ-020–022 aplicados a QA e Publicação (o requisito pertence a task_05; aqui são os casos destas etapas).
- REQ-033: sub-abas "Plano de QA" e "Rodadas" (lista + relatório da rodada escolhida); RN-03 para os textos vazios.
- B-06: com o worktree removido, todas as barras em modo leitura (`operate` falso).
- US-04 cen. 3; US-05 cen. 2–3.

## Interfaces
- **Consome:** `StageBarContent`, `BarAction`, `StageSubTabs`, `qaSubTab`, `StartFormDialog`, `awaitingSessionBar` (01), padrão de dialog de `ReviewActions` (05); `useQaStageTab`, `useQaTab`, `useQaStartFlow`, `QaStartForm`, `QaRetryFields`, `QaConfirm`, `usePublicationTab`, `usePublicationStage`, `PublicationForm`, `WorktreeRemoval`, `publicationModel`.
- **Produz:** `qaBar(input)` em `apps/web/src/features/issues/assigned-work/qaBarModel.ts`; `publicationBar(input)` em `apps/web/src/features/issues/assigned-work/publicationBarModel.ts`.

## Mini-tarefas

- [x] **06.1 — `qaBarModel` e `publicationBarModel` (RN-01)**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/qaBarModel.ts` (criar), `apps/web/src/features/issues/assigned-work/qaBarModel.test.ts` (criar), `apps/web/src/features/issues/assigned-work/publicationBarModel.ts` (criar), `apps/web/src/features/issues/assigned-work/publicationBarModel.test.ts` (criar), `apps/web/src/features/issues/assigned-work/stageBarCopy.ts`
  - **Testes:** V-04a, V-04b, V-05b, V-05c
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/qaBarModel.test.ts apps/web/src/features/issues/assigned-work/publicationBarModel.test.ts` passa
- [x] **06.2 — QA: barra, sub-abas e dialogs de início e nova tentativa**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/useQaStageTab.tsx`, `apps/web/src/features/issues/assigned-work/components/QaStage.tsx`, `apps/web/src/features/issues/assigned-work/components/QaControls.tsx`, `apps/web/src/features/issues/assigned-work/components/QaActions.tsx`, `apps/web/src/features/issues/assigned-work/components/QaRoundList.tsx`, `apps/web/src/features/issues/assigned-work/components/QaControls.test.tsx`, `apps/web/src/features/issues/assigned-work/components/OperatorStagesQa.test.tsx`, `apps/web/src/features/issues/assigned-work/components/QaRetryFields.test.tsx`
  - **Testes:** V-04c, V-04d, V-04e, V-06f, V-06g, V-07i, V-08e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/QaControls.test.tsx apps/web/src/features/issues/assigned-work/components/OperatorStagesQa.test.tsx apps/web/src/features/issues/assigned-work/components/QaRetryFields.test.tsx apps/web/src/features/issues/assigned-work/components/QaDocuments.test.tsx apps/web/src/features/issues/assigned-work/hooks/useQaTab.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **06.3 — Publicação: barra, dialog de publicar, remover worktree + e2e**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/usePublicationTab.tsx`, `apps/web/src/features/issues/assigned-work/components/PublicationStage.tsx`, `apps/web/src/features/issues/assigned-work/components/PublicationForm.tsx`, `apps/web/src/features/issues/assigned-work/components/WorktreeRemoval.tsx`, `apps/web/src/features/issues/assigned-work/components/PublicationStage.test.tsx`, `apps/web/src/features/issues/assigned-work/components/OperatorStagesPublication.test.tsx`, `apps/web/e2e/qa-cycle.spec.ts`, `apps/web/e2e/publication.spec.ts`
  - **Testes:** V-05d, V-05e, V-05f, V-05g, V-06h, V-12e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run apps/web/src/features/issues/assigned-work/components/PublicationStage.test.tsx apps/web/src/features/issues/assigned-work/components/OperatorStagesPublication.test.tsx apps/web/src/features/issues/assigned-work/components/PublicationResult.test.tsx apps/web/src/features/issues/assigned-work/hooks/usePublicationTab.test.tsx` passa; `pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts e2e/publication.spec.ts` passa sem skip

## Detalhes de implementação
Espelhe `ReviewActions` (task_05) para os dialogs. `QaConfirm` (sessões abertas, sem critérios) fica ancorado no botão de envio dentro do dialog. "Remover worktree" mantém a confirmação atual (REQ-014) e, bloqueado por mudanças pendentes, usa `BarAction` com o motivo.

### Arquivos relevantes
- `apps/web/src/features/issues/assigned-work/qaModel.ts`, `qaCopy.ts`, `qaGateCopy.ts`, `qaHeadline.ts`, `publicationModel.ts`, `publicationCopy.ts`, `worktreeCopy.ts`.

### Arquivos afetados
- `useQaStageTab.tsx`, `QaStage.tsx`, `QaControls.tsx`, `QaActions.tsx`, `usePublicationTab.tsx`, `PublicationStage.tsx`, `PublicationForm.tsx`, `WorktreeRemoval.tsx`.

### Decisões relacionadas
- DEC-02, DEC-03, RN-02.

## Premissas
- Nenhuma.

## Testes atribuídos
- [x] V-04a: QA sem ciclo com portão fechado → frase atual + aviso do portão, principal "Iniciar QA" desabilitado com a nota de bloqueio; portão aberto → habilitado · unidade
- [x] V-04b: revisando → "Parar QA" + "Ver terminal"; ressalvas → "Aceitar ressalvas" + "Pedir correção"; falhou → "Tentar de novo" + "Encerrar QA" · unidade
- [x] V-04c: QA falhou, clicar "Tentar de novo" → abre dialog com os campos de agente de `QaRetryFields`; confirmar chama o cliente de nova tentativa com os valores · componente com cliente dublado
- [x] V-04d: "Parar QA" → confirmação atual; cancelar não chama o cliente · componente
- [x] V-04e: rodada com relatório e veredito → abre em "Rodadas" com o relatório da rodada padrão; senão "Plano de QA" · componente
- [x] V-06f: "Iniciar QA" → dialog com o formulário; sessões abertas → `QaConfirm` aparece dentro do dialog · componente
- [x] V-06g: início de QA recusado → dialog aberto com valores e erro; aceito → fecha e chama `show` do terminal · componente
- [x] V-07i: QA sem rodada → "Rodadas" mostra "Nenhuma rodada ainda."; "Plano de QA" carregando mostra "Carregando o plano…" · componente
- [x] V-08e: "Plano de QA" contém o plano e o aviso de plano reaproveitado; "Rodadas" contém a lista e o relatório da rodada escolhida · componente
- [x] V-05b: nada publicado → principal "Publicar"; bloqueado → motivo do bloqueio e "Publicar" desabilitado; publicando → "Publicando…" + "Abrir conversa" · unidade
- [x] V-05c: PR aberto → frase + link do PR, principal "Publicar de novo", secundária "Remover worktree"; worktree removido → frase com quem removeu e só o link do último PR · unidade
- [x] V-05d: revisão aceita e nada publicado, clicar "Publicar" → dialog com branch, base, referência e agente; enviar chama o cliente de publicar com esses valores · componente
- [x] V-05e: PR aberto com mudanças pendentes → "Remover worktree" desabilitado e o motivo ligado por `aria-describedby`; sem pendências, clicar abre a confirmação atual · componente
- [x] V-05f: publicação em andamento → "Abrir conversa" na barra e nenhum botão de publicar · componente
- [x] V-05g: worktree removido → barras de Tarefas, Revisão, QA e Publicação sem nenhum botão operacional (B-06) · componente `OperatorStagesPublication`
- [x] V-06h: publicação recusada → dialog aberto com valores e erro; Esc devolve o foco a "Publicar" · componente
- [x] V-12e: `qa-cycle.spec.ts` inicia o QA pelo dialog e `publication.spec.ts` publica pelo dialog; ao abrir cada aba, frase e ação principal estão `toBeInViewport()` · Playwright

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Nenhum formulário de início inline em QA ou Publicação.
- `pnpm --dir apps/web typecheck` e `pnpm lint` sem erros.

## Registro de execução
- 2026-12-09 · 06.1: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/qaBarModel.test.ts src/features/issues/assigned-work/publicationBarModel.test.ts` (20 testes, V-04a, V-04b, V-05b, V-05c) passa. O prefixo `apps/web/` do "Pronto quando" não casa com o filtro do vitest usando `--dir apps/web`; usei o caminho relativo ao pacote. `QA_BAR_COPY` (`subTabsLabel`, `noRounds`) entrou em `stageBarCopy.ts`.
- 06.2: `vitest run` de `QaControls.test.tsx`, `OperatorStagesQa.test.tsx`, `QaRetryFields.test.tsx`, `QaDocuments.test.tsx`, `useQaTab.test.tsx`, `QaStartDialog.test.tsx` (V-04c, V-06f, V-06g) e `QaSubTabs.test.tsx` (V-04e, V-07i, V-08e) passa (74 testes); V-04d é o teste "asks before stopping" de `QaControls.test.tsx`. `pnpm --dir apps/web typecheck` e eslint (`--max-warnings=0`) sem erros; `vitest run src/features/issues` 946 testes passam.
- Desvios 06.2: (1) arquivos novos fora da lista, por causa do limite de 100 linhas e do padrão da Revisão: `hooks/useQaRequest.ts`, `components/QaRetryAction.tsx`, `components/QaStartAction.tsx`, `QaStartDialog.test.tsx`, `QaSubTabs.test.tsx`; `QaCycleStatus.tsx` removido (a frase foi para a barra; o resumo de agentes fica no topo de cada sub-aba); `QaSessionButton.tsx`, `QaStartForm.tsx`, `stageBarCopy.ts` e `test/qaStage.tsx` ajustados (botão "Cancelar" opcional no form; harness agora monta `useQaStageTab` + `StageTabs`). (2) As ações ficam num único `QaControls` persistente no slot `primary` da barra (ordem secundárias → principal), com "Iniciar QA" e "Tentar de novo" sempre montados para o dialog sobreviver à troca de estado; a barra do operador mostra "Sessão aguardando sua resposta" no lugar de "Rodada N · Aguardando sua resposta na conversa" (REQ-013), e a da leitora mantém a frase atual. (3) O aviso do portão aparece uma vez, junto do botão desabilitado (`BarAction`), em vez de duplicado como `detail`. (4) Texto novo "Nenhum plano ainda." (`QA_BAR_COPY.noPlan`) para "Plano de QA" sem ciclo; plano ainda sendo escrito mostra "Carregando o plano…" (antes a seção Plano nem aparecia). (5) Tentar de novo: erro do servidor fica no dialog, que continua aberto com os valores; "Parar QA" mantém a confirmação, "Encerrar QA" (falhou) segue sem confirmação.
- 06.3: `vitest run` de `PublicationStage.test.tsx` (V-05d), `PublicationResult.test.tsx` (V-05e), `usePublicationTab.test.tsx` (V-05f), `OperatorStagesPublication.test.tsx` (V-05g) e `PublicationDialog.test.tsx` (V-06h) passa. `E2E_DATABASE_NAME=flow_dev_e2e_issue38 pnpm --dir apps/web test:e2e e2e/qa-cycle.spec.ts e2e/publication.spec.ts`: 2 passaram em 36 s, sem skip (V-12e); ao abrir cada aba, "O QA ainda não começou."/"Iniciar QA" e "Ainda não publicado"/"Publicar" estão `toBeInViewport()`.
- Final: `pnpm --dir apps/web typecheck`, `pnpm lint` e `vitest run src/features/issues` (161 arquivos, 949 testes) passam; nenhum arquivo novo com mais de 100 linhas.
- Desvios 06.3: (1) `PublicationStatus.tsx` removido; o que ele mostrava foi para a barra (`PublicationActions`, `PublicationBarDetail`, `PublicationLinks`, `PublicationStartAction`, arquivos novos) e a sub-aba única continua em `PublicationStage` (fatos, commits, aviso da branch). `PublicationForm` ganhou "Cancelar" e o tipo `PublicationStartKind`; `WorktreeRemoval` usa `BarAction` (motivo ligado por `aria-describedby`) e manda o erro para a barra; `START_ACTION_LABEL`/`CANCEL_LABEL` em `publicationCopy.ts`; harness `test/publicationStage.tsx` monta `usePublicationTab` + `StageTabs`. (2) E2E já defasado em relação ao HEAD, não por esta tarefa: `publication.spec.ts` semeava a revisão como `approved`, mas a publicação exige `accepted` (commit edc2181), então ganhei `seedAcceptedReviewCycle` em `fixtures/reviewCycleSeed.ts`; e, desde 0a68b1c, o worktree é removido sozinho quando o PR abre, então o spec termina em "Worktree removido" + link do PR + commits + barra sem botões, em vez de clicar "Remover worktree" (a confirmação e o bloqueio da remoção seguem provados em `PublicationResult.test.tsx`, V-05e). (3) `qa-cycle.spec.ts`: o plano e as rodadas agora são sub-abas exclusivas e a sub-aba segue o fluxo para "Rodadas" quando o relatório da rodada 1 chega, então o spec lê a rodada reprovada primeiro e abre "Plano de QA" manualmente depois. (4) `pnpm e2e:prepare` sem `E2E_DATABASE_NAME` recriou `flow_dev_e2e` antes de eu notar; rodei de novo com `E2E_DATABASE_NAME=flow_dev_e2e_issue38`, o banco deste worktree.
