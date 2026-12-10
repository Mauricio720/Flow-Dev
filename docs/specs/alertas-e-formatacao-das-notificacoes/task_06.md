---
status: completed
title: Seção "Alertas no navegador" e jornada e2e
type: frontend
complexity: medium
---

# Task 06: Seção "Alertas no navegador" e jornada e2e

## Visão geral
Acrescenta à página Notificações a seção "Alertas no navegador", com os interruptores "Tocar som" e "Destacar a aba" salvos na conta e o estado da permissão do navegador, e prova a ligação ponta a ponta com uma jornada Playwright. Fecha com a linha de Histórico na spec multicanal.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-011: seção "Alertas no navegador" com "Tocar som" e "Destacar a aba", ligados por padrão.
- REQ-012: mudar um interruptor chama `updateAlerts` e mantém a escolha após recarregar.
- REQ-013: com a coluna App desligada, os dois aparecem desabilitados com o motivo "Ligue a coluna App para receber alertas".
- REQ-014: estado da permissão: botão "Permitir notificações do navegador" (`default`); "Notificações do navegador permitidas" (`granted`); "O navegador bloqueou as notificações deste site. Libere nas configurações do navegador." (`denied`); "Este navegador não mostra notificações do sistema" (sem `Notification` ou sem contexto seguro, B-04).
- REQ-015: o botão pede a permissão (`Notification.requestPermission()`) e atualiza o estado mostrado.
- NFR-04: cada interruptor com rótulo próprio (acessível por `getByRole("switch", { name })`).
- §24: linha no Histórico de `docs/specs/notificacoes-multicanal/spec.md` registrando que a notificação nativa com aba aberta substitui o item "Notificação push do navegador" do §4 (push com navegador fechado continua fora).

## Interfaces
- **Consome:** `notifications.settings.get` com `alerts: { sound, highlight }` e `notifications.settings.updateAlerts` (task 04); estado da coluna App já carregado na página.
- **Produz:** `NotificationAlertsSection` em `apps/web/src/features/notifications/components/NotificationAlertsSection.tsx`; textos em `apps/web/src/features/notifications/notificationsCopy.ts`.

## Mini-tarefas

- [x] **06.1 — Componente da seção, textos e estado da permissão**
  - **Arquivos:** `apps/web/src/features/notifications/components/NotificationAlertsSection.tsx` (criar), `apps/web/src/features/notifications/components/NotificationAlertsSection.test.tsx` (criar), `apps/web/src/features/notifications/hooks/useBrowserNotificationPermission.ts` (criar), `apps/web/src/features/notifications/notificationsCopy.ts`
  - **Testes:** V-10a, V-10b, V-10c, V-10d, V-10e
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications/components/NotificationAlertsSection.test.tsx` passa
- [x] **06.2 — Seção ligada à página e à API**
  - **Arquivos:** `apps/web/src/features/notifications/components/NotificationsPage.tsx`, `apps/web/src/features/notifications/components/NotificationsPage.test.tsx`, `apps/web/src/features/notifications/hooks/useNotificationSettings.ts`, `apps/web/src/features/notifications/notificationsClient.ts`, `apps/web/src/features/notifications/types.ts`, `apps/web/src/features/notifications/server/loadNotificationSettings.ts` (se o carregamento no servidor precisar do campo)
  - **Testes:** V-10f
  - **Pronto quando:** `pnpm --dir apps/web exec vitest run src/features/notifications/components/NotificationsPage.test.tsx` passa; `pnpm --dir apps/web typecheck` sem erros
- [x] **06.3 — Jornada e2e e Histórico da spec multicanal**
  - **Arquivos:** `apps/web/e2e/notifications.spec.ts`, `docs/specs/notificacoes-multicanal/spec.md` (só a seção Histórico)
  - **Testes:** V-11a, V-11b
  - **Pronto quando:** `pnpm --dir apps/web e2e:prepare` (a 0068 precisa estar no banco de e2e) e `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` verdes, sem `test.fixme` nem spec pulado; `pnpm --dir apps/web test` e `pnpm --dir apps/web lint` verdes uma vez ao final
  - **Nota:** leia a skill `e2e-environment` antes; use `context.grantPermissions(["notifications"])` e localizadores por papel/rótulo (`.claude/rules/e2e-testing.md`). Som e foco de abas não entram no e2e (§22).

## Detalhes de implementação
Espelhe `NotificationTelegramSection.tsx` e `NotificationChannelGrid.tsx` (seção com estado + mutação) e seus testes. O estado de permissão é lido de `Notification.permission` no cliente, depois da montagem (evite divergência de hidratação). Skill: `nextjs-folder-structure`.

### Arquivos relevantes
- `apps/web/src/features/notifications/components/NotificationsPage.tsx` e `NotificationsPage.test.tsx`: composição da página.
- `apps/web/src/features/notifications/channelColumn.ts`: como a coluna App é lida.
- `apps/web/e2e/notifications.spec.ts`: jornada V-14 existente, modelo de seed e login.

### Arquivos afetados
- Os listados nas mini-tarefas.

### Decisões relacionadas
- DEC-04: preferências salvas na conta.

## Premissas
Nenhuma.

## Testes atribuídos
- [x] V-10a: `alerts = { sound: true, highlight: true }`, App ligado → seção "Alertas no navegador" com os switches "Tocar som" e "Destacar a aba" marcados e habilitados (US-02 cen. 1) · componente
- [x] V-10b: `Notification.permission = "default"` → botão "Permitir notificações do navegador"; clique com `requestPermission` resolvendo `"granted"` → texto "Notificações do navegador permitidas" (US-02 cen. 3, REQ-015) · componente + dublê de `Notification`
- [x] V-10c: `"denied"` → "O navegador bloqueou as notificações deste site. Libere nas configurações do navegador." e nenhum botão de permissão (US-02 cen. 4) · idem
- [x] V-10d: sem `Notification` no `window` (ou `isSecureContext` falso) → "Este navegador não mostra notificações do sistema" (B-04) · idem
- [x] V-10e: App desligado → os dois switches desabilitados e o texto "Ligue a coluna App para receber alertas" (REQ-013) · componente
- [x] V-10f: na página, desligar "Tocar som" → `updateAlerts` chamado com `{ sound: false }` e o switch fica desmarcado; falha da mutação → switch volta ao estado anterior com a mensagem de erro padrão da página · página + tRPC mockado
- [x] V-11a: pessoa logada desliga "Tocar som", recarrega → "Tocar som" continua desligado e "Destacar a aba" ligado (US-02 ponta a ponta) · UI + API + banco de e2e
- [x] V-11b: com `grantPermissions(["notifications"])` → a seção mostra "Notificações do navegador permitidas" · UI no Chromium

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; o spec e2e roda (não pula) e passa.
- Linha no Histórico da spec `notificacoes-multicanal` adicionada.
- Typecheck e lint de `apps/web` sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução

- Início: nenhuma execução anterior registrada nem código desta tarefa no worktree; status `in_progress`.
- 06.1: `pnpm --dir apps/web exec vitest run src/features/notifications/components/NotificationAlertsSection.test.tsx` — passou (6 testes). A seção recebe props explícitas; o estado da permissão é lido com `useSyncExternalStore` (servidor = `null`, sem divergência de hidratação).
- 06.2: `pnpm --dir apps/web exec vitest run src/features/notifications/components/NotificationsPage` — passou (`NotificationsPage.test.tsx` e `NotificationsPage.alerts.test.tsx`); `pnpm --dir apps/web typecheck` e `lint` sem erros.
- Desvios 06.2: V-10f em `NotificationsPage.alerts.test.tsx` (o teste existente já passa de 100 linhas); fora da lista, `useNotificationActions.ts` ganhou o escopo `alerts` e `src/test/setup.ts` o mock de `updateAlerts`. `loadNotificationSettings.ts` não precisou mudar.
- 06.3: `pnpm --dir apps/web e2e:prepare` — banco `flow_dev_e2e` recriado e migrado; `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` — 3 passed, 0 failed, 0 skipped, sem `test.fixme` (V-14, V-11a, V-11b). `pnpm --dir apps/web test` — 216 arquivos, 1.191 testes passaram; `lint` e `typecheck` sem erros. Linha de Histórico adicionada à spec multicanal.
- Falhas no caminho:
  - V-11b: o `chrome-headless-shell` responde `Notification.permission = "denied"` mesmo com a permissão concedida (conferido com uma sonda); o spec usa `test.use({ channel: "chromium" })`.
  - V-14 e V-11a estouraram 5 s em duas execuções, com compilação fria e carga média da máquina entre 16 e 20. `/settings/notifications` entrou em `e2e/warmUpServer.ts` (arquivo fora da lista); nenhum timeout nem número de workers mudou.
  - V-12e (`NotificationChannelGrid.test.tsx`, fora da lista) contava os interruptores da página inteira; a contagem de 12 ficou restrita à região "Quais avisos receber".
