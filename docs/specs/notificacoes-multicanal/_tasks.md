---
schema_version: "compozy.tasks/v2"
workflow: notificacoes-multicanal
graph:
  nodes:
    - id: task_01
      file: task_01.md
    - id: task_02
      file: task_02.md
    - id: task_03
      file: task_03.md
    - id: task_04
      file: task_04.md
    - id: task_05
      file: task_05.md
    - id: task_06
      file: task_06.md
    - id: task_07
      file: task_07.md
    - id: task_08
      file: task_08.md
  edges:
    - from: task_01
      to: task_02
    - from: task_01
      to: task_03
    - from: task_02
      to: task_04
    - from: task_03
      to: task_04
    - from: task_04
      to: task_05
    - from: task_05
      to: task_06
    - from: task_02
      to: task_07
    - from: task_07
      to: task_08
    - from: task_05
      to: task_08
---

# Tarefas: Notificações em três canais (e-mail, no app e Telegram)

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-08 · **Total:** 8 tarefas, 26 mini-tarefas

## Objetivo
Cada evento do catálogo (EV-01 a EV-21) vira um item no sino do app e uma entrega por e-mail e outra pelo Telegram, com o texto do agente, e a operadora responde às perguntas do agente pelo Telegram, com preferências por canal × grupo.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Dados, catálogo e preferências por canal](task_01.md) | backend | high | — | 3/3 | completed |
| [02 — Registro multicanal e pontos de registro novos](task_02.md) | backend | high | 01 | 4/4 | completed |
| [03 — Cliente do Telegram, mensagens e servidor falso](task_03.md) | backend | medium | 01 | 3/3 | completed |
| [04 — Despacho e relevância por canal](task_04.md) | backend | high | 02, 03 | 3/3 | completed |
| [05 — Vínculo do Telegram e laço de leitura](task_05.md) | backend | high | 04 | 2/2 | completed |
| [06 — Resposta às perguntas pelo Telegram](task_06.md) | backend | critical | 05 | 3/3 | completed |
| [07 — Caixa do app e sino](task_07.md) | frontend | medium | 02 | 4/4 | completed |
| [08 — Página de preferências e conexão do Telegram](task_08.md) | frontend | medium | 05, 07 | 4/4 | completed |

**Ondas:** 1) 01 · 2) 02 e 03 em paralelo · 3) 04 e 07 em paralelo · 4) 05 · 5) 06 e 08 em paralelo.

**Arquivos compartilhados entre tarefas paralelas:** `packages/api/src/cli/notificationsWorker.ts` é tocado por 04, 05, 06 e 07 (cada uma acrescenta a sua parte); `packages/api/src/routers/notifications.ts` por 07 e 08. Quem chegar depois faz rebase sobre a versão já alterada, sem reescrever o laço da outra.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/notificacoes-multicanal`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1 até todas as tarefas estarem `completed`.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. Ela revisa tudo de uma vez: requisitos, regras do projeto, testes e o que os registros de execução afirmam. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final. A feature está pronta quando a revisão final estiver APROVADO (ou APROVADO COM RESSALVAS aceito por você).

## Revisão final

- 2026-12-08 · review-001 · REPROVADO (1 bloqueante, 4 importantes) · critical · 4 lotes · reviews/review-001.md
- 2026-12-08 · review-002 · REPROVADO (1 bloqueante: EV-02 perdido com a sessão já em "perguntando"; os 7 achados da review-001 corrigidos) · critical · 2 lotes · reviews/review-002.md
- 2026-12-08 · review-003 · APROVADO COM RESSALVAS (0 achados; 3 pontos de spec a discutir: S-1 sino só nas telas de projeto, S-2 /start sem código, S-3 e-mail por pedido) · low · 0 lotes · reviews/review-003.md

## Restrições globais
- Regras de `.agents/rules/code-standards.md`: arquivos `.ts` com até 100 linhas, funções com até 30 linhas, até 3 parâmetros, sem comentários, sem linhas em branco dentro de funções, constantes para números e textos mágicos.
- Skills obrigatórias: `layered-backend` (serviços, DAOs, integrações), `trpc-nextjs` (router `notifications`), `nextjs-folder-structure` (sino, grade), `software-testing` (todos os testes), `e2e-environment` (specs Playwright).
- Textos de interface e do bot em pt-BR, exatamente como na spec (US-01 a US-06, REQ-013, REQ-016, REQ-017, REQ-019, REQ-022, REQ-023, REQ-026, REQ-027, REQ-029, REQ-033 a REQ-035).
- Migration `0065_notification_channels` com rollback; a `0062` continua reservada pela Issue #25. Confirme o próximo número livre em `packages/api/drizzle/` antes de criar.
- Nada de texto do agente, respostas, endereço de e-mail ou `chat_id` em logs (NFR-03). O token do bot só vem de `TELEGRAM_BOT_TOKEN` e nunca é logado (NFR-04).
- Nenhum canal derruba uma transição: erro de gravação vira log (NFR-01).
- Sem SDK do Telegram: `fetch` puro (DEC-07). Sem WebSocket nem SSE: o sino consulta a cada 15 s (DEC-09).
- Testes unitários: `pnpm --dir packages/api exec vitest run <arquivo em src/>`. Integração (Postgres descartável, sem `TEST_DATABASE_URL`): `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/<arquivo>`. Web: `pnpm --dir apps/web exec vitest run <arquivo>`. E2E: `pnpm --dir apps/web e2e:prepare` antes do primeiro spec e depois da migration nova; então `pnpm --dir apps/web test:e2e e2e/<spec>`.
- Nenhum teste manual: as tarefas só têm provas automáticas. A operadora faz o teste manual depois de todas as etapas.

## Premissas e bloqueios
- A spec não tem questões em aberto.
- A §22 da spec lista como "sem prova automática" a aparência real no app do Telegram, o Telegram real com bot bloqueado ou fila de 24 h e o Resend real. Não viraram tarefa: ficam para o teste manual da operadora.
- O servidor falso do Telegram fica em `apps/web/e2e/fakeTelegram/` (spec §13) e é usado também pelos testes de integração de `packages/api`. Se a importação entre pacotes não funcionar no Vitest de integração, a task 03 cria o servidor em `packages/api/test/support/fakeTelegramServer.ts` e o e2e o importa de lá (registrar o desvio).
- Plano gerado sem a etapa de confirmação do desenho, a pedido da operadora ("salve os arquivos e pare para minha revisão"): a revisão deste `_tasks.md` substitui essa confirmação.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | EV-17–21 no catálogo | 01 · 01.2 |
| REQ-002 | QA registra EV-17/18/19 | 02 · 02.3 |
| REQ-003 | Limite de uso registra EV-20 | 02 · 02.4 |
| REQ-004 | Item + 2 entregas por evento | 02 · 02.1 |
| REQ-005 | App no registro; e-mail e Telegram com 2 min e tentativas | 02 · 02.1 (registro), 04 · 04.3 (Telegram) |
| REQ-006 | Texto do agente guardado | 02 · 02.2 |
| REQ-007 | Sino com contador, 15 s, "9+" | 07 · 07.3 |
| REQ-008 | Lista 30 dias, 20 por vez | 07 · 07.1 |
| REQ-009 | Clique marca lido e abre o trabalho | 07 · 07.3 |
| REQ-010 | Marcar todas como lidas | 07 · 07.1 |
| REQ-011 | Resolução de Esperando você em 20 s | 07 · 07.2 |
| REQ-012 | Apagar com mais de 30 dias | 07 · 07.2 |
| REQ-013 | Painel vazio | 07 · 07.3 |
| REQ-014 | Link com código de 15 min | 05 · 05.1 |
| REQ-015 | `/start` vincula e liga a coluna | 05 · 05.1 |
| REQ-016 | Código expirado/usado | 05 · 05.1 |
| REQ-017 | Chat de outra conta; troca de chat | 05 · 05.1 |
| REQ-018 | Desconectar e `/parar` | 05 · 05.2 |
| REQ-019 | Texto sem vínculo; grupos ignorados | 05 · 05.2 |
| REQ-020 | Uma mensagem por pergunta com botões | 03 · 03.2 (texto), 04 · 04.3 (envio) |
| REQ-021 | Envio ao agente ao completar | 06 · 06.1 |
| REQ-022 | Recusas com frase | 06 · 06.1 |
| REQ-023 | Texto livre só por *reply* | 06 · 06.2 |
| REQ-024 | Edição das mensagens resolvidas | 06 · 06.3 |
| REQ-025 | Recusa por validação | 06 · 06.2 |
| REQ-026 | Pergunta secreta | 03 · 03.2 (mensagem), 06 · 06.1 (recusa) |
| REQ-027 | Pergunta longa demais | 03 · 03.2 |
| REQ-028 | Campos + texto do agente | 03 · 03.3 |
| REQ-029 | Permissão: título + "Decida no Flow Dev" | 03 · 03.2 |
| REQ-030 | Endereço por extenso | 03 · 03.2 |
| REQ-031 | Grade canal × grupo | 08 · 08.2 |
| REQ-032 | Salvar e aplicar ao pendente | 01 · 01.3 (serviço), 04 · 04.2 (despacho) |
| REQ-033 | Coluna desabilitada com motivo | 08 · 08.2 |
| REQ-034 | Telegram não configurado | 08 · 08.2 |
| REQ-035 | Aviso de falha do Telegram | 04 · 04.3 (gravação), 08 · 08.2 (tela) |
| NFR-01 | Canal não derruba transição | 02 · 02.1 |
| NFR-02 | Toque em 10 s; envio em 2 min–2 min 15 s | 04 · 04.2, 06 · 06.1 |
| NFR-03 | Privacidade | 03 · 03.1, 06 · 06.1, 07 · 07.1 |
| NFR-04 | Código de 192 bits, hash, uso único; token por env | 05 · 05.1 |
| NFR-05 | Acessibilidade do sino e da grade | 07 · 07.3, 08 · 08.2 |
| NFR-06 | Contador em 200 ms p95 com 1.000 itens | 07 · 07.1 |
| §9 Não muda | Resposta pela tela, secreta, e-mail, transições | 04 · 04.2 (V-13b), 06 · 06.3 (V-13a), 08 · 08.3 (V-13c) |
| §14 Migration | 0065 + backfill + rollback | 01 · 01.1 |
| §19 Logs | Eventos de log novos | 05 · 05.2, 06 · 06.1 |
| §20 Rollout | `.env.example`, `.env.e2e`, spec de e-mail | 03 · 03.1, 08 · 08.3 |
| B-01 | Respondida durante os 2 min | 04 · 04.1 |
| B-02 | Tela e Telegram ao mesmo tempo | 06 · 06.1 |
| B-03 | Chat desconectado | 06 · 06.1 |
| B-04 | Duas perguntas seguidas | 06 · 06.2 |
| B-05 | Grupo | 05 · 05.2 |
| B-06 | Bot bloqueado | 04 · 04.3 |
| B-07 | Worker parado | 05 · 05.2 |
| B-08 | Toque duplicado | 06 · 06.1 |
| B-09 | Trabalho apagado | 07 · 07.1 |
| B-10 | Conflito de polling | 03 · 03.1 (cliente), 05 · 05.2 (laço) |
| B-11 | App desligada com não lidos | 07 · 07.1 |
| V-01a–V-01f | Recorder multicanal | 02 · 02.1 |
| V-01g–V-01h | Texto do agente nos pontos atuais | 02 · 02.2 |
| V-02a–V-02e | EV-20/21 | 02 · 02.4 |
| V-03a–V-03d | EV-17/18/19 | 02 · 02.3 |
| V-04a–V-04f | Relevância | 04 · 04.1 |
| V-05a–V-05c, V-05f–V-05h | Serviço e router da caixa | 07 · 07.1 |
| V-05d–V-05e | Resolução e limpeza | 07 · 07.2 |
| V-05i–V-05k | Componentes do sino | 07 · 07.3 |
| V-06a–V-06f, V-06j | Código e vínculo | 05 · 05.1 |
| V-06g–V-06i | Laço: grupo, `/parar`, texto sem vínculo | 05 · 05.2 |
| V-07a–V-07f, V-07i | Mensagens do Telegram | 03 · 03.2 |
| V-07g–V-07h | Texto do agente no e-mail e aviso | 03 · 03.3 |
| V-08a, V-08b, V-08e–V-08i, V-08l–V-08n | Toques e recusas | 06 · 06.1 |
| V-08c, V-08d, V-08j, V-08k | Texto livre e validação | 06 · 06.2 |
| V-09a–V-09d | Sincronização | 06 · 06.3 |
| V-10a–V-10c, V-10e | Envio e novas tentativas | 04 · 04.3 |
| V-10d | Offset | 05 · 05.2 |
| V-10f | Sem vínculo / sem configuração | 04 · 04.2 |
| V-11a–V-11d, V-11g | Cliente HTTP | 03 · 03.1 |
| V-11e | 409 no laço | 05 · 05.2 |
| V-12a | Migration e rollback | 01 · 01.1 |
| V-12b, V-12h | Serviço de preferências | 01 · 01.3 |
| V-12c | Despacho respeita coluna | 04 · 04.2 |
| V-12d–V-12f | Página | 08 · 08.2 |
| V-12g | Router de preferências e Telegram | 08 · 08.1 |
| V-13a | Suítes de resposta pela tela | 06 · 06.3 |
| V-13b | Suítes do despacho de e-mail | 04 · 04.2 |
| V-13c | `notifications.spec.ts` | 08 · 08.3 |
| V-14 | Jornada do sino | 07 · 07.4 |
| V-15 | Jornada do Telegram | 08 · 08.3 |

## Foco de revisão
1. Pedido com 2 perguntas em que só uma foi respondida pelo Telegram → nada chega ao agente; a troca da escolha antes de completar substitui a anterior → teste em 06.1 (V-08b).
2. EV-02 de pergunta: pedido respondido, mas a sessão continua "perguntando" outro pedido → Telegram descarta, e-mail segue a regra da sessão → teste em 04.1 (V-04e).
3. Falha do ciclo `qa` → EV-19 e nunca EV-15; ciclo `review` segue com EV-15 → teste em 02.3 (V-03c, V-03d).
4. Toque cujo `from.id` não é o `chat_id` vinculado à conta dona da linha → recusa sem alterar nada → teste em 06.1 (V-08h).
5. EV-21 (Falhas) com a sessão continuada → item do app fica não lido; só Esperando você vira lido ao resolver → teste em 07.2 (V-05d).
