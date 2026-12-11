---
status: completed
title: Mensagens formatadas do Telegram e do e-mail
type: backend
complexity: medium
---

# Task 02: Mensagens formatadas do Telegram e do e-mail

## Visão geral
Usa o conversor da tarefa 01 para montar o aviso, a pergunta e a resolução do Telegram em HTML (com a versão em texto simples ao lado) e o e-mail com o veredito em destaque. Ainda não muda o envio: a tarefa 03 liga essas saídas ao `parse_mode`.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/code-standards.md`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO: cada mini-tarefa implementa os testes atribuídos a ela, seguindo a skill `software-testing`. Isso quer dizer: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados. Em bug, reproduza antes de corrigir.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas: não a espere aqui, mas não marque nada que não tenha prova, porque ela vai conferir.
</critical>

## Requisitos
- REQ-016: veredito como "Veredito: <valor>" logo depois da ação; frontmatter fora da mensagem.
- REQ-017: ordem do aviso: título do trabalho em negrito, projeto, assunto em negrito, ação, veredito (se houver), texto do agente formatado, endereço do PR (EV-11), "Abrir o trabalho: <endereço>".
- REQ-019: pergunta com título do trabalho e cabeçalho em negrito, opções "• <rótulo em negrito> — <descrição>", prévia como bloco de código, avisos de sigilosa/longa em itálico, mesmos botões.
- REQ-020: acima de 4.096 visíveis, encurtar o texto do agente num fim de bloco e terminar com "… continua no Flow Dev"; nas perguntas vale a REQ-027 da spec multicanal.
- REQ-022: a resolução mostra a resposta como foi escrita, mesmo com `<`, `>` ou `&`.
- REQ-023: e-mail HTML com veredito em destaque e Markdown renderizado; versão texto com "Veredito: …" e sem frontmatter.
- Não muda (§9): mesmos botões e `callback_data`; e-mail continua com assunto, link do trabalho, de preferências e de desativação; corte de 3.000 caracteres.
- Todos os textos de projeto, título, assunto e resposta são escapados antes de entrar no HTML (§18).

## Interfaces
- **Consome:** `splitAgentText`, `toTelegramHtml`, `toEmailHtml`, `toPlainText`, `telegramVisibleLength` (task 01).
- **Produz:**
  - `type TelegramText = { html: string; plain: string }`, em `packages/api/src/application/services/notifications/telegramText.ts`.
  - `buildTelegramNotice(...)`, `buildTelegramQuestion(...)` e `buildTelegramResolution(...)` passam a devolver `TelegramText` no campo do texto (os demais campos, como teclado, não mudam). A tarefa 03 lê `.html` e `.plain`.

## Mini-tarefas

- [x] **02.1 — Aviso do Telegram em HTML com veredito e limite de 4.096**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramText.ts` (criar), `packages/api/src/application/services/notifications/telegramMessageNotice.ts`, `packages/api/src/application/services/notifications/telegramMessageNotice.test.ts`
  - **Testes:** V-01h, V-01i
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/notifications/telegramMessageNotice.test.ts` passa
- [x] **02.2 — Pergunta e resolução em HTML**
  - **Arquivos:** `packages/api/src/application/services/notifications/telegramMessageQuestion.ts`, `packages/api/src/application/services/notifications/telegramMessageQuestion.test.ts`, `packages/api/src/application/services/notifications/telegramMessageResolution.ts`, `packages/api/src/application/services/notifications/telegramMessageResolution.test.ts`
  - **Testes:** V-02a, V-02b, V-02c, V-02d
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/notifications/telegramMessageQuestion.test.ts packages/api/src/application/services/notifications/telegramMessageResolution.test.ts packages/api/src/application/services/notifications/telegramMessageCallbackData.test.ts` passa
- [x] **02.3 — E-mail com veredito e relatório renderizado**
  - **Arquivos:** `packages/api/src/application/services/notifications/notificationEmailEvent.ts`, `packages/api/src/application/services/notifications/notificationEmailLayout.ts` (se o destaque do veredito exigir), `packages/api/src/application/services/notifications/notificationEmailEvent.test.ts`
  - **Testes:** V-04a, V-04b
  - **Pronto quando:** `pnpm --dir packages/api exec vitest run packages/api/src/application/services/notifications/notificationEmailEvent.test.ts` passa; `pnpm --dir packages/api typecheck` sem erros
  - **Nota:** o typecheck vai acusar os consumidores do texto do Telegram (`telegramSender.ts`, `telegramQuestionSending.ts`, `telegramResolutionSync.ts`); nesta mini-tarefa eles passam a usar `.plain` para manter o envio igual ao de hoje até a tarefa 03.

## Detalhes de implementação
Monte o HTML em partes escapadas e junte com `\n`. Para REQ-020, meça com `telegramVisibleLength`; se passar de 4.096, corte o Markdown do agente no último fim de bloco (linha em branco) que caiba, reconverta e acrescente "… continua no Flow Dev". A versão `plain` segue a mesma ordem, com `toPlainText` e sem marcação.

### Arquivos relevantes
- `packages/api/src/application/services/notifications/telegramMessageNotice.ts`, `telegramMessageQuestion.ts`, `telegramMessageResolution.ts`: montagem atual em texto simples.
- `packages/api/src/application/services/notifications/notificationEmailEvent.ts` e `notificationEmailLayout.ts`: e-mail atual (relatório num único parágrafo).
- `packages/api/src/application/services/notifications/notificationFanOut.ts`: corte de 3.000 caracteres (não muda).

### Arquivos afetados
- Os listados nas mini-tarefas e, de forma mínima, os consumidores citados na nota de 02.3.

### Decisões relacionadas
- DEC-05, DEC-06 (spec §17).

## Premissas
Nenhuma.

## Testes atribuídos
- [ ] V-01h: aviso da review 002 do #41 com o relatório da captura → HTML nesta ordem: `<b>Flow Dev · #41 Adicionar aba…</b>`, projeto, `<b>a review terminou com ressalvas</b>`, ação, "Veredito: <b>APROVADO COM RESSALVAS</b>", relatório com `<b>Revisão de conformidade 002…</b>`, citação em `<blockquote>`, `<code>HEAD</code>`, "Abrir o trabalho: <endereço>"; nenhuma linha `title:`/`type:`/`complexity:`/`lotes:` e nenhum `#`, `**` (US-03 cen. 1); `plain` com a mesma ordem e "Veredito: APROVADO COM RESSALVAS" · função pura
- [ ] V-01i: relatório de 5.000 caracteres (já cortado em 3.000 com o sufixo da multicanal) e um caso sintético que passe de 4.096 visíveis → mensagem com `telegramVisibleLength` ≤ 4096, terminando em "… continua no Flow Dev", tags fechadas (US-03 cen. 2, REQ-020) · função pura
- [ ] V-02a: pergunta "Qual formato?" com opções "CSV" e "XLSX" e prévia → título e cabeçalho em `<b>`, "• <b>CSV</b> — descrição", prévia em `<pre>`, teclado idêntico ao de hoje (mesmos rótulos e `callback_data`) (US-03 cen. 4) · função pura
- [ ] V-02b: pergunta sigilosa → aviso de sigilosa em `<i>`, sem o conteúdo sigiloso · função pura
- [ ] V-02c: pergunta longa (REQ-027 multicanal) → aviso de longa em `<i>`, regra de corte da multicanal mantida · função pura
- [ ] V-02d: resolução com a resposta "<CSV> & mais" → HTML contém `&lt;CSV&gt; &amp; mais` e o `plain` contém "<CSV> & mais" literal (REQ-022) · função pura
- [ ] V-04a: e-mail da mesma review → HTML com o veredito em destaque (elemento próprio, em negrito) e o relatório com `<h*>`, `<p>`, `<ul>`, `<blockquote>`; texto com "Veredito: APROVADO COM RESSALVAS" e sem frontmatter; assunto, link do trabalho, de preferências e de desativação presentes (US-04 cen. 1, §9) · função pura
- [ ] V-04b: e-mail com `<script>alert(1)</script>` e link `javascript:` no relatório → script como texto escapado, link sem `href` (US-04 cen. 2) · função pura

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando; testes existentes das mensagens atualizados sem perder asserções de botões e links.
- Typecheck e lint do pacote sem erros; nenhuma regra do AGENTS.md violada.

## Registro de execução
- 02.1 — O comando "Pronto quando" com caminho `packages/api/src/...` não encontrou testes porque o cwd do Vitest é `packages/api`; `rtk pnpm --dir packages/api exec vitest run src/application/services/notifications/telegramMessageNotice.test.ts` passou (1 arquivo, 6 testes), incluindo V-01h/V-01i. Alterei também `notificationDispatcher.ts` e os testes existentes de aviso porque passam pelo campo cujo contrato mudou; o dispatcher continua usando `.plain` até a tarefa 03.
- 02.2 — O comando "Pronto quando" com os caminhos `packages/api/src/...` não encontrou testes pelo cwd do pacote; a forma equivalente `rtk pnpm --dir packages/api exec vitest run src/application/services/notifications/telegramMessageQuestion.test.ts src/application/services/notifications/telegramMessageResolution.test.ts src/application/services/notifications/telegramMessageCallbackData.test.ts` passou (3 arquivos, 12 testes), cobrindo layout, sigilo, corte, escape literal e callbacks preservados.
- 02.3 — O comando "Pronto quando" com caminho `packages/api/src/...` não encontrou testes pelo cwd do pacote. `rtk pnpm --dir packages/api exec vitest run src/application/services/notifications/notificationEmailEvent.test.ts` passou (1 arquivo, 5 testes), e `rtk pnpm --dir packages/api typecheck` passou. Atualizei também `telegramAnswerService.ts`, que consome o mesmo contrato de pergunta; ele não estava citado na nota de consumidores, mas o typecheck confirmou a necessidade.
- Fechamento — `rtk pnpm --dir packages/api test` passou (203 arquivos, 1.241 testes). Não há script de lint em `packages/api`; `rtk pnpm lint` no monorepo executou `eslint` sem arquivos e mostrou a ajuda, portanto não há resultado de lint real para reportar.
