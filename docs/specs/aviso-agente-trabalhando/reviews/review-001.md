---
title: "Revisão de conformidade 001: aviso de agente trabalhando no chat (Issue #24)"
type: frontend
complexity: low
verdict: APROVADO COM RESSALVAS
lotes: 2
---

# Revisão de conformidade 001: aviso de agente trabalhando no chat (Issue #24)

> **Data:** 2026-11-28 · **Escopo:** mudanças não commitadas na `main` (a Issue #24 não tem branch nem worktree próprios; não há commits do trabalho além de `40aa0c9`) · **Intervalo:** `HEAD` (árvore de trabalho)
> **Spec:** `docs/specs/aviso-agente-trabalhando/criterios.md` (versão 1) e Issue #24 · **Regras lidas:** `CLAUDE.md`, `AGENTS.md`, `apps/web/AGENTS.md` (bloco do Next.js), `.claude/rules/code-standards.md`, `.claude/rules/e2e-testing.md` (não se aplica: nenhum e2e previsto), skills `nextjs-folder-structure` (posicionamento) e `software-testing` (régua dos testes)

## Veredito: APROVADO COM RESSALVAS

Os sete critérios estão implementados e cada um tem um teste que falharia se o aviso fosse removido ou passasse a seguir o status errado. Ficam dois pontos menores: a árvore mistura mudanças de outro trabalho (backend e outra spec), que não podem ir junto na publicação da Issue #24, e a região `role="status"` nasce junto com o texto, o que enfraquece o anúncio garantido pelo CA-06.

| Bloqueante | Importante | Menor | Spec a discutir |
|---|---|---|---|
| 0 | 0 | 2 | 1 |

## Verificação executada

| Comando | Saída | Resultado |
|---|---|---|
| `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` | exit 0 · 95 arquivos, 548 testes passaram | ✅ |
| `pnpm --dir apps/web typecheck` | exit 0 · `next typegen && tsc --noEmit` sem erros | ✅ |
| `pnpm --dir apps/web exec eslint <6 arquivos alterados do web>` | exit 0 · sem avisos | ✅ |
| `scan_diff.py --worktree --max-lines 100` | 16 arquivos, 0 dicas | — |

Não rodei `pnpm build` nem Playwright: a mudança não altera rotas nem build e os critérios não preveem e2e (AGENTS.md, "Verificação"). Não rodei os testes de `packages/api`, porque as mudanças de lá não são deste trabalho (ver M-1).

## Conformidade com a spec

| Item | Status | Evidência |
|---|---|---|
| CA-01 (linha "<Agente> está trabalhando…" abaixo da última entrada, três pontos) | ✅ | `SessionConversation.tsx:52` renderiza `AgentWorkingNotice` logo depois de `ConversationScroll`; `AgentWorkingNotice.tsx:3,9` com três pontos; texto em `sessionCopy.ts:71-73` reaproveitando `assistantLabelFor`. Testes `SessionConversationWorking.test.tsx:19` (posição depois da lista via `compareDocumentPosition`) e `:27` (Codex) |
| CA-02 (não aparece nos outros sete status) | ✅ | Condição `status === RUNNING_STATUS` (`SessionConversation.tsx:33,52`); `it.each` com os sete status em `SessionConversationWorking.test.tsx:10,32` |
| CA-03 (segue o status do polling sem recarregar) | ✅ | Usa `timeline.status ?? session.status` (`SessionConversation.tsx:39`); teste `SessionConversationPolling.test.tsx:45` running → waiting → running. Contraexemplo verificado: `sessionOf` vem com `status: "running"` (`test/execution.ts:12`), então uma versão que lesse o status da prop falharia na etapa `waiting` |
| CA-04 (todo chat `flow_dev`, qualquer etapa, Claude ou Codex; terminal externo não) | ✅ | O aviso vive em `SessionConversation`, que só é montado para `runtime === "flow_dev"` (`SessionDialogPanel.tsx:35`), sem filtro por finalidade. Teste `SessionDialogPanelSwitch.test.tsx:34` com runtime `terminal` em `running` |
| CA-05 (operadora e leitura veem; sem ação) | ✅ | A condição não depende de `canControl`; teste `SessionConversationWorking.test.tsx:37` em leitura confere o aviso sem campo e sem nenhum botão |
| CA-06 (`role="status"`, pontos `aria-hidden`, `motion-safe:`) | ✅ (com M-2) | `AgentWorkingNotice.tsx:8,9,11`; keyframe `node-pulse` existe em `globals.css:235`. Teste `SessionConversationWorking.test.tsx:44`. O anúncio depende de a região já existir antes do texto; ver M-2 |
| CA-07 (topo, campo, Interromper/Encerrar e cartões não mudam) | ✅ | Diff de `SessionConversation.tsx` só acrescenta o import, a constante e a linha 52; nenhuma asserção removida nos testes; suíte de `assigned-work` (inclui SessionConversation, SessionControls e SessionConnection) passou sem mudança |
| Testes previstos | ✅ | Os casos de `SessionConversation.test.tsx` foram para o arquivo novo `SessionConversationWorking.test.tsx` (o original já tem 71 linhas); conteúdo equivalente ao previsto |
| Fora de escopo: ação atual, aviso em `opening`/`asking`, terminal externo, Issue Author | ✅ | Nada disso foi acrescentado |
| Fora de escopo: backend, contrato tRPC, banco, intervalo de polling | ✅ para este trabalho (ver M-1) | Nenhuma mudança de frontend toca contrato ou polling. As mudanças de `packages/api` na árvore pertencem a outro trabalho |

## Regras do projeto

| Regra (fonte) | Status | Evidência |
|---|---|---|
| Sem comentários (`code-standards.md`, "Comments") | ✅ | Nenhum comentário acrescentado |
| Máx. 100 linhas por arquivo (`code-standards.md`, "File Size") | ✅ | `SessionConversation.tsx` 58, `sessionCopy.ts` 89, `AgentWorkingNotice.tsx` 14 |
| Funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco internas | ✅ | |
| Sem strings mágicas (`code-standards.md`, "Magic Numbers and Strings") | ✅ | `RUNNING_STATUS`, `DOT_DELAYS`, texto em `sessionCopy.ts` |
| Posicionamento (`nextjs-folder-structure`) | ✅ | Componente na pasta `components/` da feature, texto no módulo de copy da feature |
| Verificação proporcional (`AGENTS.md`, "Verificação") | ✅ | Testes da feature, typecheck e lint do pacote alterado |

## Achados

### M-1 (Menor) — A árvore de trabalho mistura mudanças de outro trabalho
- **Onde:** `packages/api/src/infra/sessionWorkerComposition.ts:8-9,39` ("`new DirectExecutionFinishStep(...)`"), os arquivos novos `directExecutionFinishDao.ts`, `directExecutionFinishStep.ts`, `drizzleDirectExecutionFinishDao.ts`, `test/direct-execution-finish.test.ts`, e `docs/specs/sessoes-moldes-e-execucao-do-plano/spec.md:204`; também `apps/web/.impeccable/hook.cache.json` e `.playwright-mcp/`.
- **Contra:** critérios, "Fora do escopo" ("Mudanças em backend, contrato tRPC, banco ou no intervalo de polling").
- **Problema:** essas mudanças implementam outra regra (encerrar sozinha a sessão de execução direta depois de os critérios serem aprovados, e a alteração de "não muda" da spec da Issue #11). A evidência indica que não vieram desta implementação: o `spec.md` foi alterado às 17:56, antes de os critérios existirem (19:31); os arquivos de backend surgiram às 19:41–19:42, depois dos arquivos da Issue #24 (19:31–19:32), em outro pacote; `.playwright-mcp/` é de 2026-11-25. Como a Issue #24 roda direto na `main`, sem worktree, uma publicação que commite "tudo que está pendente" levaria essa regra de backend para o PR da Issue #24 sem revisão.
- **Correção esperada:** não apagar nem editar esses arquivos (podem ser trabalho em andamento de outra sessão). Na publicação da Issue #24, commitar só os seis arquivos do aviso (lista no lote 2).

### M-2 (Menor) — A região `role="status"` é montada junto com o texto
- **Onde:** `SessionConversation.tsx:52` ("`status === RUNNING_STATUS && <AgentWorkingNotice …/>`") e `AgentWorkingNotice.tsx:11` ("`<p role="status">`").
- **Contra:** CA-06 ("é anunciado aos leitores de tela").
- **Problema:** a região viva só passa a existir no mesmo render em que recebe o texto. Vários leitores de tela só anunciam mudanças em regiões vivas que já estavam no DOM, então a passagem para `running` pode não ser anunciada. É o mesmo padrão de outros avisos da feature (`ClaimOutcome.tsx:8`, `ArtifactViewer.tsx:23`), por isso fica como menor.
- **Correção esperada:** manter um contêiner `role="status"` sempre montado enquanto a conversa estiver carregada e trocar só o conteúdo (texto e pontos quando `running`, vazio nos demais). O comportamento visual e os testes de CA-01 a CA-06 continuam iguais; acrescentar uma asserção de que a região existe (vazia) num status que não é `running` e recebe o texto quando o polling muda para `running`.

## Atualizações de spec a discutir
- Os critérios citam `SessionConversation.test.tsx` como lugar dos testes. Eles foram para `SessionConversationWorking.test.tsx`, o que mantém o arquivo original pequeno. Vale atualizar a referência em "Testes previstos" se o documento for mantido.

## Divergências entre o relatório do implementador e a evidência
- Nenhuma. Não há `_tasks.md` nem registro de execução para conferir; a avaliação veio do código e dos comandos acima.

## Prompt de correção

Lotes em ordem de execução. Cada lote pode ir para uma sessão e um modelo diferentes; lidos de cima para baixo, formam um único prompt.

| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |
|---|---|---|---|---|---|
| 1 | frontend | low | M-2 | — | — |
| 2 | chore | low | M-1 | — | 1 |

### Lote 1 — Região de status sempre montada · frontend · low

> Leia `docs/specs/aviso-agente-trabalhando/reviews/review-001.md` (achado M-2) e `.claude/rules/code-standards.md`.
> 1. **M-2** — `apps/web/src/features/issues/assigned-work/components/SessionConversation.tsx` e `AgentWorkingNotice.tsx`: deixe um `role="status"` sempre montado quando `timeline.loaded && !timeline.failed`, com o texto "<Agente> está trabalhando…" e os três pontos `aria-hidden` (com `motion-safe:`) só quando o status for `running` (CA-01, CA-06). Nenhum botão. Em `SessionConversationWorking.test.tsx` ou `SessionConversationPolling.test.tsx`, acrescente um caso em que o polling vai de `waiting` para `running` e a mesma região passa de vazia a "Claude está trabalhando…".
>
> Restrições: sem comentários; arquivos ≤ 100 linhas; funções ≤ 30 linhas; não altere backend, contrato, polling, o status do topo, o campo, os controles nem os cartões (CA-07). Cuidado com testes existentes que usam `getByRole("status")` (ex.: `SessionConversationPolling.test.tsx:41`): uma região vazia a mais pode quebrar essa consulta; ajuste a consulta para o texto esperado em vez de remover a asserção.
> Ao terminar, rode e mostre a saída de: `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work` e `pnpm --dir apps/web typecheck`.

### Lote 2 — Publicar só o que é da Issue #24 · chore · low

> Depois do lote 1. Não edite nem apague nada de `packages/api`, de `docs/specs/sessoes-moldes-e-execucao-do-plano/`, `apps/web/.impeccable/hook.cache.json` nem `.playwright-mcp/` (achado M-1: são de outro trabalho). Ao publicar a Issue #24, inclua só:
> `apps/web/src/features/issues/assigned-work/components/AgentWorkingNotice.tsx`, `components/SessionConversation.tsx`, `components/SessionConversationWorking.test.tsx`, `components/SessionConversationPolling.test.tsx`, `components/SessionDialogPanelSwitch.test.tsx`, `sessionCopy.ts` e `docs/specs/aviso-agente-trabalhando/`.
> Antes do commit, confira com `git diff --cached --stat` que nenhum outro caminho entrou.
