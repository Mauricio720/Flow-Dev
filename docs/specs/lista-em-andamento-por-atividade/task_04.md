---
status: completed
title: Atualização periódica da lista
type: frontend
complexity: medium
---

# Task 04: Atualização periódica da lista

## Visão geral
A lista "Em andamento" passa a buscar de novo os itens exibidos a cada 15 s e ao voltar o foco, só com a aba visível, sem apagar a lista quando uma busca periódica falha. O reducer ganha uma ação de recarga silenciosa e mantém a deduplicação entre páginas. Não depende dos campos novos da API: pode rodar em paralelo com a task 01.

<critical>
- Leia as skills aplicáveis antes de implementar: `layered-backend`/`trpc-nextjs` no backend; `nextjs-folder-structure`/`trpc-nextjs` no web; sempre `.agents/skills/software-testing/SKILL.md`. No web leia PRODUCT.md, DESIGN.md e o guia Next.js local pertinente.
- LEIA a spec (`docs/specs/lista-em-andamento-por-atividade/spec.md`) e as regras do projeto (AGENTS.md/CLAUDE.md, `apps/web/AGENTS.md`, `.agents/rules/code-standards.md`) antes de começar. Leia as skills `nextjs-folder-structure`, `trpc-nextjs` (consumo no cliente) e `software-testing`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill de testes do projeto (`software-testing`). Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-005: SE um item já exibido aparecer de novo numa página seguinte porque mudou de posição, ENTÃO a lista DEVE exibi-lo uma única vez. (spec §6)
- REQ-011: ENQUANTO a aba estiver visível, a lista DEVE buscar de novo os itens exibidos a cada 15 s e ao voltar o foco para a janela. (spec §6)
- REQ-012: SE uma busca periódica falhar, ENTÃO a lista DEVE manter os itens exibidos sem mostrar erro. O erro só aparece quando a pessoa troca o filtro ou carrega mais. (spec §6)
- RN-04: intervalo de 15 s; a busca periódica pede a mesma quantidade de itens que está na tela, até 50; nada com a aba oculta. (spec §7)
- B-02, B-05, B-06, B-07 (spec §8).
- Não muda (spec §9): mensagens de lista vazia e de falha iguais às de hoje; trocar filtro recarrega do início.

## Interfaces
- **Consome:** `usePolling(poll, intervalMs)` de `apps/web/src/hooks/usePolling.ts` (já checa `document.visibilityState` e escuta `focus`, `online`, `visibilitychange`); `trpc.assignedIssues.active.query({ projectId, filter, cursor?, limit? })` (`limit` de 1 a 50, padrão 20); `activeReducer`, `initialActiveState`, `ActiveState`, `ActiveAction` (`activeState.ts`).
- **Produz:**
  - Nova ação `{ type: "refreshed"; filter: ActiveFilter; page: ActivePage }` em `ActiveAction`: substitui os itens (deduplicados) e o `nextCursor` só se `filter` for o atual; não mexe em `busy` nem em `failure`.
  - `useActiveWork(projectId, initial)` com o mesmo retorno de hoje (`ActiveWorkList`), agora com polling interno.
  - Constantes `ACTIVE_POLL_INTERVAL_MS = 15_000`, `MAX_REFRESH_LIMIT = 50` e `DEFAULT_PAGE_SIZE = 20`.

## Mini-tarefas

- [x] **04.1 — Recarga silenciosa e deduplicação no reducer**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/activeState.ts`, `activeState.test.ts` (criar, na mesma pasta).
  - **Testes:** V-09a, V-09b
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/activeState.test.ts` passa.
- [x] **04.2 — Polling visível de 15 s, foco e limite da recarga**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/useActiveWork.ts`, `hooks/useActiveWork.test.tsx` (criar), `activeRefresh.ts` (criar na feature se necessário para respeitar os limites de tamanho).
  - **Testes:** V-08a, V-08b, V-08c, V-08d
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/hooks/useActiveWork.test.tsx` passa; `rtk pnpm --dir apps/web typecheck` sem erros.
  - **Nota:** use `usePolling` real, relógio falso, respostas controladas de tRPC e `visibilityState` controlado. A lista vazia pede a página padrão de 20, nunca `limit: 0`.
- [x] **04.3 — Falha silenciosa e prioridade da ação da pessoa**
  - **Arquivos:** `apps/web/src/features/issues/assigned-work/hooks/useActiveWork.ts`, `hooks/useActiveWork.test.tsx`, `activeRefresh.ts` (se criado); `components/ActiveWorkPolling.test.tsx` (criar na feature para provar o erro explícito pelo DOM).
  - **Testes:** V-08e, V-08f, V-08g, V-12c
  - **Pronto quando:** `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/activeState.test.ts src/features/issues/assigned-work/hooks/useActiveWork.test.tsx src/features/issues/assigned-work/components/ActiveWorkPolling.test.tsx` passa; `rtk pnpm --dir apps/web typecheck` sem erros.
  - **Nota:** `latest` invalida respostas antigas; o polling não deve iniciar enquanto uma busca explícita estiver em voo. Não despeje um erro periódico na ação `failed`.

## Detalhes de implementação
- `useActiveWork` hoje (`hooks/useActiveWork.ts`) só busca em `select` e `loadMore`, com o contador `latest` para descartar respostas antigas. Acrescente `refresh` silencioso ligado a `usePolling(refresh, ACTIVE_POLL_INTERVAL_MS)`.
- O `refresh` que já existe no retorno (`refresh: () => load(state.filter)`) é usado por quem? Confira com `rg` antes de mudar o comportamento dele; se houver consumidor, mantenha-o e crie o silencioso com outro nome.
- B-06: com 60 itens na tela, a recarga pede 50 e devolve um `nextCursor` não nulo; "Carregar mais" continua aparecendo porque `ActiveWork.tsx` olha `active.nextCursor`. Os itens além do 50º somem até a pessoa carregar mais de novo; isso é o comportamento da spec (RN-04).
- B-07: a troca de filtro incrementa `latest`, então uma recarga anterior em voo é descartada; e `refreshed` com filtro diferente do atual é ignorado no reducer.

### Arquivos relevantes
- `apps/web/src/hooks/usePolling.ts`: polling compartilhado (não alterar).
- `apps/web/src/features/issues/assigned-work/components/ActiveWork.tsx`: consumidor do hook; mensagens de vazio e falha (não alterar).
- `apps/web/src/features/issues/assigned-work/sessionPolling.ts` e `hooks/useReviewStage.ts`: exemplos de polling no mesmo módulo.

### Arquivos afetados
- `activeState.ts`, `hooks/useActiveWork.ts`, `activeRefresh.ts` (se criado), testes novos.

### Decisões relacionadas
- DEC-03 (spec §17): a deduplicação (`uniqueByTask`) e o polling cobrem o item que muda de posição entre páginas.

## Premissas
- P-01: com mais de 50 itens, a recarga substitui pelos 50 primeiros e usa o novo cursor; o restante volta por "Carregar mais", conforme §16.
- P-02: com zero itens, a recarga usa a página padrão de 20 (limite mínimo é 1), sem mostrar erro periódico.

## Testes atribuídos
- [x] V-09a: itens [A, B], página adicional [B, C] após mudança de posição → [A, B, C], sem duplicar B · reducer real, sem dublês.
- [x] V-09b: recarga válida [B, A] com novo cursor → substitui lista e cursor, preserva busy/failure; recarga de filtro obsoleto → ignora; item antes pulado volta pela recarga · reducer real.
- [x] V-08a: 3 itens, aba visível → antes de 15 s nenhuma consulta; aos 15 s consulta sem cursor e com limit 3 substitui ordem e progresso · hook + usePolling real, relógio falso, tRPC dublado.
- [x] V-08b: aba oculta por 45 s → nenhuma consulta; tornar visível e disparar visibilitychange → consulta · mesma fronteira.
- [x] V-08c: foco na janela com aba visível → busca imediata, sem aguardar o intervalo; foco oculto não busca · mesma fronteira.
- [x] V-08d: 60 itens carregados → recarga pede limit 50, substitui pelos 50 primeiros e deixa novo nextCursor; "Carregar mais" busca os seguintes pelo novo cursor · hook e reducer reais, tRPC dublado.
- [x] V-08e: rejeição da consulta periódica com [A, B] na tela → [A, B] e cursor preservados, sem alerta nem failure novo; próxima consulta pode recuperar · hook real.
- [x] V-08f: recarga mine em voo, selecionar shared, resposta shared chega primeiro → shared permanece mesmo quando mine chega depois · promises controladas no hook.
- [x] V-08g: troca de filtro ou carregar mais em voo quando vence o intervalo → não inicia polling que descarte a ação explícita; erro dessas ações → mensagem atual de falha visível · hook + ActiveWork no DOM.
- [x] V-12c: lista vazia → mensagem atual preservada; recarga pede limit 20, falha não mostra alerta; resposta posterior com item passa a exibi-lo · hook + DOM.

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- Com a aba visível, a lista recarrega a cada 15 s e ao voltar o foco; com a aba oculta, não busca; falha periódica não apaga a lista nem mostra erro.
- `rtk pnpm --dir apps/web typecheck`, `rtk pnpm lint` e `rtk pnpm --dir apps/web test` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução

### 04.1 — 2026-11-27
- `activeState.ts`: ação `refreshed` (substitui itens deduplicados e `nextCursor` só no filtro atual; não toca `busy`/`failure`). O reducer foi dividido em `applyLoaded`/`applyRefreshed` para manter as guardas curtas.
- Teste: `activeState.test.ts` (V-09a, V-09b) com o reducer real.
- Pronto quando: `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/activeState.test.ts` → 4 testes passaram.

### 04.2 — 2026-11-27
- `activeRefresh.ts` (criado): `ACTIVE_POLL_INTERVAL_MS = 15_000`, `MAX_REFRESH_LIMIT = 50`, `DEFAULT_PAGE_SIZE = 20` e `refreshLimit(shown)`.
- `useActiveWork.ts`: `refresh` (sem consumidor antes; conferido com grep) virou a recarga silenciosa: sem cursor, `limit = refreshLimit(itens exibidos)`, ligada a `usePolling` real. Não incrementa `latest`; descarta a resposta se uma ação explícita começou depois.
- Teste: `hooks/useActiveWork.test.tsx` (V-08a–d) com `usePolling` real, `setInterval` falso, `setVisibility` e tRPC dublado.
- Pronto quando: `rtk pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/hooks/useActiveWork.test.tsx` → 5 testes passaram; `rtk pnpm --dir apps/web typecheck` → sem erros.

### 04.3 — 2026-11-27
- Sem mudança de código além da 04.2: a recarga ignora busca enquanto `busy` (ação explícita em voo), engole a rejeição sem despachar `failed` e descarta a resposta se `latest` mudou; o reducer ignora `refreshed` de filtro antigo.
- Testes: V-08e e V-08f em `hooks/useActiveWork.test.tsx`; `components/ActiveWorkPolling.test.tsx` (criado) com V-08g (carregar mais e troca de filtro em voo; a falha delas mostra a mensagem atual) e V-12c (lista vazia pede `limit: 20`, falha sem alerta, item novo aparece na recarga seguinte).
- Prova de sensibilidade: removendo a guarda `busy`, os dois V-08g falham; removendo a checagem de `latest`/filtro na recarga, V-08f falha. Código restaurado e conferido com `diff`.
- Pronto quando: `rtk pnpm --dir apps/web exec vitest run …activeState.test.ts …useActiveWork.test.tsx …ActiveWorkPolling.test.tsx` → 3 arquivos, 14 testes passaram; `rtk pnpm --dir apps/web typecheck` → sem erros.

### Fechamento — 2026-11-27
- `rtk pnpm --dir apps/web test` → 130 arquivos, 708 testes passaram.
- `rtk pnpm --dir apps/web typecheck` e `rtk pnpm lint` → sem erros.

