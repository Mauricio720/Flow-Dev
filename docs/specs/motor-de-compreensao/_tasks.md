---
schema_version: "compozy.tasks/v2"
workflow: motor-de-compreensao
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
    - id: task_09
      file: task_09.md
    - id: task_10
      file: task_10.md
  edges:
    - from: task_01
      to: task_02
    - from: task_01
      to: task_05
    - from: task_02
      to: task_04
    - from: task_03
      to: task_04
    - from: task_05
      to: task_06
    - from: task_02
      to: task_07
    - from: task_06
      to: task_07
    - from: task_04
      to: task_08
    - from: task_07
      to: task_08
    - from: task_04
      to: task_09
    - from: task_07
      to: task_09
    - from: task_08
      to: task_10
    - from: task_09
      to: task_10
---

# Tarefas: Motor de compreensão

> **Spec:** [spec.md](spec.md) · **Apêndice:** [contrato.md](contrato.md) · **Data:** 2026-12-25 · **Total:** 10 tarefas, 46 mini-tarefas, 133 casos de teste

## Objetivo
O Skill Human explica cada documento com uma composição própria, conferida contra a fonte e legível mesmo quando algo falha, e o mesmo motor já lê spec, tarefa, revisão e QA em exemplos de desenvolvimento.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Contrato v2 e conversão da versão anterior](task_01.md) | backend | high | — | 4/4 | completed |
| [02 — Conferências da leitura e da composição](task_02.md) | backend | critical | 01 | 6/6 | completed |
| [03 — Fonte das instruções e perfis](task_03.md) | backend | high | — | 3/3 | completed |
| [04 — Leitura e composição pela IA](task_04.md) | backend | high | 02, 03 | 5/5 | completed |
| [05 — Renderer — seções, evidências e módulos de leitura](task_05.md) | frontend | high | 01 | 5/5 | completed |
| [06 — Renderer — módulos interativos](task_06.md) | frontend | high | 05 | 6/6 | completed |
| [07 — Banco, abertura na v2 e tela do Skill Human](task_07.md) | backend | high | 02, 06 | 4/4 | completed |
| [08 — Worker em duas etapas](task_08.md) | backend | critical | 04, 07 | 5/5 | completed |
| [09 — Exemplos gerados e página de desenvolvimento](task_09.md) | frontend | high | 04, 07 | 4/4 | completed |
| [10 — Documentação, relatório e jornadas ponta a ponta](task_10.md) | test | medium | 08, 09 | 4/4 | completed |

| Onda | Tarefas | O que fica pronto |
|---|---|---|
| 1 | 01, 03 | Contrato v2; fonte das instruções e perfis |
| 2 | 02, 05 | Conferências; base da tela nova |
| 3 | 04, 06 | Duas etapas de IA e o primeiro exemplo real; módulos interativos |
| 4 | 07 | Migration e Skill Human na tela nova, com as experiências antigas |
| 5 | 08, 09 | Geração em duas etapas; nove exemplos e a página |
| 6 | 10 | Documentos, relatório e a rodada única de e2e |

**Podem rodar em paralelo:** 01 e 03; 02 e 05; 04 e 06; 08 e 09. A pasta de trabalho é a mesma: para rodar em paralelo de verdade, use um worktree por tarefa. A 02.1 e a 03 tocam `guideBundle.ts`: termine a 03 antes da 02.

## Como executar (controle)
Veja o progresso e a próxima mini-tarefa liberada: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/motor-de-compreensao`.

1. **Escolha** a próxima tarefa liberada: `pending`, e todas as de que ela depende estão `completed`.
2. **Implemente** numa sessão nova: "implemente a mini-tarefa 02.1 de `docs/specs/motor-de-compreensao/task_02.md`" (ou a tarefa inteira). O implementador:
   - muda o `status` para `in_progress`, no arquivo e na tabela acima;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa** como `completed` quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso comprovados por comando.
4. **Revisão final, uma vez, depois de todas as tarefas:** "revise a feature contra a spec" com **spec-conformance**. O veredito vai para `reviews/` e para a seção "Revisão final".
5. **Se REPROVADO:** o prompt de correção vira uma rodada de correções; depois, nova revisão final. A feature está pronta quando a revisão estiver APROVADO, ou APROVADO COM RESSALVAS aceito por você.

Arquivos gerados sem a etapa de aprovação do plano, a pedido ("salve e pare para minha revisão").

## Revisão final
<!-- Uma linha por revisão: data · relatório · veredito. -->
- 2026-12-25 · review-001 · REPROVADO (5 bloqueantes, 10 importantes, 7 menores) · critical · 5 lotes · reviews/review-001.md
- 2026-12-25 · review-002 · REPROVADO (1 bloqueante, 7 importantes, 5 menores) · high · 4 lotes · reviews/review-002.md
- 2026-12-25 · review-003 · REPROVADO (1 importante, 3 menores) · high · 2 lotes · reviews/review-003.md
- 2026-12-25 · review-004 · APROVADO (0 achados) · low · 0 lotes · reviews/review-004.md

## Restrições globais
- **Código:** `.agents/rules/code-standards.md`: sem comentários; arquivos `.ts` até 100 linhas; funções até 30 linhas, 3 parâmetros e sem linhas em branco; constantes nomeadas.
- **Textos** de tela, erros e avisos em português do Brasil, com as frases exatas da spec.
- **Direção das dependências:** `comprehension` não conhece `skill-human` nem os exemplos, na API e no web.
- **Só texto vindo da IA:** nenhum HTML, Markdown, link ou endereço da resposta é interpretado (§18).
- **Comandos de teste, sempre por arquivo ou pasta da feature:**
  - unitário: `pnpm --dir packages/api exec vitest run <arquivo>`;
  - integração: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts <arquivo>`, sem `TEST_DATABASE_URL`;
  - web: `pnpm --dir apps/web exec vitest run <arquivo>`.
- **Lint** só existe em `apps/web`; em `packages/api`, a verificação é o `typecheck`.
- **Nomes dos testes:** prefixo `MC` antes do ID (`MC V-05a …`), porque a spec base já usa V-01 a V-14 nos mesmos arquivos.
- **Sem suíte completa:** nenhuma tarefa roda a suíte inteira de um pacote nem o e2e completo. A etapa de Regressão roda os testes unitários e de integração.
- **E2E só na 10.4**, em um comando, com o resto já verde. Não aumente `testTimeout` nem reduza workers.
- **Antes do primeiro comando** nesta worktree: `pnpm install --offline --frozen-lockfile`. As dependências não estão instaladas.
- **Não rode `db:migrate`:** o `.env.local` aponta para um banco em uso. Os testes aplicam a 0077 no Postgres descartável; aplicá-la de verdade é do rollout (§20).
- **Nenhum teste chama uma CLI real.** Só o comando de exemplos usa a assinatura, nas mini-tarefas 04.5, 09.1 e 09.2.
- **Next.js deste repositório tem mudanças incompatíveis:** leia o guia em `node_modules/next/dist/docs/` antes de mexer no web.
- **Sem dependência nova** (DEC-07). Sem commit, push ou PR durante as tarefas.

## Premissas e bloqueios
Nenhum bloqueio: a spec não tem pergunta aberta. Estas são as decisões que a spec não fecha e que as tarefas assumem. Confira antes de liberar a implementação:

1. **Instruções com o caminho a partir da raiz.** Quando duas trazem o mesmo conjunto de arquivos, dividem a mesma experiência: gerar o `AGENTS.md` da raiz deixa pronto também o de `apps/web`. Uma instrução de subpasta sem outra de mesmo nome também passa a "A fonte mudou" uma vez, o que a §14 não previa (task 03).
2. **Leitura parcial aparece na lista como "Falhou"**, ou "Em geração" durante a nova tentativa, e não como "Pronta" (task 07).
3. **A leitura guardada registra também quem a fez** (agente, modelo e esforço), porque a tabela exige esses dados para gravar a leitura parcial (task 08).
4. **Pedido abandonado na composição também deixa a leitura parcial**, e cancelar uma nova tentativa não perde a leitura guardada (task 08).
5. **A origem do código** (fonte ou exemplo) é calculada ao abrir e vai na `view`, um acréscimo ao contrato da §15 (tasks 02 e 07).
6. **Força "restrição" conta como obrigação** na comparação de palavras (task 02).
7. **Excesso de módulos ou seções:** os que passam do limite saem; os primeiros ficam (task 02).
8. **Exemplos:** o commit é o `HEAD` na geração, e o comando recusa documento com alteração não commitada. No máximo três gerações por exemplo com o agente padrão antes de seguir a P-04 (tasks 04 e 09).
9. **Textos que a spec não traz:** "A explicação montada não passou na conferência.", "Na leitura da fonte:", "Ao montar a explicação:" e "Gerada em uma versão mais nova do Flow Dev" (tasks 04 e 07).

Entre a 07 e a 08, uma geração nova ainda sai na v1 e aparece como "Gerada na versão anterior". É um estado de passagem dentro da branch.

## Matriz de cobertura
| ID | Descrição | Tarefa · mini-tarefa |
|---|---|---|
| US-01 | Entender explorando | 05 · 05.2; 06; 08 · 08.2; 10 |
| US-02 | Instruções que valem aqui | 03 · 03.1; 05 · 05.3; 06 · 06.4; 10 |
| US-03 | Conferir e não perder nada | 02; 05 · 05.3 e 05.4; 10 |
| US-04 | Continuar lendo quando algo falha | 07 · 07.2 e 07.3; 08 · 08.1 a 08.3 |
| US-05 | Mesmo motor em outros documentos | 03 · 03.3; 04 · 04.4; 09; 10 |
| US-06 | Analogia ligada à ideia | 02 · 02.5; 05 · 05.5; 08 · 08.4; 10 |
| REQ-001 | Afirmações conferidas antes do plano | 04 · 04.3; uso 08 · 08.2 |
| REQ-002 | Instruções acima e abaixo, com imports | 03 · 03.1 |
| REQ-003 | Novos tipos de afirmação | 01 · 01.1 |
| REQ-004 | Severidade e situação com evidência | 02 · 02.1 |
| REQ-005 | Força duvidosa | 02 · 02.2; tela 05 · 05.3 |
| REQ-006 | Regra sem afirmação | 02 · 02.2; tela 05 · 05.4 |
| REQ-010, REQ-011, REQ-012 | Plano | formato 01 · 01.3; pedido 04 · 04.1; conferência 02 · 02.3 |
| REQ-013 | Módulo sem pergunta sai | 02 · 02.3 |
| REQ-014 | Recusa e segunda composição | 02 · 02.6; 04 · 04.3; 08 · 08.2 |
| REQ-015 | Pergunta e aprendizado na tela | 05 · 05.2 |
| REQ-020, REQ-021, REQ-022 | Seções, abertura e aprofundamento | 05 · 05.2 |
| REQ-023 | Onze representações | 01 · 01.2 e 01.3; 05 · 05.2 e 05.5; 06 |
| REQ-024 | Seleção destaca o ligado | 06 · 06.2, 06.3, 06.5 e 06.6 |
| REQ-025, REQ-026, REQ-027, REQ-028 | Simulação | 06 · 06.4 |
| REQ-029 | Filtro de casos | 06 · 06.6 |
| REQ-030, REQ-031, REQ-032 | Evidências e naturezas | 05 · 05.3 |
| REQ-033, REQ-034 | Tudo o que a fonte diz; limites | 05 · 05.4 |
| REQ-035 | Número sem evidência | 02 · 02.5 |
| REQ-036 | Exemplo ilustrativo | 02 · 02.5; tela 06 · 06.5 |
| REQ-040 | Etapa em execução | tela 07 · 07.3; dados 08 · 08.2 |
| REQ-041, REQ-042 | Leitura parcial ou experiência mantida | tela 07 · 07.3; dados 08 · 08.1 e 08.2 |
| REQ-043 | Reaproveitar a leitura | 08 · 08.3 |
| REQ-044 | Versão anterior | 01 · 01.4; 07 · 07.2 e 07.3 |
| REQ-050, REQ-051 | Ilustração completa e cena segura | 02 · 02.3 e 02.5 |
| REQ-052 | Imagem mantida | 02 · 02.5; 08 · 08.4 |
| REQ-053 | Correspondências em texto | 05 · 05.5 |
| REQ-060, REQ-061 | Oito perfis; tipo sem entrada recusado | 03 · 03.3; prova 09 · 09.2 |
| REQ-062, REQ-063 | Página de exemplos e identificação | 09 · 09.1 a 09.3 |
| REQ-064 | Comando de exemplo | 04 · 04.4 |
| §7.1 | Representações e avisos fixos | 05; 06 |
| §7.2, §7.3 | Severidade, situação e palavras de regra | 02 · 02.1 e 02.2 |
| §7.4 | Regras das ilustrações | 02 · 02.5; 08 · 08.4 |
| §7.5 | Situação depois de cada falha | 08 · 08.1 a 08.4; tela 07 · 07.3 |
| §7.6 | Nove exemplos e estados simulados | 09 · 09.1, 09.2 e 09.4 |
| §7.7 | Permissões | sem mudança; exemplos 09 · 09.3 |
| B-01 | Limite das instruções | 03 · 03.1 |
| B-02, B-03 | Queda entre etapas; fonte mudou | 08 · 08.3 |
| B-04, B-05, B-06 | Afirmação ou nó inexistente; ambíguo | 02 · 02.2, 02.3 e 02.4 |
| B-07 | Tela estreita | 06 · 06.2; 10 |
| B-08 | Movimento reduzido | 06; prova 10 |
| B-09 | Formato mais novo | 07 · 07.2 e 07.3 |
| B-10 | Marcação ou ordem à IA | 04 · 04.1; 05 · 05.2; 06 · 06.5 |
| §9 | O que não muda | 03 · 03.2; 07; 08 |
| NFR-01 | Controles sem IA nem rede | 06 · 06.4 |
| NFR-02 | Tempo e duas composições | 04 · 04.2 e 04.3; 08 · 08.2 |
| NFR-03 | Largura e rolagem | 05 · 05.2; 07 · 07.4; prova 10 |
| NFR-04 | Acessibilidade | 05; 06; prova 10 |
| NFR-05 | Pedido de imagem | 04 · 04.4; 08 · 08.4 |
| NFR-06 | Transições | 06; prova 10 |
| DEC-01 a DEC-07 | Decisões técnicas | 04 e 08 (01); 01 e 07 (02); 02 (03, 04); 05 (05); 04 e 09 (06); 05 e 06 (07) |
| §14, §20 e V-12 | Migration 0077, rollback e esquemas | 07 · 07.1; esquemas 01 |
| §18 | Segurança | 02 · 02.1; 04; 09 · 09.3 |
| §19 | Log | 08 · 08.5 |
| §24 | Relatório, documentos, build e e2e | 10; build 09 · 09.4 |
| V-01 a V-15 | Casos concretos | dono único em "Testes atribuídos" de cada tarefa |

**Sem prova automática**, como na §22: se a explicação é mais clara que o Markdown, se as interpretações e analogias estão certas e quanto da assinatura cada geração consome. Isso fica para o seu teste, depois de todas as etapas.

## Foco de revisão
1. **Esquema aceito nos testes e recusado na CLI real** → uma geração de verdade em 04.5, antes do resto.
2. **Mapa descartado com simulação ligada a ele:** a simulação não pode sobrar apontando para o nada → 02.4.
3. **Pedido encerrado pela varredura, sem passar pelo worker:** a pessoa ainda precisa da leitura parcial → 08.1.
4. **Chaves de ilustração trocadas entre si:** manter as imagens não pode violar a unicidade nem trocar os desenhos → 08.4.
5. **Mesma frase em duas instruções:** a evidência precisa abrir o arquivo certo → 05.3.
