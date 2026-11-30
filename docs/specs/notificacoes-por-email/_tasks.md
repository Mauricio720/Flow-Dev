---
schema_version: "compozy.tasks/v2"
workflow: notificacoes-por-email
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
  edges:
    - from: task_01
      to: task_02
    - from: task_01
      to: task_04
    - from: task_02
      to: task_03
    - from: task_02
      to: task_05
    - from: task_04
      to: task_06
    - from: task_03
      to: task_06
---

# Tarefas: Notificações por e-mail sobre as etapas do trabalho

> **Spec:** [spec.md](spec.md) · **Data:** 2026-11-29 · **Total:** 6 tarefas, 21 mini-tarefas

## Objetivo
A operadora cadastra e confirma um endereço em "Notificações", e recebe pelo Resend, 2 min depois de cada transição do catálogo EV-01–16 e só se ela ainda for relevante, um e-mail com o link do trabalho.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Base de dados, catálogo e modelos de e-mail](task_01.md) | backend | medium | — | 3/3 | completed |
| [02 — Registro de eventos e regras de relevância](task_02.md) | backend | high | 3/3 | completed |
| [03 — Despacho, adaptador do Resend e worker](task_03.md) | backend | high | 4/4 | completed |
| [04 — Preferências, confirmação e router](task_04.md) | backend | medium | 3/3 | completed |
| [05 — Pontos de registro nas transições](task_05.md) | backend | high | 02 | 4/4 | completed |
| [06 — Página Notificações, páginas de link e jornada e2e](task_06.md) | frontend | medium | 03, 04 | 4/4 | completed |

**Ondas:** 1) 01 · 2) 02 e 04 em paralelo · 3) 03 e 05 em paralelo · 4) 06.
**Podem rodar em paralelo:** 02 e 04 (depois de 01); 03 e 05 (depois de 02). Arquivos disjuntos, exceto `infra/notificationComposition.ts`, que 03 cria e 04 estende: quem chegar depois faz o merge.

> Gerado sem a etapa de aprovação do plano, conforme o pedido ("salve os arquivos e pare para minha revisão"). Revise a quebra antes de iniciar.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/notificacoes-por-email`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 03.1 de `task_03.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção abaixo.
5. **Se REPROVADO:** o prompt de correção vira uma rodada de correções; depois, nova revisão final.

## Revisão final
- 2026-11-30 · review-001 · REPROVADO (2 bloqueantes) · critical · 3 lotes · reviews/review-001.md
- 2026-11-30 · review-002 · APROVADO COM RESSALVAS (1 menor, 3 de spec) · low · 1 lote · reviews/review-002.md

## Restrições globais
- Regras de `.claude/rules/code-standards.md`: `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem comentários, sem linhas em branco dentro de funções, constantes nomeadas.
- Textos de tela e de e-mail em português, exatamente como na spec (REQ-003, REQ-005, REQ-006, REQ-020, §7 assuntos).
- Registrar notificação nunca lança para o serviço da transição (NFR-01) e não muda resultado, ordem nem tempo da transição (§9).
- Endereço nunca em logs, em `last_error` nem na linha de `notification_deliveries` (NFR-03, §14).
- Tokens: ≥ 128 bits aleatórios, guardados só como hash (NFR-04).
- Login pelo GitHub não muda: continua `read:user` e e-mail sintético (§9, DEC-03).
- Testes de integração em `packages/api/test/*.test.ts` (Postgres descartável, sem `TEST_DATABASE_URL`); migration nova registrada em `packages/api/test/databaseMigrations.ts`.
- Verificação proporcional (AGENTS.md): durante a mini-tarefa, só o arquivo de teste afetado e o typecheck do pacote; suíte completa ao fechar cada tarefa; `pnpm build` e Playwright só na task_06.
- Nada de teste manual nas tarefas. Fica de fora das tarefas (spec §22 "Sem prova automática"): entrega real pelo Resend e disparo real das transições por agentes; o teste manual fica para depois de todas as tarefas.

## Premissas e bloqueios
- **Número da migration:** `0064_notifications`. Na `main` desta branch a última é a `0063`; `0061`/`0062` (Issues #16/#25) ainda não estão aqui. Confira de novo antes de gerar (task_01).
- **EV-06/EV-07/EV-09 "fim de turno":** a spec não nomeia o arquivo exato do fim de turno; a task_05 localiza o ponto em `sessionSignals.ts`/captura de artefatos e registra o arquivo real no Registro de execução e na spec (Definição de pronto pede a spec atualizada).
- Nenhum bloqueio aberto na spec ("Questões em aberto: nenhuma").
- Arquivos gerados sem aprovação prévia do plano, conforme o pedido ("salve e pare para minha revisão"); a revisão do plano acontece sobre estes arquivos.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | salvar pendente + link 24 h | 04 · 04.1 |
| REQ-002 | confirmar com a conta dona | 04 · 04.1 |
| REQ-003 | link inválido/expirado | 04 · 04.1 |
| REQ-004 | destino anterior mantido | 04 · 04.1 |
| REQ-005 | endereço inválido | 01 · 01.2 |
| REQ-006 | limite 5/h | 04 · 04.1 |
| REQ-007 | registro único por ocorrência | 02 · 02.1 |
| REQ-008 | atraso de 2 min | 03 · 03.2 |
| REQ-009 | "Cancela se" | 02 · 02.2, 02.3 |
| REQ-010 | operadora mudou | 03 · 03.2 |
| REQ-011 | sem endereço/desligado | 03 · 03.2 |
| REQ-012 | novas tentativas | 03 · 03.3 |
| REQ-013 | desistência + data da falha | 03 · 03.3 |
| REQ-014 | apagar aviso | 03 · 03.3 |
| REQ-015 | vencimento 24 h | 03 · 03.2 |
| REQ-016 | transição não falha | 02 · 02.1 |
| REQ-017 | primeira confirmação liga tudo | 04 · 04.1 |
| REQ-018 | interruptores | 04 · 04.2 |
| REQ-019 | desativar pelo rodapé | 04 · 04.3 |
| REQ-020 | servidor não configurado | 06 · 06.1 |
| REQ-021 | conteúdo do e-mail | 01 · 01.3 |
| REQ-022 | PT, HTML e texto | 01 · 01.3 |
| §7 catálogo EV-01–16 | códigos, grupos, assuntos | 01 · 01.2 |
| EV-01, EV-12 | planejamento | 05 · 05.1 |
| EV-02, EV-03, EV-04, EV-13 | sessão e cartões | 05 · 05.2 |
| EV-06, EV-07, EV-09 | fins de turno | 05 · 05.3 |
| EV-05, EV-08, EV-10, EV-11, EV-14, EV-15, EV-16 | review, plano, publicação | 05 · 05.4 |
| §7 ações próprias não notificam | parar, pausar, aceitar | 05 · 05.4 |
| §7 Confirmação sem atraso | due_at = now | 04 · 04.1 |
| §7 Estados da página | none/pending/confirmed | 06 · 06.1 |
| §7 Desativar só o geral | grupos mantidos | 04 · 04.3 |
| B-01 | claim liberado | 03 · 03.2 |
| B-02 | perguntas repetidas | 02 · 02.1 |
| B-03 | worker volta após 3 h | 03 · 03.2 |
| B-04 | 3× 429 | 03 · 03.3 |
| B-05 | trabalho apagado | 02 · 02.3 |
| B-06 | rodapé após religar | 06 · 06.2 |
| B-07 | confirmação sem login | 06 · 06.2 |
| B-08 | duas abas | 04 · 04.1 |
| §9 não muda (transição, login, tela) | — | 02 · 02.1 (transição); 06 · 06.4 (tela/login: sem mudança em `auth.ts`) |
| NFR-01 | registro engolido | 02 · 02.1 |
| NFR-02 | prazo 2 min–2 min 15 s; confirmação ≤ 15 s | 03 · 03.4 (intervalo de 5 s) |
| NFR-03 | sem endereço em log | 03 · 03.4 |
| NFR-04 | tokens 128 bits + hash | 04 · 04.1 |
| NFR-05 | acessibilidade | 06 · 06.1 (página); 01 · 01.3 (e-mail) |
| §14 migration + rollback | tabelas | 01 · 01.1 |
| §19 logs | eventos do worker e do recorder | 03 · 03.4 |
| §20 sem variáveis → `not_configured` | worker | 03 · 03.4 |
| DEC-04 | fetch sem SDK | 03 · 03.1 |
| DEC-05 | worker próprio no `dev` | 03 · 03.4 |
| V-01a–d | endereço | 01 · 01.2 |
| V-01e–f | migration e DAOs | 01 · 01.1 |
| V-02a–h | confirmação | 04 · 04.1 |
| V-02i | interruptores | 04 · 04.2 |
| V-03a–d | recorder | 02 · 02.1 |
| V-04 | transição com recorder que lança | 02 · 02.1 |
| V-05a–c | planejamento | 05 · 05.1 |
| V-06a–h | sessão, cartões, capturas | 05 · 05.2 (a,b,c,g), 05.3 (d,e,f,h) |
| V-07a–i | review, plano, publicação | 05 · 05.4 |
| V-08a–c | relevância | 02 · 02.2 (EV-01–08), 02.3 (EV-09–16, B-05) |
| V-09a–f | despacho | 03 · 03.2 |
| V-10a–d | novas tentativas | 03 · 03.3 |
| V-11a–d | adaptador Resend | 03 · 03.1 |
| V-12a–f | modelos de e-mail | 01 · 01.3 |
| V-13a–c | unsubscribe e router | 04 · 04.2, 04.3 |
| V-13d–f | página Notificações | 06 · 06.1 |
| V-13g–i | páginas de link | 06 · 06.2 |
| V-14 infra | fake Resend + worker no e2e | 06 · 06.3 |
| V-14 | jornada e2e | 06 · 06.4 |

## Foco de revisão
1. Mesma pergunta registrada por dois caminhos (sinal e captura) → uma linha só, pela `occurrence_key` → teste em 02.1 (V-03a).
2. Usuário abre o link de unsubscribe por GET (pré-carregamento do cliente de e-mail) → nada muda até o POST da confirmação → 04.3 (V-13c).
3. Endereço trocado entre o enfileiramento e o envio de um evento → vai para o endereço confirmado atual, lido na hora → 03.2 (V-09f).
4. Pausa do plano pela operadora vs. pelo sistema → só a do sistema gera EV-14 → 05.4 (V-07f).
5. Erro 422 do Resend → `failed` na 1ª tentativa, sem nova tentativa → 03.3 (V-10c).
