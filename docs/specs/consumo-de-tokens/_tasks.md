---
schema_version: "compozy.tasks/v2"
workflow: consumo-de-tokens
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
      to: task_03
    - from: task_01
      to: task_04
    - from: task_03
      to: task_05
    - from: task_04
      to: task_06
---

# Tarefas: Consumo de tokens e limites das assinaturas

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-16 · **Total:** 6 tarefas, 18 mini-tarefas
> Gerado sem aprovação prévia do plano, a pedido do usuário ("salve os arquivos e pare para minha revisão"). A revisão destes arquivos substitui essa aprovação.

## Objetivo
"Contas de IA" e "Contas deste trabalho" mostram os limites das assinaturas (lidos a cada 2 min pelos CLIs), e o diálogo de cada sessão mostra os tokens gastos.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Dados de limites e tokens (migration 0069)](task_01.md) | backend | medium | — | 2/2 | completed |
| [02 — Leitura dos limites no serviço de sessões](task_02.md) | backend | high | 01 | 4/4 | completed |
| [03 — API de limites com visibilidade](task_03.md) | backend | high | 01 | 2/2 | completed |
| [04 — Tokens por sessão no runtime e no worker](task_04.md) | backend | high | 01 | 4/4 | completed |
| [05 — Telas de limites](task_05.md) | frontend | medium | 03 | 4/4 | completed |
| [06 — Tokens no diálogo da sessão](task_06.md) | frontend | medium | 04 | 2/2 | completed |

**Ondas:** 1) 01 · 2) 02, 03 e 04 em paralelo · 3) 05 (depois de 03) e 06 (depois de 04) em paralelo.
02 e 04 mexem em pastas diferentes (`usage-limits/` × `infra/terminal/` e `sessionHandlers`); só 02 altera `infra/sessionWorkerParts.ts`.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada a qualquer momento: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/consumo-de-tokens`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados por comando. Repita a partir do passo 1.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final" abaixo.
5. **Se REPROVADO:** o prompt de correção do relatório vira uma rodada de correções; depois, nova revisão final.

## Revisão final
- 2026-12-16 · review-001 · APROVADO COM RESSALVAS (3 menores) · low · 2 lotes · reviews/review-001.md
- 2026-12-16 · review-002 · APROVADO · low · 0 lotes · reviews/review-002.md

## Restrições globais
- Seguir `.agents/rules/code-standards.md`: sem comentários, `.ts` ≤ 100 linhas, funções ≤ 30 linhas, ≤ 3 parâmetros, sem linhas em branco dentro de funções, constantes para números e textos mágicos.
- Skills: `layered-backend` (tarefas 01–04), `trpc-nextjs` (03), `nextjs-folder-structure` (05, 06), `e2e-environment` (05.4, 06.2), `software-testing` (todas).
- Textos de tela em pt-BR, exatamente como na spec. A janela de 5 h nunca se chama "sessão" (RN-01).
- Nenhuma credencial lida ou guardada; nada de identidade, e-mail, `accountId` do provedor ou plano gravado (NFR-01).
- Verificação proporcional (AGENTS.md): durante a tarefa, só os arquivos de teste afetados e o typecheck do pacote; suíte completa do pacote uma vez no fim da tarefa. `test:integration` sem `TEST_DATABASE_URL`. Antes do primeiro Playwright e depois da migration: `pnpm --dir apps/web e2e:prepare`.
- Sem testes manuais: a consulta real às contas fica para o teste manual do usuário depois de todas as tarefas.

## Premissas e bloqueios
- **Q-01 (aberta, não bloqueia):** seguimos a sugestão da spec: "Semana · Opus" e "Semana · Sonnet"; quando `model_scoped[].display_name` existir, "Semana · <display_name>". Afeta 02.1 e 05.1.
- **Fora das tarefas, de propósito:** o item "Sem prova automática" da §22 (consulta real com as contas reais e peso dos processos) fica para o teste manual do usuário.

## Matriz de cobertura
| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| §14 / DEC-04 | migration 0069, tabela + colunas | 01 · 01.1 |
| REQ-001 | ciclo de 2 min | 02 · 02.4 |
| REQ-002 | guardar leitura | 01 · 01.2 |
| REQ-003 | falha mantém números | 02 · 02.3 |
| REQ-004 / DEC-01 | leitura sem gastar tokens | 02 · 02.2 |
| REQ-005 | deslogada/removida | 03 · 03.1 |
| REQ-006, REQ-007, RN-01, RN-02 | janelas e rótulos | 02 · 02.1 |
| REQ-008, REQ-009, REQ-010, RN-03 | leitura/falha/pendente na tela | 05 · 05.1 |
| REQ-011, REQ-012 | uso adicional (mapeado em 02.1, exibido aqui) | 05 · 05.1 |
| REQ-013 | cartão do login padrão | 05 · 05.2 |
| REQ-014, REQ-015 | resumo no trabalho + busca a cada 30 s | 05 · 05.3 |
| REQ-016, RN-04 | totais de tokens | 04 · 04.1 |
| REQ-017, REQ-019, REQ-021 | linha de tokens | 06 · 06.1 |
| REQ-018 | atualização em até 5 s | 06 · 06.2 |
| REQ-020, RN-05 | retomada não diminui | 04 · 04.3 |
| RN-06, §18 | visibilidade | 03 · 03.1 |
| RN-07 | quem é lido | 02 · 02.3 |
| NFR-01 | privacidade | 02 · 02.1 |
| NFR-02, NFR-04 | ciclo sequencial, 20 s, isolado | 02 · 02.3 |
| NFR-03 | leitura ≤ 300 ms | 03 · 03.2 |
| NFR-05 | acessibilidade | 05 · 05.1 |
| §9 | não muda | 01 · 01.2 (versão), 02 · 02.4 (catálogo), 04 · 04.3 (sessão) |
| §19 | logs | 02 · 02.3, 04 · 04.3 |
| §20 / §24 | PRODUCT.md e spec atualizados | 06 · 06.2 |
| V-01a–V-01h | mapeadores de janelas | 02 · 02.1 |
| V-02a–V-02f | mapeadores do uso adicional | 02 · 02.1 |
| V-03a–V-03f, V-03g | refresher e step | 02 · 02.3 (a–f), 02.4 (g) |
| V-04a–V-04f | DAO de limites | 01 · 01.2 |
| V-05a–V-05f | serviço e router | 03 · 03.1 |
| V-06a–V-06e | probes | 02 · 02.2 |
| V-07a–V-07e | mapeadores de tokens | 04 · 04.1 |
| V-08a–V-08f | handler + DAO de sessões | 04 · 04.3 |
| V-09a–V-09c, V-09d | handler no runtime e roteiro | 04 · 04.2 (a–c), 04.4 (d) |
| V-10a–V-10j | painel de limites | 05 · 05.1 (a–h), 05.2 (i–j) |
| V-11a–V-11c | resumo no trabalho | 05 · 05.3 |
| V-12a–V-12e | linha de tokens | 06 · 06.1 |
| V-13a–V-13c | e2e Contas de IA | 05 · 05.4 |
| V-14a–V-14b | e2e tokens | 06 · 06.2 |
| V-15a–V-15b | desempenho da leitura | 03 · 03.2 |
| V-16a–V-16b | não muda | 01 · 01.2 (a) / 02 · 02.4 (b) |

## Foco de revisão
1. Codex com cache dentro da entrada e entrada informada menor que o cache → "Entrada" 0 e log, nunca negativo → V-07d em 04.1.
2. Retomada em que o primeiro total vem menor que o guardado, seguida de outro total da mesma execução → base aplicada uma vez só → V-08b/V-08c em 04.3.
3. Falha depois de uma leitura boa → `limits` e `read_at` mantidos, tela mostra números + aviso → V-04c em 01.2 e V-10e em 05.1.
4. Pessoa sem contas abrindo "Contas de IA" com contas de Ana na mesma máquina → só o login padrão → V-05b em 03.1 e V-13c em 05.4.
5. Ciclo ainda rodando quando o próximo disparo chega → sai sem abrir CLI → V-03e em 02.3.
