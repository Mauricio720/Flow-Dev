---
status: completed
title: Alertas no navegador
type: frontend
complexity: high
---

# Task 05: Alertas no navegador

## Visão geral
Faz o sino consultar também com a aba oculta e cria o hook `useNotificationAlerts`: detecta o item novo pela marca "já alertado" no `localStorage`, toca o som e mostra a notificação nativa uma única vez entre as abas (Web Locks), destaca título e favicon em cada aba sem foco e trata o clique na notificação. Entrega a US-01.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-001: alertar quando o `latest` for mais novo que a marca do navegador; itens anteriores à marca nunca alertam (§7).
- REQ-002: consultar `unreadCount` a cada 15 s com a aba visível ou oculta; §9: as outras telas continuam parando com a aba oculta.
- REQ-003: com `alerts.sound`, tocar o som, com ou sem foco; B-03: som bloqueado não gera erro na tela.
- REQ-004: com `alerts.highlight` e a aba sem foco, alternar a cada 1 s entre "(N) Nova notificação" e o título original e trocar o favicon pelo de selo; "(N)" usa o contador mais recente.
- REQ-005: ao ganhar foco (`focus` ou `visibilitychange` visível), restaurar título e favicon.
- REQ-006: com destaque ligado, sem foco e permissão concedida, notificação nativa com título "Flow Dev · #N Título da Issue", texto = assunto, `tag = latest.id`; nunca o texto do agente (NFR-03).
- REQ-007: clique na nativa → `window.focus()`, `markRead(latest.id)`, `router.push(latest.workPath)`, fechar a notificação.
- REQ-008/B-01: som e nativa uma vez por item entre abas; destaque em todas as abas sem foco (evento `storage`).
- REQ-009: sem marca, gravar `latest.createdAt` e não alertar.
- REQ-010: vários itens novos numa consulta → um alerta, com a nativa do mais novo.
- B-02: se o contador já não inclui o item, não alerta; se já alertou, o destaque fica até o foco (§7).
- B-06: consulta com falha = sem novidade. B-09: sessão expirada para de alertar (fluxo atual de sessão expirada).
- B-10: desligar "Destacar a aba" não desfaz o destaque ativo; os próximos itens não destacam.
- `alerts.appEnabled` falso ou `latest` nulo → nada acontece (§16 passo 2).
- NFR-04: som de no máximo 1 s (dois tons, cerca de 0,4 s, DEC-03); título a 1 Hz.

## Interfaces
- **Consome:** `notifications.inbox.unreadCount` → `{ count, latest, alerts }` e `notifications.inbox.markRead` (task 04).
- **Produz:**
  - `usePolling(poll, intervalMs, options?: { whenHidden?: boolean })` em `apps/web/src/hooks/usePolling.ts`.
  - `useNotificationAlerts(input: { unread: number; latest: UnreadLatest | null; alerts: UnreadAlerts })` em `apps/web/src/features/notifications/hooks/useNotificationAlerts.ts`.
  - Chave `flow-dev:notifications:alerted-at:<userId>` no `localStorage` e lock `"flow-dev-notification-alert"`.

## Mini-tarefas

- [x] **05.1 — `usePolling` com `whenHidden`; contador com `latest` e `alerts`**
  - **Arquivos:** `apps/web/src/hooks/usePolling.ts`, `apps/web/src/hooks/usePolling.test.ts` (criar), `apps/web/src/features/notifications/hooks/useUnreadCount.ts`, `apps/web/src/features/notifications/types.ts`, `apps/web/src/features/notifications/components/NotificationBell.test.tsx`
  - **Testes:** V-09a, V-09b
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/hooks/usePolling.test.ts src/features/notifications/components/NotificationBell.test.tsx` passa
- [x] **05.2 — Peças do alerta: som, destaque de título/favicon e notificação nativa**
  - **Arquivos:** `apps/web/src/features/notifications/alerts/alertSound.ts`, `apps/web/src/features/notifications/alerts/tabHighlight.ts`, `apps/web/src/features/notifications/alerts/badgeFavicon.ts`, `apps/web/src/features/notifications/alerts/nativeNotification.ts` (criar), `apps/web/src/features/notifications/alerts/tabHighlight.test.ts`, `apps/web/src/features/notifications/alerts/alertSound.test.ts` (criar)
  - **Testes:** V-06i, V-06j
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications/alerts` passa
  - **Nota:** o favicon com selo é desenhado em `canvas` a partir do favicon atual ou gerado como SVG em `data:` URL; o app não tem pasta `public/` (DEC-03).
- [x] **05.3 — `useNotificationAlerts`: detecção, marca e trava entre abas**
  - **Arquivos:** `apps/web/src/features/notifications/hooks/useNotificationAlerts.ts` (criar), `apps/web/src/features/notifications/alerts/alertedMark.ts` (criar: marca no `localStorage` + lock), `apps/web/src/features/notifications/hooks/useNotificationAlerts.test.tsx` (criar), `apps/web/src/features/notifications/hooks/notificationAlertsTestDoubles.ts` (criar: dublês de `Notification`, `AudioContext`, `navigator.locks` em memória e foco)
  - **Testes:** V-06a, V-06b, V-06c, V-06d, V-06e, V-06f, V-06g, V-06h, V-08a
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications/hooks/useNotificationAlerts.test.tsx` passa
- [x] **05.4 — Restauração no foco, clique na nativa e ligação no `NotificationBell`**
  - **Arquivos:** `apps/web/src/features/notifications/hooks/useNotificationAlerts.ts`, `apps/web/src/features/notifications/hooks/useNotificationAlertClick.ts` (criar, se o hook passar de 100 linhas), `apps/web/src/features/notifications/hooks/useNotificationAlerts.test.tsx`, `apps/web/src/features/notifications/hooks/useNotificationInbox.ts`, `apps/web/src/features/notifications/components/NotificationBell.tsx`, `apps/web/src/features/notifications/components/NotificationBell.test.tsx`
  - **Testes:** V-07a, V-07b, V-07c, V-07d
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications` passa; `pnpm --dir apps/web typecheck` sem erros; ao final da tarefa, `pnpm --dir apps/web test` verde uma vez

## Detalhes de implementação
Siga o fluxo de §16 passo a passo. "Aba em foco" = `document.visibilityState === "visible" && document.hasFocus()` (§7). O `AudioContext` é criado sob demanda e retomado no primeiro `pointerdown`/`keydown` da página; `resume()`/tocar rejeitado é engolido (B-03). Sem `navigator.locks`, execute a comparação sem a trava (DEC-02). A aba que avança a marca grava no `localStorage`; as outras recebem o evento `storage` e aplicam só o destaque. Relógio falso do Vitest para o pisca de 1 s e o polling de 15 s. Skill: `nextjs-folder-structure` (hooks e helpers dentro de `features/notifications`, `"use client"` só nos hooks).

### Arquivos relevantes
- `apps/web/src/hooks/usePolling.ts`: hoje só consulta com a aba visível.
- `apps/web/src/features/notifications/hooks/useUnreadCount.ts`, `useNotificationInbox.ts`, `useNotificationActions.ts` (`markRead`), `useNotificationSessionExpiry.ts` (B-09).
- `apps/web/src/features/notifications/components/NotificationBell.test.tsx`: padrão de teste com tRPC mockado.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-01 (polling oculto), DEC-02 (Web Locks + `localStorage`), DEC-03 (Web Audio).

## Premissas
- O `userId` da chave vem da sessão já disponível no cliente; se o sino não tiver acesso a ele, use o id que `unreadCount` puder devolver e registre o desvio.

## Testes atribuídos
- [x] V-09a: `usePolling(poll, 15000, { whenHidden: true })` com `visibilityState = "hidden"` e 30 s de relógio falso → `poll` chamado 2 vezes · hook + relógio falso
- [x] V-09b: `usePolling(poll, 15000)` sem a opção, aba oculta, 30 s → `poll` não chamado; ao voltar visível → chamado (§9) · idem
- [x] V-06i: destaque ativo, 3 s de relógio falso → título alterna "(2) Nova notificação" / original a cada 1 s e o `link[rel=icon]` aponta para o favicon com selo; desligar o destaque → título e favicon originais · DOM do jsdom
- [x] V-06j: tocar o som com `AudioContext` cujo `resume` rejeita → nenhuma exceção sai do módulo e nada é escrito na tela; duração programada ≤ 1 s (NFR-04) · dublê de `AudioContext`
- [x] V-06a: primeira consulta com `latest` e sem marca → marca = `latest.createdAt`, sem som, sem nativa, sem destaque (REQ-009) · hook + dublês
- [x] V-06b: aba sem foco, permissão concedida, item novo do #41 "Exportar relatório" com assunto "o agente fez uma pergunta" → 1 som, título piscando "(1) Nova notificação", favicon com selo, `Notification("Flow Dev · #41 Exportar relatório", { body: "o agente fez uma pergunta", tag: <id> })` (US-01 cen. 1) · idem
- [x] V-06c: aba em foco, item novo → 1 som; título, favicon e nativa inalterados (US-01 cen. 3) · idem
- [x] V-06d: dois itens novos na mesma consulta → 1 som e 1 nativa, com o título do mais novo (REQ-010) · idem
- [x] V-06e: permissão `denied` → som e destaque acontecem, nenhuma nativa (US-02 cen. 4) · idem
- [x] V-06f: `sound: false` → sem som, destaque e nativa normais (US-02 cen. 2); `appEnabled: false` ou `latest: null` → nada acontece · idem
- [x] V-06g: consulta rejeitada (rede) → nenhum alerta, marca intacta; a consulta seguinte com item novo alerta normalmente (B-06); sessão expirada → nenhum alerta (B-09) · idem
- [x] V-06h: item já incluído na marca, ou contador que já não inclui o item → nenhum alerta (B-02, §7) · idem
- [x] V-08a: duas instâncias do hook (duas "abas") sem foco, mesmo `localStorage` e lock em memória, veem o mesmo item novo → 1 som, 1 nativa e destaque ativo nas duas (US-01 cen. 4, B-01) · duas instâncias + lock em memória + evento `storage`
- [x] V-07a: destaque ativo, evento `focus` (ou `visibilitychange` para visível) → título e favicon originais (REQ-005) · hook + dublês
- [x] V-07b: clique na nativa → `window.focus` chamado, `markRead` com `latest.id`, `router.push(latest.workPath)`, `close()` da notificação (US-01 cen. 2) · hook + dublês
- [x] V-07c: destaque ativo e `highlight` passa a `false` → destaque continua até o foco; próximo item novo não destaca (B-10) · hook + dublês
- [x] V-07d: `NotificationBell` renderizado com `unreadCount` retornando item novo → contador do sino sobe e o hook de alertas recebe `latest` e `alerts` (ligação) · componente + tRPC mockado

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando.
- `pnpm --dir apps/web test` verde uma vez, ao final.
- Typecheck e lint de `apps/web` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução

- Início: nenhuma execução anterior registrada nem código desta tarefa no worktree; status `in_progress`.
- 05.1: `pnpm --dir apps/web exec vitest run src/hooks/usePolling.test.ts src/features/notifications/components/NotificationBell.test.tsx` — passou (10 testes), com V-09a, V-09b e a consulta do sino com a aba oculta.
- 05.2: `pnpm --dir apps/web exec vitest run src/features/notifications/alerts` — passou (6 testes). Decisões locais: favicon com selo gerado como SVG em `data:` URL; o som não toca (nem fica na fila) se o navegador mantiver o `AudioContext` suspenso por mais de 200 ms.
- 05.3: `pnpm --dir apps/web exec vitest run src/features/notifications/hooks/useNotificationAlerts.test.tsx` e os demais testes de `hooks/` — passaram (14 testes); `pnpm --dir apps/web typecheck` sem erros. V-08a falha sem o ouvinte do evento `storage` (verificado por mutação).
- Desvios 05.3:
  - Sem item não lido e sem marca, o hook grava a marca mínima (época). Sem isso, o primeiro item de um navegador sem não lidos nunca alertaria (REQ-001/REQ-009); há teste para o caso.
  - O hook aceita `refresh` opcional: a aba que recebe o evento `storage` atualiza o contador para o "(N)" não ficar velho.
  - `userId` vem de `authClient.getSession()` (`useSessionUserId`), já disponível no cliente.
  - Arquivos além dos listados, pelo limite de 100 linhas: `alerts/tabFocus.ts`, `hooks/useSessionUserId.ts`, `useTabAlertDevices.ts`, `useRemoteAlert.ts`, `notificationBrowserTestDoubles.ts`, `useNotificationAlerts.limits.test.tsx` e `.tabs.test.tsx`.
- 05.4: `pnpm --dir apps/web exec vitest run src/features/notifications` — passou (14 arquivos, 65 testes); `pnpm --dir apps/web typecheck` e `lint` sem erros; `pnpm --dir apps/web test` — 214 arquivos, 1.183 testes passaram.
- Desvios 05.4: a ligação ficou em `useNotificationInbox` (o `NotificationBell.tsx` não mudou); V-07d está em `NotificationBell.alerts.test.tsx` e V-07a–c em `useNotificationAlerts.focus.test.tsx`, pelo limite de 100 linhas.
- Correção no caminho: a primeira execução da suíte falhou em 3 testes de `ProjectShell` porque uma resposta vazia de `unreadCount` passava a ser gravada no estado; o contador voltou a desestruturar a resposta e ignorá-la, como antes.
