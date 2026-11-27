---
schema_version: "compozy.tasks/v2"
workflow: lista-em-andamento-por-atividade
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
  edges:
    - from: task_01
      to: task_02
    - from: task_02
      to: task_03
    - from: task_03
      to: task_05
    - from: task_04
      to: task_05
---

# Tarefas: Lista Em andamento por atividade

> **Spec:** [spec.md](spec.md) · **Data:** 2026-11-27 · **Total:** 5 tarefas, 14 mini-tarefas, 4 ondas

## Objetivo
Ordenar os trabalhos pela atividade real e apresentar etapa, estado, frase e última atualização, com recarga visível a cada 15 segundos.

## Estado

| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Última atividade, ordem e cursor](task_01.md) | backend | high | — | 2/2 | completed |
| [02 — Etapa e andamento em lote](task_02.md) | backend | high | 01 | 4/4 | completed |
| [03 — Selo, frase e data da última atividade na lista](task_03.md) | frontend | medium | 02 | 3/3 | completed |
| [04 — Atualização periódica da lista](task_04.md) | frontend | medium | — | 3/3 | completed |
| [05 — Jornada integrada e desempenho da consulta completa](task_05.md) | test | high | 03, 04 | 2/2 | completed |

**Ondas:** 1: 01 + 04; 2: 02; 3: 03; 4: 05. A tarefa 04 é independente dos campos novos e pode avançar em paralelo com 01, 02 ou 03: altera hook/reducer e testes próprios. A tarefa 03 altera componentes e apresentação, sem editar o hook/reducer da 04. Tarefas 01/02 compartilham contrato e consulta, por isso são sequenciais.

## Como executar (controle)

Esta entrega é apenas documental. A pessoa usuária pediu salvar os arquivos e parar para revisão; essa instrução substitui a espera por aprovação antes da geração dos arquivos. Nenhuma implementação está autorizada por estes documentos.

Veja o progresso: `rtk python3 -I .agents/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/lista-em-andamento-por-atividade`.

1. Após a revisão e autorização, escolha uma tarefa pending cujas dependências estejam completed. Comece por 01.1; 04.1 também está liberada no grafo.
2. Em sessão nova, peça uma mini-tarefa ou uma tarefa inteira. Altere status para in_progress no arquivo e nesta tabela; implemente uma mini-tarefa por vez. Marque [x] somente após seu Pronto quando passar e registre comandos, resultados e desvios no Registro de execução.
3. Feche como completed somente após todas as mini-tarefas e critérios provados; sincronize tabela e contagem. Suítes completas do pacote alterado rodam uma vez ao fechar cada tarefa; durante o trabalho rode só testes afetados e typecheck agrupado.
4. Quando todas estiverem completed, execute **spec-conformance** uma vez sobre a feature inteira. Grave relatório em reviews/ e uma entrada em Revisão final. Não há reviews individuais por tarefa.
5. Se REPROVADO, aplique o prompt de correção e faça nova revisão final; aceite ressalvas somente por decisão da pessoa usuária.

## Revisão final

- 2026-11-27 · review-001 · REPROVADO (0 bloqueantes, 1 importante, 5 menores, 2 de spec) · reviews/review-001.md
- 2026-11-27 · review-002 · APROVADO COM RESSALVAS (0 bloqueantes, 0 importantes, 2 menores, 2 de spec) · reviews/review-002.md

## Restrições globais

- Leia AGENTS.md/CLAUDE.md, instruções aninhadas e `.agents/rules/code-standards.md`; `.ts`/classes ≤ 100 linhas, funções ≤ 30, até 3 parâmetros, sem comentários dispensáveis e sem linhas vazias internas às funções. Divida testes/fixtures grandes por comportamento.
- Skills de implementação: layered-backend, trpc-nextjs, nextjs-folder-structure conforme a camada. Todos os testes seguem `.agents/skills/software-testing/SKILL.md` e sua referência escolha-e-desenho; E2E segue e2e-environment e `.agents/rules/e2e-testing.md`.
- No web leia PRODUCT.md, DESIGN.md e o guia pertinente em apps/web/node_modules/next/dist/docs/ antes de escrever código; preserve tokens e limites da feature.
- Prefixe comandos de shell com rtk, conforme /home/mauricio/.codex/RTK.md.
- Sem migration, flag, coluna persistida ou escrita nova. Se performance exigir desnormalização, registre resultado e solicite nova DEC; não amplie esta spec por conta própria.
- `assignedIssues.active`: entrada e erros preservados; saída aditiva conforme §15; stage do item continua planningStatus. Cursores activityAt/id continuam vinculados a projeto, pessoa e filtro. Cursores antigos são inválidos.
- Contratos tipados chegam ao web via RouterOutputs. Atualize factories de teste no mesmo passo para manter typecheck e testes existentes válidos; não altere os oráculos de comportamento para acomodar a mudança.
- API `test/` usa Postgres real e `--config vitest.integration.config.ts`; src/**/*.test.ts usa config padrão. Não defina TEST_DATABASE_URL localmente. Não simule o banco para SQL, paginação ou leitura batch.
- Nenhum teste manual, fixme ou skip serve como prova. Relógio e timestamps explícitos; dublês web restritos ao transporte. Não aumente timeouts nem reduza workers para esconder lentidão.
- Antes do primeiro Playwright da sessão, rode `rtk pnpm --dir apps/web e2e:prepare`; execute só e2e/active-work.spec.ts, na porta 3100 com GitHub falso. Build e gates finais estão na tarefa 05.
- Fora do escopo: rascunhos, fila não reivindicada, publicação/PR, novos filtros e push em tempo real. Página individual mantém comportamento. Sugestões da spec não viram tarefas.
- Preserve mudanças locais preexistentes de outras atividades. Esta geração só altera _tasks.md e task_NN.md desta pasta; spec.md permanece intacta.

## Premissas e bloqueios

Nenhuma pendência bloqueante na spec. O status "Em revisão" é preservado; gerar a quebra não aprova a spec nem inicia execução.

- P-01 (04): RN-04/§16 substitui a lista pelos primeiros min(itens exibidos, 50), com novo nextCursor; itens além de 50 voltam por Carregar mais.
- P-02 (04): vazio usa a página padrão de 20, porque limit 0 é inválido; falhas periódicas continuam silenciosas.
- P-03 (03): os papéis de §2 são por identidade. Em Do projeto, itens próprios usam Aguardando você; terceiros usam Aguardando a pessoa operadora. A rota dispõe de getAuthSession no servidor; não se altera contrato da API para isso.
- P-04 (03): revisão failed usa o título fixo "Parada por falha na rodada N", sem motivo bruto, compatível com §15 e privacidade. Não ampliar o resumo com conteúdo de erro.
- P-05 (03): frases usam nome do agente (Claude Code/Codex), sem modelo nem esforço, pois o contrato entrega só agente.
- P-06 (01): mapeamento das fontes RN-01 em colunas está na tarefa 01; updated_at de operação plan ainda ativa não conta como atividade, pois o pulso também o altera. Versionamento conta capturas de spec/tarefas conforme as fontes descritas.
- P-07 (02): usar estado persistido da sessão, sem chamar expireUnconfirmed, que grava. Preservar manifestInvalid para conjunto ilegível.
- A sensação de ordem com Claude/Codex reais (§22, sem prova automática) foi excluída das tarefas; fica para a avaliação da pessoa usuária.

## Matriz de cobertura

Cada requisito/regra tem um único responsável abaixo. Outras tarefas podem consumir seu contrato ou provar a integração sem duplicar a propriedade. NC-01…NC-06 identificam os seis itens sem ID de §9; DOD-01 identifica o gate de §24. O-1→US-01, O-2/O-3→US-02 e O-4→US-04. As premissas de §11 são consumidas pela tarefa 02; §18 preserva acesso em NC-01; §19 preserva leitura sem efeitos em P-07; §20 está em NC-06.

| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001 | Ordem por atividade nos dois filtros | 01 · 01.2 |
| REQ-002 | Todas as fontes de atividade | 01 · 01.1 |
| REQ-003 | Desempate decrescente por id do claim | 01 · 01.2 |
| REQ-004 | Paginação estável sem atividade entre buscas | 01 · 01.2 |
| RN-01 | Fontes e exclusão de pulso/captura | 01 · 01.1 |
| DEC-02 | Última atividade calculada, sem coluna | 01 · 01.1 |
| DEC-03 | Keyset com valor variável | 01 · 01.2 |
| US-01 | Cenários 1, 2 e 3: ordem e 20 + 5 itens | 01 · 01.2 |
| B-01 | Sem planejamento: Planejamento/Pendente; data fallback produzida em 01 e texto em 03 | 02 · 02.1 |
| NC-01 | §9: claimed, projeto, pessoa, acesso e binding preservados | 01 · 01.2 |
| NC-06 | §9/§20: cursor antigo inválido; sem migration/flag | 01 · 01.2 |
| REQ-006 | Etapa escolhida no servidor | 02 · 02.1 |
| REQ-007 | Estado das abas, consumido em rótulos pela tarefa 03 | 02 · 02.1 |
| REQ-013 | Conjunto ilegível isolado: Tarefas com tasks null | 02 · 02.3 |
| RN-02 | Prioridade das seis linhas | 02 · 02.1 |
| NFR-02 | Leitura batch sem consultas por item | 02 · 02.4 |
| NFR-04 | Apenas dados estruturados sem conteúdo privado | 02 · 02.2 |
| DEC-01 | Regra no servidor reproduz página | 02 · 02.1 |
| B-03 | Só sessão com falha de abertura | 02 · 02.1 |
| B-04 | Revisão encerrada não vence sessão nova | 02 · 02.2 |
| NC-05 | §9: página individual e fila sem mudança de comportamento | 02 · 02.2 |
| REQ-008 | Frase de cada etapa e vocabulário por pessoa | 03 · 03.1 |
| REQ-009 | Contadores pelo estado atual | 03 · 03.2 |
| REQ-010 | Atualizada em e reivindicada em | 03 · 03.2 |
| RN-03 | Textos por etapa e leitor | 03 · 03.1 |
| NFR-03 | Selo textual e time com ISO | 03 · 03.2 |
| US-02 | Cenários 1–4: selo e frase | 03 · 03.1 |
| US-03 | Cenários 1–2: datas diferentes e iguais | 03 · 03.2 |
| NC-02 | §9: título/link/número/rota/pessoa/data preservados | 03 · 03.2 |
| NC-03 | §9: planejamento mantém selo e frase atuais | 03 · 03.1 |
| REQ-005 | Deduplicar item movido entre páginas | 04 · 04.1 |
| REQ-011 | Polling visível e foco | 04 · 04.2 |
| REQ-012 | Falha periódica silenciosa; erro explícito visível | 04 · 04.3 |
| RN-04 | Intervalo 15 s; recarga até 50 | 04 · 04.2 |
| US-04 | Cenários 1–3: atualização/visibilidade/falha | 04 · 04.2 |
| B-02 | Item movido aparece uma vez e volta na recarga | 04 · 04.1 |
| B-05 | Vazio permanece com texto atual e sem erro periódico | 04 · 04.3 |
| B-06 | Mais de 50: novo cursor permite carregar restante | 04 · 04.2 |
| B-07 | Último filtro vence resposta atrasada | 04 · 04.3 |
| NC-04 | §9: mensagens de vazio e falha preservadas | 04 · 04.3 |
| NFR-01 | p95 ≤ 500 ms, 20 × 5.000 eventos | 05 · 05.2 |
| DOD-01 | §24: gates finais e review integral | 05 · 05.2 |
| V-01a, V-01b, V-01c, V-01d, V-01e | Casos concretos expandidos em Testes atribuídos | 01 · 01.1 |
| V-01f, V-01g, V-01h, V-01i, V-02a, V-02b, V-02c, V-12a | Casos concretos expandidos em Testes atribuídos | 01 · 01.2 |
| V-03a, V-03b, V-03c, V-03d, V-03e, V-03f, V-03g, V-03h | Casos concretos expandidos em Testes atribuídos | 02 · 02.1 |
| V-04a, V-04b, V-04g, V-04h, V-04i | Casos concretos expandidos em Testes atribuídos | 02 · 02.2 |
| V-04c, V-04d, V-04e | Casos concretos expandidos em Testes atribuídos | 02 · 02.3 |
| V-04f | Casos concretos expandidos em Testes atribuídos | 02 · 02.4 |
| V-05a, V-05b, V-05c, V-05d, V-05e, V-05f, V-05g, V-12b | Casos concretos expandidos em Testes atribuídos | 03 · 03.1 |
| V-06a, V-06b, V-07a, V-07b | Casos concretos expandidos em Testes atribuídos | 03 · 03.2 |
| V-05h | Casos concretos expandidos em Testes atribuídos | 03 · 03.3 |
| V-09a, V-09b | Casos concretos expandidos em Testes atribuídos | 04 · 04.1 |
| V-08a, V-08b, V-08c, V-08d | Casos concretos expandidos em Testes atribuídos | 04 · 04.2 |
| V-08e, V-08f, V-08g, V-12c | Casos concretos expandidos em Testes atribuídos | 04 · 04.3 |
| V-10a | Casos concretos expandidos em Testes atribuídos | 05 · 05.1 |
| V-11a | Casos concretos expandidos em Testes atribuídos | 05 · 05.2 |

As linhas V-01…V-12 da spec foram expandidas nos IDs com sufixos acima. Cada cenário, resultado e fronteira real está no arquivo da tarefa responsável. Nenhum ID é atribuído a duas tarefas.

## Foco de revisão

1. Timestamps com microssegundos → ordem real preservada e paginação sem lacunas → V-02c em 01.2.
2. Pulso/captura de sessão e heartbeat de planejamento → não alteram a atividade → V-01e em 01.1.
3. Manifesto ilegível em uma página mista → só aquele item fica sem contagem, mantendo log do problema → V-04d em 02.3.
4. Operadora vendo os próprios trabalhos em Do projeto → vocabulário por identidade → V-05h em 03.3.
5. Resposta periódica atrasada ou intervalo durante uma ação explícita → último filtro e ação da pessoa preservados → V-08f/V-08g em 04.3.
