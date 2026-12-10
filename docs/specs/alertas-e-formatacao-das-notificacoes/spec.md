# Spec: Alertas no navegador (som, aba e notificação nativa) e formatação das mensagens do Telegram e do e-mail

> **Status:** Em revisão · **Data:** 2026-12-10 · **Nível:** L3 spec-first (Issue #43)
> **Contexto lido:** Issue #43 e a captura anexada; spec `notificacoes-multicanal` (§4, §6–§7); `apps/web/src/features/notifications/*`, `hooks/usePolling.ts`, `features/issues/assigned-work/markdownRenderers.ts`; `services/notifications/telegramMessage*.ts`, `notificationEmailEvent.ts`, `notificationFanOut.ts`; `services/tasks-set/flatFrontmatter.ts`; `infra/notifications/telegram*.ts`; `e2e/fakeTelegram/`; Bot API (modo HTML).

## Resumo para revisão

- **O que muda:** item novo no sino toca um som; com a aba sem foco, o título pisca, o favicon ganha selo e sai uma notificação nativa (com permissão). Dois interruptores por conta controlam som e destaque. Telegram (avisos e perguntas) e e-mail passam a sair formatados, com o veredito em destaque e sem o frontmatter cru.
- **Por quê:** em outra aba nada avisa (o sino só consulta com a aba visível), e o relatório chega ao Telegram e ao e-mail como Markdown cru.
- **Decisões principais:** DEC-01 polling também oculto, contagem com o item mais novo; DEC-02 um alerta por item entre abas (Web Locks + `localStorage`); DEC-03 som pela Web Audio API; DEC-04 tabela própria de preferências; DEC-05 `marked` na API para o HTML do Telegram e do e-mail; DEC-06 texto guardado cru, formatado no envio, com volta ao texto simples.
- **Riscos principais:** Telegram recusar o HTML (reenvio simples, REQ-021); aba oculta há mais de 5 min consultar só 1 vez por minuto (aceito, NFR-01); autoplay bloquear o som (destaque segue, B-03).
- **Como vamos verificar:** testes puros do conversor e das mensagens; envio contra o Telegram falso; API com Postgres real; hook de alertas com dublês do navegador; uma jornada e2e dos interruptores e da permissão.
- **Pendências:** nenhuma bloqueante.

---

# Parte 1 — Produto

## 1. Contexto e problema

A spec `notificacoes-multicanal` entregou o sino no cabeçalho, com contador atualizado a cada 15 s, e as mensagens por e-mail e Telegram com o texto do agente, cortado em 3.000 caracteres. Ela deixou de fora o aviso flutuante, a atualização instantânea e a notificação do navegador. Hoje:
- quem está em outra aba não percebe nada: o contador só muda quando a aba volta a ficar visível;
- no Telegram, o aviso de uma review junta o assunto, as linhas do frontmatter do relatório (`title:`, `type:`, `complexity:`, `verdict:`, `lotes:`) e o Markdown sem renderização (`#`, `>`, `**`);
- no e-mail em HTML, o relatório vai num único parágrafo e as quebras de linha somem.

## 2. Usuários e papéis

- **Pessoa logada:** recebe os alertas dos itens do próprio sino e controla os próprios interruptores e a permissão do navegador. Não vê nem altera os de outra pessoa.
- **Pessoa operadora:** continua sendo a única destinatária das mensagens de um trabalho (sem mudança).

## 3. Objetivos

1. Perceber, mesmo em outra aba ou com o navegador em segundo plano, que um trabalho precisa de mim, terminou uma etapa ou falhou.
2. Silenciar o som ou o destaque sem perder as notificações.
3. Ler no Telegram e no e-mail um aviso organizado: o que aconteceu, o veredito e o relatório legível.

## 4. Fora de escopo

- **Aviso flutuante (toast) dentro da página:** não foi pedido; a decisão da spec multicanal continua valendo.
- **Push com o navegador fechado (service worker):** a notificação nativa só sai enquanto alguma aba do Flow Dev estiver aberta. O push exige um servidor de push e o registro de cada aparelho.
- **Atualização instantânea (WebSocket ou SSE):** o atraso de até 15 s com a aba visível foi aceito.
- **Escolher o som, o volume ou alertar por grupo:** o alerta segue os grupos da coluna App (REQ-001); os interruptores valem para todos os grupos.
- **Resumir ou omitir o relatório:** foi decidido mantê-lo até 3.000 caracteres, formatado.
- **Mudar o texto do sino:** o sino não mostra o texto do agente.
- **Mensagens de comando do bot** (`/start`, `/parar`, instruções e recusas): continuam em texto simples.

## 5. Histórias de usuário

### US-01 — Ser alertada de um item novo no sino (P1)
Como pessoa logada, quero ouvir um som e ver a aba do Flow Dev chamar atenção quando chega uma notificação, para não deixar um trabalho parado enquanto estou em outra aba.
- **Teste independente:** com o Flow Dev em segundo plano, provocar uma pergunta do agente e ver o som, o título piscando, o selo no favicon e a notificação nativa.
- **Cenários de aceite:**
  1. **Dado** Ana com o Flow Dev aberto numa aba sem foco, interruptores ligados e permissão dada, **quando** o agente do #41 "Exportar relatório" faz uma pergunta, **então** em até 15 s toca o som, o título alterna entre "(1) Nova notificação" e o título original, o favicon ganha o selo e aparece a notificação "Flow Dev · #41 Exportar relatório" com o texto "o agente fez uma pergunta".
  2. **Dado** esse estado, **quando** Ana clica na notificação nativa, **então** a aba ganha foco, abre a tela do #41, o item fica lido e o título e o favicon voltam ao normal.
  3. **Dado** Ana com a aba do Flow Dev em foco, **quando** chega um item novo, **então** toca o som e o contador do sino sobe; o título, o favicon e a notificação nativa não mudam.
  4. **Dado** três abas do Flow Dev abertas, **quando** chega um item novo, **então** o som toca uma vez e sai uma notificação nativa. O título e o favicon mudam em todas as abas sem foco.

### US-02 — Controlar o som e o destaque (P1)
Como pessoa logada, quero ligar e desligar o som e o destaque, para escolher quanto o Flow Dev me interrompe.
- **Cenários de aceite:**
  1. **Dado** Ana sem preferência salva, **quando** abre a página Notificações, **então** vê a seção "Alertas no navegador" com "Tocar som" e "Destacar a aba" ligados.
  2. **Dado** Ana desliga "Tocar som" no notebook, **quando** chega um item novo no outro computador dela, **então** nada toca nos dois, mas o destaque acontece normalmente.
  3. **Dado** a permissão do navegador ainda não pedida, **quando** Ana clica "Permitir notificações do navegador" e aceita, **então** a seção mostra "Notificações do navegador permitidas".
  4. **Dado** Ana bloqueou as notificações do site no navegador, **então** a seção mostra "O navegador bloqueou as notificações deste site. Libere nas configurações do navegador." e o título e o favicon continuam funcionando.

### US-03 — Ler um aviso organizado no Telegram (P1)
Como operadora, quero que o aviso do Telegram mostre o que aconteceu e o relatório formatado, para entender a situação sem abrir o Flow Dev.
- **Cenários de aceite:**
  1. **Dado** a review 002 do #41 termina com ressalvas e o relatório começa com o frontmatter da captura, **quando** a mensagem sai, **então** ela mostra, nesta ordem: "Flow Dev · #41 Adicionar aba…" em negrito, o projeto, "a review terminou com ressalvas" em negrito, a ação, "Veredito: **APROVADO COM RESSALVAS**", o relatório com "Revisão de conformidade 002…" em negrito, a citação como citação e `HEAD` como código. Nenhuma linha `title:`, `type:`, `complexity:` ou `lotes:` aparece, nem os caracteres `#`, `>` ou `**`. No fim vem "Abrir o trabalho: <endereço>".
  2. **Dado** um relatório de 5.000 caracteres, **então** o relatório aparece formatado até o corte e termina em "… continua no Flow Dev".
  3. **Dado** o Telegram recusa a formatação de uma mensagem, **então** a mesma mensagem sai em texto simples, sem frontmatter e sem marcação Markdown, e a entrega conta como enviada.
  4. **Dado** o agente pergunta "Qual formato?" com as opções "CSV" e "XLSX", **então** a mensagem traz o título do trabalho e o cabeçalho da pergunta em negrito, cada opção como "• **CSV** — descrição" e os mesmos botões de hoje.

### US-04 — Ler o relatório formatado no e-mail (P2)
- **Cenários de aceite:**
  1. **Dado** a mesma review do US-03 cen. 1, **quando** o e-mail sai, **então** a versão HTML traz o veredito em destaque e o relatório com títulos, parágrafos, listas e citações; a versão em texto traz "Veredito: APROVADO COM RESSALVAS" e o relatório sem o frontmatter.
  2. **Dado** um relatório com `<script>alert(1)</script>` e um link `javascript:`, **então** o HTML mostra o script como texto e o link sem endereço.

## 6. Requisitos funcionais

**Alertas no navegador**
- **REQ-001** (US-01): QUANDO entrar no sino da pessoa um item criado depois do último item já alertado naquele navegador, o sistema DEVE disparar o alerta daquele item.
- **REQ-002** (US-01): ENQUANTO houver uma aba do Flow Dev aberta com a pessoa logada, o sistema DEVE consultar o contador do sino a cada 15 s, com a aba visível ou oculta.
- **REQ-003** (US-01): QUANDO o alerta for disparado com "Tocar som" ligado, o sistema DEVE tocar o som do alerta, com a aba em foco ou não.
- **REQ-004** (US-01): QUANDO o alerta for disparado com "Destacar a aba" ligado e a aba sem foco, o sistema DEVE alternar o título a cada 1 s entre "(N) Nova notificação" (N = não lidas) e o título original, e mostrar o favicon com selo.
- **REQ-005** (US-01): QUANDO a aba destacada ganhar foco, o sistema DEVE restaurar o título e o favicon originais.
- **REQ-006** (US-01): QUANDO o alerta for disparado com "Destacar a aba" ligado, a aba sem foco e a permissão concedida, o sistema DEVE mostrar uma notificação nativa com o título "Flow Dev · #N Título da Issue" e o texto igual ao assunto do item no sino.
- **REQ-007** (US-01): QUANDO a pessoa clicar na notificação nativa, o sistema DEVE dar foco à aba, marcar o item como lido e abrir a tela do trabalho.
- **REQ-008** (US-01): Com várias abas abertas no mesmo navegador, o sistema DEVE tocar o som e mostrar a notificação nativa uma única vez por item. O título e o favicon DEVEM mudar em todas as abas sem foco.
- **REQ-009** (US-01): QUANDO uma aba abrir pela primeira vez num navegador, o sistema DEVE tomar como já alertados os itens existentes e não alertar nenhum deles.
- **REQ-010** (US-01): QUANDO vários itens novos chegarem na mesma consulta, o sistema DEVE disparar um único alerta, com a notificação nativa do mais novo.

**Interruptores e permissão**
- **REQ-011** (US-02): A página Notificações DEVE mostrar a seção "Alertas no navegador" com os interruptores "Tocar som" e "Destacar a aba", ligados por padrão.
- **REQ-012** (US-02): QUANDO a pessoa mudar um interruptor, o sistema DEVE salvar a escolha na conta e aplicá-la, em até 15 s, a todas as abas abertas da pessoa.
- **REQ-013** (US-02): ENQUANTO a coluna App estiver desligada, os dois interruptores DEVEM aparecer desabilitados com o motivo "Ligue a coluna App para receber alertas".
- **REQ-014** (US-02): A seção DEVE mostrar o estado da permissão do navegador: o botão "Permitir notificações do navegador" se ainda não foi pedida; "Notificações do navegador permitidas"; a mensagem de bloqueio de US-02 cen. 4; ou "Este navegador não mostra notificações do sistema" se não houver suporte.
- **REQ-015** (US-02): QUANDO a pessoa clicar "Permitir notificações do navegador", o sistema DEVE pedir a permissão ao navegador e atualizar o estado mostrado.

**Formatação das mensagens**
- **REQ-016** (US-03, US-04): QUANDO o texto do agente começar com frontmatter, o sistema DEVE retirá-lo da mensagem e, se ele tiver `verdict`, mostrar a linha "Veredito: <valor>" logo depois da ação.
- **REQ-017** (US-03): O aviso do Telegram DEVE seguir esta ordem: título do trabalho em negrito, projeto, assunto em negrito, ação, veredito (se houver), texto do agente formatado, endereço do PR (EV-11), "Abrir o trabalho: <endereço>".
- **REQ-018** (US-03): O sistema DEVE converter o Markdown do texto do agente para a formatação do Telegram: títulos em negrito; negrito, itálico, tachado e código em linha; blocos de código; citações; listas com "•" ou número; links `http`/`https` clicáveis e os demais só como texto; tabelas como bloco de código; imagens pelo texto alternativo; qualquer HTML do agente como texto.
- **REQ-019** (US-03): A mensagem de pergunta do Telegram DEVE trazer o título do trabalho e o cabeçalho da pergunta em negrito, as opções como "• <rótulo em negrito> — <descrição>", a prévia como bloco de código e os avisos de pergunta sigilosa ou longa em itálico, com os mesmos botões de hoje. Ao marcar uma opção numa pergunta de múltipla escolha, a mensagem é reeditada em texto simples, com o mesmo conteúdo e os mesmos botões.
- **REQ-020** (US-03): SE a mensagem formatada passar de 4.096 caracteres visíveis, ENTÃO o sistema DEVE encurtar o texto do agente num fim de bloco e terminar com "… continua no Flow Dev"; nas perguntas, continua valendo a REQ-027 da spec multicanal.
- **REQ-021** (US-03): SE o Telegram recusar a mensagem por erro de formatação, ENTÃO o sistema DEVE reenviá-la uma vez em texto simples, sem frontmatter e sem marcação Markdown, e registrar `telegram_format_fallback` no log.
- **REQ-022** (US-03): QUANDO uma mensagem de pergunta for editada após a resolução, o sistema DEVE mostrar a resposta tal como foi escrita, mesmo que contenha `<`, `>` ou `&`.
- **REQ-023** (US-04): A versão HTML do e-mail DEVE trazer o veredito em destaque e o texto do agente renderizado a partir do Markdown, com o HTML do agente como texto e só links `http`, `https` ou `mailto`; a versão em texto DEVE trazer a linha do veredito e o texto do agente sem o frontmatter.

## 7. Regras de negócio

- **Que itens alertam:** os mesmos que entram no sino. A coluna App e os grupos dela já decidem isso (REQ-004 da spec multicanal). Com a coluna App desligada, nada entra no sino e nada alerta.
- **"Já alertado"** é uma marca por navegador, compartilhada entre as abas: o momento de criação do item mais novo já alertado. Itens anteriores a ela nunca alertam, inclusive os não lidos.
- **Foco:** "aba em foco" é a aba visível com a janela do navegador em foco. Sem isso, a aba está "sem foco".
- **Destaque:** fica ativo até a aba ganhar foco, mesmo que o item seja lido em outra aba. O "(N)" mostra o contador mais recente.
- **Padrões:** sem preferência salva, os dois interruptores valem como ligados.
- **Texto do agente:** o corte de 3.000 caracteres e o "… continua no Flow Dev" seguem a spec multicanal (REQ-028 de lá). A formatação é aplicada sobre o texto já cortado.
- **Conteúdo da notificação nativa:** só o título da Issue e o assunto, como no sino. O texto do agente nunca aparece nela.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Duas abas consultam ao mesmo tempo e veem o mesmo item novo | Um único som e uma única notificação nativa | REQ-008 |
| B-02 | O item é lido ou resolvido antes de a consulta seguinte chegar | Não alerta se o contador já não o inclui; se já alertou, o destaque fica até o foco | REQ-001, §7 |
| B-03 | O navegador bloqueia o som porque ninguém clicou na página | Sem som e sem erro na tela; título, favicon e notificação nativa acontecem | REQ-003 |
| B-04 | Navegador sem suporte a notificações ou endereço sem HTTPS fora de `localhost` | A seção mostra "Este navegador não mostra notificações do sistema"; o resto funciona | REQ-014 |
| B-05 | A aba ficou oculta por mais de 5 min | A consulta pode atrasar até cerca de 1 min (limite do navegador) | NFR-01 |
| B-06 | A consulta do contador falha (rede) | Nenhum alerta; a próxima consulta segue normal | REQ-002 |
| B-07 | Relatório sem frontmatter ou com frontmatter sem `verdict` | Sem linha de veredito; o resto do frontmatter some | REQ-016 |
| B-08 | O corte de 3.000 caracteres caiu no meio de um bloco de código ou de um negrito | A mensagem sai com a formatação fechada; nada é recusado pelo Telegram | REQ-018, REQ-021 |
| B-09 | A sessão expira com a aba aberta | A consulta para de alertar; o fluxo atual de sessão expirada segue | REQ-002 |
| B-10 | A pessoa desliga "Destacar a aba" com o destaque ativo | O destaque atual fica até o foco; os próximos itens não destacam | REQ-012 |

## 9. Comportamento que não muda

- QUANDO a aba estiver visível, o sistema DEVE CONTINUAR A atualizar o contador do sino a cada 15 s e ao ganhar foco.
- QUANDO a pessoa clicar num item do sino, o sistema DEVE CONTINUAR A marcá-lo como lido e abrir o trabalho.
- QUANDO um evento for registrado, o sistema DEVE CONTINUAR A criar o item do app e as entregas com as mesmas regras de grupo, atraso de 2 min, cancelamento, tentativas e corte de 3.000 caracteres.
- QUANDO uma pergunta chegar pelo Telegram, o sistema DEVE CONTINUAR A oferecer os mesmos botões, aceitar as mesmas respostas e tratar as perguntas sigilosas como hoje.
- QUANDO o bot responder a comandos ou recusar respostas, o sistema DEVE CONTINUAR A usar os textos atuais em texto simples.
- QUANDO o e-mail sair, o sistema DEVE CONTINUAR A trazer o assunto, o link do trabalho, o link de preferências e o de desativação.
- O sistema DEVE CONTINUAR A guardar o texto do agente cru no registro da entrega.

## 10. Requisitos não funcionais

- **NFR-01** (prazo): com a aba visível, o alerta sai em até 15 s depois de o item entrar no sino. Com a aba oculta há mais de 5 min, o navegador pode limitar a consulta a 1 por minuto, e o atraso de até 60 s fica aceito.
- **NFR-02** (carga): o contador do sino continua respondendo em até 200 ms no p95 com 1.000 itens da pessoa, agora com o item mais novo na resposta.
- **NFR-03** (privacidade): a notificação nativa, o título e o favicon não mostram o texto do agente (§7). As preferências de alerta só são lidas e gravadas pela própria pessoa.
- **NFR-04** (acessibilidade): os interruptores têm rótulo próprio. O som dura no máximo 1 s e o título pisca a 1 Hz, abaixo do limite de 3 piscadas por segundo do WCAG 2.3.1.
- **NFR-05** (segurança): nenhum HTML vindo do agente é interpretado no Telegram nem no e-mail (REQ-018, REQ-023).

## 11. Premissas e dependências

- O Flow Dev roda em `localhost` ou em HTTPS. Fora disso, o navegador não oferece notificações nativas (B-04).
- O Web Locks API e o `localStorage` estão disponíveis nos navegadores usados: Chrome, Edge e Firefox atuais.
- A notificação nativa substitui, nesta Issue, o item "Notificação push do navegador" do §4 da spec multicanal. O push com o navegador fechado continua fora de escopo. Uma linha no Histórico daquela spec registra isso.
- A migration desta spec é a `0068`, com o número confirmado ao implementar.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

**Navegador.** Um hook de alertas no `NotificationBell` passa a fazer a consulta do contador com a aba visível ou oculta (DEC-01). A resposta inclui o item não lido mais novo. Com o Web Locks, o hook compara esse item com a marca "já alertado" do `localStorage`, atualiza a marca e dispara o som e a notificação nativa uma única vez entre as abas (DEC-02). Cada aba sem foco aplica o próprio destaque de título e favicon. As preferências chegam junto com a contagem, assim uma mudança vale em todas as abas na consulta seguinte (REQ-012).

**Mensagens.** Um módulo de texto do agente separa o frontmatter, lê o `verdict` e produz três saídas a partir do Markdown: HTML do Telegram, HTML do e-mail e texto simples (DEC-05). O `TelegramBotClient` passa a enviar e editar com `parse_mode: "HTML"`. O `TelegramSender` refaz o envio em texto simples quando o Telegram recusa a formatação (DEC-06).

## 13. Componentes e responsabilidades

Caminhos relativos a `packages/api/src/application/services/notifications/` (`notif/`) e `apps/web/src/features/notifications/` (`web/`).

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Texto do agente | Frontmatter → veredito; Markdown → HTML do Telegram, HTML do e-mail, texto simples; tamanho visível (REQ-016, 018, 020, 023) | `notif/agentText*.ts` | Novo |
| Mensagens do Telegram | Aviso, pergunta e resolução em HTML, com as versões em texto simples (REQ-017, 019, 022) | `notif/telegramMessageNotice.ts`, `telegramMessageQuestion.ts`, `telegramMessageResolution.ts` | Alterado |
| Mensagem do e-mail | Veredito e texto renderizado (REQ-023) | `notif/notificationEmailEvent.ts` | Alterado |
| Cliente e envio do Telegram | `parse_mode` no envio e na edição; nova tentativa em texto simples (REQ-021) | `infra/notifications/telegramBotClient.ts`, `telegramErrorTranslation.ts`, `telegramSender.ts`, `telegramQuestionSending.ts` | Alterado |
| Contagem do sino | Mais novo não lido + preferências de alerta na resposta | `notif/inboxService.ts`, DAO do inbox, `inboxListMapping.ts` | Alterado |
| Preferências de alerta | Ler e gravar os dois interruptores (REQ-011, 012) | `notif/notificationAlertPreferences.ts`, `dao/notificationAlertsDao.ts`, `controllers/notificationSettingsController.ts`, `routers/notifications.ts` | Novo/Alterado |
| Polling | Opção para consultar com a aba oculta (REQ-002) | `apps/web/src/hooks/usePolling.ts` | Alterado |
| Alerta no navegador | Detecção, trava entre abas, som, título, favicon, notificação nativa (REQ-001–010) | `web/hooks/useNotificationAlerts.ts`, `web/alerts/*.ts` | Novo |
| Seção da página | Interruptores e permissão (REQ-011–015) | `web/components/NotificationAlertsSection.tsx`, `NotificationsPage.tsx`, `notificationsCopy.ts` | Novo/Alterado |
| Telegram falso | Guarda o `parse_mode` e simula a recusa por formatação | `apps/web/e2e/fakeTelegram/fakeTelegramServer.ts` | Alterado |

## 14. Modelo de dados

Migration `0068_notification_alerts` com rollback, registrada em `drizzle/meta/_journal.json` e em `packages/api/test/databaseMigrations.ts`.

- **`user_notification_alerts`**: `user_id` uuid PK → `users` (cascade); `sound_enabled` boolean not null default true; `highlight_enabled` boolean not null default true; `updated_at` timestamptz.
- **Dados existentes:** nenhuma linha é criada. A ausência de linha vale como os dois ligados (§7).
- **Navegador:** chave `flow-dev:notifications:alerted-at:<userId>` no `localStorage`, com o `createdAt` ISO do último item alertado. Não há dado novo nas entregas: o texto continua cru.

## 15. Interfaces e contratos

```ts
// notifications.inbox.unreadCount (saída ampliada; a entrada não muda)
type UnreadCountOutput = {
  count: number;
  latest: { id: string; createdAt: Date; issueNumber: number; issueTitle: string; subject: string; workPath: string } | null;
  alerts: { sound: boolean; highlight: boolean; appEnabled: boolean };
};
// notifications.settings.updateAlerts (nova, protectedProcedure)
type UpdateAlertsInput = { sound?: boolean; highlight?: boolean };   // ao menos um campo
// settings.get ganha: alerts: { sound: boolean; highlight: boolean }

// notif/agentText
type AgentTextParts = { verdict: string | null; body: string };
splitAgentText(raw: string): AgentTextParts;
toTelegramHtml(markdown: string): string;     // fecha as tags abertas
toEmailHtml(markdown: string): string;
toPlainText(markdown: string): string;
telegramVisibleLength(html: string): number;

// TelegramBotClient
sendMessage(input: { …atual; format?: "html" | "plain" }): Promise<{ providerId: string }>;
// TelegramClientError ganha o código "bad_format" (400 "can't parse entities"), não transitório
```

`latest` é o item não lido mais novo da pessoa, ou `null`. O hook trata a consulta com falha como "sem novidade" (B-06).

## 16. Fluxos principais

**Alerta (cada aba, a cada consulta):**
1. A aba consulta `unreadCount`, com a aba visível ou oculta, e atualiza o contador.
2. Se `alerts.appEnabled` for falso, a aba para aqui. Com `latest` nulo, só registra a marca quando ela ainda não existe (passo 3).
3. Dentro de `navigator.locks.request("flow-dev-notification-alert")`, a aba lê a marca. Sem marca, grava `latest.createdAt` e não alerta (REQ-009). Se a consulta vier sem `latest` e não houver marca, grava a época como marca, para o primeiro item que chegar alertar (REQ-001). Se `latest.createdAt` for maior que a marca, grava a nova marca, toca o som (com `alerts.sound` ligado) e, sem foco, com `alerts.highlight` ligado e a permissão concedida, mostra a notificação nativa com `tag = latest.id`.
4. A aba que gravou a marca avisa as outras pelo evento `storage`. Cada aba sem foco, com `alerts.highlight` ligado, ativa o próprio destaque (REQ-004, REQ-008).
5. O evento `focus` ou `visibilitychange` para visível restaura o título e o favicon (REQ-005).

**Clique na notificação nativa:** `window.focus()` → `markRead(latest.id)` → `router.push(latest.workPath)` → fecha a notificação.

**Envio pelo Telegram:** `buildTelegramNotice` devolve o HTML e o texto simples; o `TelegramSender` envia com `format: "html"` e, no erro `bad_format`, reenvia uma vez com `format: "plain"` (REQ-021). A edição de resolução usa o mesmo caminho (REQ-022).

## 17. Decisões técnicas

### DEC-01 — Polling também com a aba oculta, e a contagem informa o mais novo
- **Decisão:** `usePolling` ganha a opção `whenHidden`, usada só pelo contador do sino. `unreadCount` passa a devolver `latest` e as preferências de alerta.
- **Alternativas consideradas:** WebSocket ou SSE (fora de escopo, com o atraso de 15 s aceito); consultar `inbox.list` a cada ciclo (resposta maior, com 20 itens); uma rota nova só para alertas (duas consultas por ciclo).
- **Consequências:** cada aba aberta faz 4 consultas por minuto mesmo oculta, com custo baixo pelo índice parcial de não lidos (NFR-02). Abas ocultas há muito tempo atrasam (NFR-01).

### DEC-02 — Um alerta por item entre as abas: Web Locks e marca no `localStorage`
- **Decisão:** a comparação e a gravação da marca acontecem dentro de um lock nomeado. O som e a notificação nativa saem só da aba que avançou a marca. O evento `storage` espalha o destaque.
- **Alternativas consideradas:** `BroadcastChannel` com eleição de líder (mais código, e o líder pode ser uma aba congelada); deixar cada aba alertar por si (o som repetiria); `tag` da notificação nativa sozinha (resolve a notificação, não o som).
- **Consequências:** a marca é por navegador; dois computadores alertam cada um uma vez, o que é o esperado. Sem Web Locks, o alerta segue sem a trava e pode repetir em corrida rara.

### DEC-03 — Som sintetizado com a Web Audio API
- **Decisão:** dois tons curtos (cerca de 0,4 s) gerados por um oscilador, sem arquivo de áudio. O `AudioContext` é retomado no primeiro clique ou tecla na página.
- **Alternativas consideradas:** arquivo `.mp3` em `public/` (o app não tem pasta pública, e o arquivo traz licença e peso); som do sistema pela notificação nativa (só existe com permissão e com a aba sem foco).
- **Consequências:** sem clique anterior na página, o navegador pode bloquear o som (B-03).

### DEC-04 — Preferências de alerta numa tabela própria
- **Decisão:** `user_notification_alerts`, com uma linha por pessoa.
- **Alternativas consideradas:** colunas novas em `user_notification_channels` (só fariam sentido na linha `app`, e as outras teriam valores sem uso); `localStorage` (a escolha foi guardar na conta).
- **Consequências:** mais uma leitura em `settings.get` e `unreadCount`, pela chave primária.

### DEC-05 — Conversão do Markdown com `marked` na API
- **Decisão:** acrescentar `marked` (`^16.4.2`, a mesma versão do `apps/web`) ao `packages/api` e escrever renderizadores próprios para o HTML do Telegram (tags `b`, `i`, `s`, `code`, `pre`, `blockquote`, `a`) e para o e-mail. O frontmatter é lido com `readFlatFrontmatter`, que já tolera títulos sem aspas.
- **Alternativas consideradas:** MarkdownV2 do Telegram (exige escapar 18 caracteres e quebra em textos do agente); conversor feito à mão (frágil com listas aninhadas, código e tabelas); só limpar a marcação (perde a formatação pedida); importar o renderizador do `apps/web` (a API não depende do web).
- **Consequências:** uma dependência nova na API. As regras de segurança dos links e do HTML ficam duplicadas, em versão mínima, entre web e API.

### DEC-06 — Texto guardado cru, formatação no envio, volta ao texto simples
- **Decisão:** o registro continua guardando o texto cortado e cru. A formatação acontece ao montar a mensagem; a recusa por formatação reenvia em texto simples.
- **Alternativas consideradas:** guardar o HTML pronto (prende o formato no registro e não serve ao e-mail); validar o HTML antes de enviar (não cobre todas as regras do Telegram).
- **Consequências:** entregas já pendentes no deploy saem no formato novo. Na volta ao texto simples, a mensagem perde a formatação, mas não o conteúdo.

## 18. Segurança, privacidade e permissões

- `updateAlerts` e `unreadCount` usam `protectedProcedure` e leem e gravam só a linha de `ctx.principal`.
- Os textos de projeto, título, assunto e agente são escapados antes de entrar no HTML do Telegram e do e-mail. Links só com `http`, `https` ou `mailto` (e-mail) e `http` ou `https` (Telegram).
- A notificação nativa e o título da aba não levam o texto do agente (NFR-03). O log de `telegram_format_fallback` leva só o código do evento.

## 19. Observabilidade

Log `telegram_format_fallback` só com o código do evento; recusas repetidas apontam defeito do conversor.

## 20. Migração, rollout e reversão

A `0068` só cria a tabela, e o rollback a remove. Revertendo o código, as mensagens voltam ao texto simples e os alertas somem, sem dado inválido.

## 21. Riscos técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Texto do agente que o Telegram recusa no modo HTML | Média | Aviso sem formatação | Tags fechadas pelo renderizador; volta ao texto simples (REQ-021); testes com o corte no meio do bloco (B-08) |
| Atraso das abas ocultas pelo navegador | Alta | Alerta em até 60 s | Aceito (NFR-01) |
| Som bloqueado pela política de autoplay | Média | Sem som | Destaque e notificação nativa independem (B-03) |
| Mais consultas ao contador | Baixa | Carga no banco | Índice parcial existente; NFR-02 |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

Segue a skill `software-testing`.
- **Regras puras** (Vitest, sem dublês): conversor do Markdown, frontmatter e veredito, montagem do aviso, da pergunta e da resolução, tamanho visível e e-mail. Os oráculos vêm de REQ-016 a REQ-023.
- **API com Postgres real** (`test:integration`): migration, `updateAlerts`, `settings.get` e `unreadCount` com `latest` e preferências, e o isolamento entre pessoas.
- **Envio** (integração): `TelegramSender` e `TelegramBotClient` contra o servidor HTTP do Telegram falso, que passa a guardar o `parse_mode` e pode responder 400 "can't parse entities". O Telegram real é o único dublê.
- **Navegador** (Vitest + Testing Library, jsdom): hook de alertas com relógio falso e dublês de `Notification`, `AudioContext`, `navigator.locks` e foco, que o jsdom não tem; a trava entre abas usa duas instâncias do hook, o mesmo `localStorage` e um lock em memória.
- **E2E** (Playwright): uma jornada com os interruptores e a permissão (`context.grantPermissions(["notifications"])`). Som e foco de abas não são observáveis de forma confiável no Chromium headless e ficam nos testes de componente.
- **Sem prova automática:** o som audível e o bloqueio por autoplay num navegador real; a aparência da notificação nativa no sistema operacional; o atraso real das abas ocultas; a renderização num cliente real do Telegram.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | US-03 cen. 1–2, REQ-016–018, REQ-020, B-07, B-08 | frontmatter aparece; `#`/`**` crus; tag aberta após o corte; HTML do agente interpretado; mensagem acima de 4.096 | funções puras | relatório da captura; sem frontmatter; sem `verdict`; corte no meio de ``` e de `**`; `<script>`; `javascript:`; tabela; 5.000 caracteres |
| V-02 | US-03 cen. 4, REQ-019, REQ-022 | botões mudam; rótulo com `<` quebra a edição; aviso sigiloso perde o itálico | funções puras | pergunta com 2 opções e prévia; sigilosa; longa; resolução "<CSV>" |
| V-03 | US-03 cen. 3, REQ-021, REQ-017 | envio sem `parse_mode`; recusa marca a entrega como falha; reenvio em loop | `TelegramSender` + cliente HTTP + Telegram falso | envio HTML; 400 de formatação → 1 reenvio simples, entrega enviada, log; outro 400 → falha como hoje |
| V-04 | US-04 cen. 1–2, REQ-023 | e-mail sem quebras; frontmatter no texto; script interpretado | função pura | HTML com título, lista, citação; texto com veredito; script e link inseguro |
| V-05 | US-02 cen. 1–2, REQ-011–013 (API), NFR-03 | padrão desligado; preferência de outra pessoa; `latest` lido de outra conta | controlador + DAO + Postgres de teste | sem linha → ligados; grava som; `unreadCount` com `latest` e `alerts`; duas pessoas isoladas; entrada vazia recusada |
| V-06 | US-01 cen. 1, 3, REQ-001–004, REQ-006, REQ-009–010, B-03, B-06 | alerta itens antigos; sem som com a aba em foco; destaque com a aba em foco; nativa sem permissão; erro quando o áudio é bloqueado | hook + dublês do navegador | primeira carga sem alerta; item novo oculto → som, título, favicon e nativa; em foco → só som; 2 itens → 1 alerta; permissão negada; áudio rejeitado; consulta falha |
| V-07 | US-01 cen. 2, REQ-005, REQ-007, B-10 | foco não restaura; clique não marca como lido | hook + dublês | foco restaura; clique → focus, markRead, push; desligar com destaque ativo |
| V-08 | US-01 cen. 4, REQ-008, B-01 | som repetido entre abas; destaque só numa aba | duas instâncias + lock em memória + `localStorage` | duas abas, mesmo item → 1 som, 1 nativa, 2 destaques |
| V-09 | REQ-002, §9 (polling visível) | aba oculta não consulta; polling das outras telas passa a rodar oculto | `usePolling` com relógio falso | `whenHidden` consulta oculta; sem a opção, para como hoje |
| V-10 | US-02 cen. 3–4, REQ-013–015, B-04 | estado da permissão errado; interruptores ativos com o App desligado | componente da seção | padrão, concedida, negada, sem suporte; App desligado → desabilitados com o motivo |
| V-11 | US-02 ponta a ponta | partes desconectadas | UI + API + banco de teste (e2e) | desliga "Tocar som", recarrega e continua desligado; permite notificações → "Notificações do navegador permitidas" |

## 24. Definição de pronto

- `pnpm --dir packages/api test` e `pnpm --dir packages/api test:integration` verdes.
- `pnpm --dir apps/web test` verde.
- `pnpm typecheck` e `pnpm lint` verdes.
- `pnpm --dir apps/web e2e:prepare` seguido de `pnpm --dir apps/web test:e2e e2e/notifications.spec.ts` verde (jornada V-11), sem `test.fixme`.
- Linha no Histórico da spec `notificacoes-multicanal` registrando a revogação parcial do §4 (notificação nativa com aba aberta).
- Nenhum `[PRECISA ESCLARECER]` restante; spec atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma. As oito perguntas da Issue foram respondidas em 2026-12-10 e estão refletidas em §4, §7 e REQ-001 a REQ-023.

## Sugestões fora do escopo

- **Ícone por grupo no assunto do Telegram** (por exemplo ⏳ Esperando você, ✅ Etapa concluída, ❌ Falhas): deixaria o tipo do aviso reconhecível pela prévia do chat.
- **Relatório recolhível no Telegram** (citação expansível): mensagens longas ocupariam menos espaço na conversa.
- **Botão "Abrir o trabalho" no Telegram** quando o endereço público não for `localhost`: um toque em vez do link por extenso.
- **Reedição formatada da pergunta de múltipla escolha:** guardar o contexto do trabalho junto da mensagem para remontá-la em HTML a cada toque.

## Histórico

- 2026-12-10 — Criação da spec.
- 2026-12-10 — Implementação (tarefas 05 e 06): §16 passos 2 e 3 cobrem o navegador sem item não lido; a aba que recebe o evento `storage` também atualiza o contador.
- 2026-12-10 — Review-002: a reedição do rascunho de múltipla escolha sai em texto simples (REQ-019), por decisão da pessoa operadora.
