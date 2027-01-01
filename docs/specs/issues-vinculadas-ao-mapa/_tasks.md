---
schema_version: "compozy.tasks/v2"
workflow: issues-vinculadas-ao-mapa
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
  edges:
    - from: task_01
      to: task_02
    - from: task_02
      to: task_03
    - from: task_02
      to: task_04
    - from: task_02
      to: task_05
    - from: task_02
      to: task_06
    - from: task_05
      to: task_07
    - from: task_06
      to: task_08
    - from: task_07
      to: task_08
    - from: task_03
      to: task_09
    - from: task_04
      to: task_09
    - from: task_08
      to: task_09
---

# Tarefas: Issues vinculadas ao mapa, com alvo obrigatório nas novas

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-31 · **Total:** 9 tarefas, 32 mini-tarefas, 131 casos de teste

## Objetivo
Cada issue diz quais partes do mapa ela toca, uma issue nova de projeto com mapa só é publicada com alvo, e dá para ir da issue ao item e do item à issue.

## Estado
| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Tabela de vínculos e alvos no rascunho](task_01.md) | backend | high | — | 4/4 | completed |
| [02 — Origem da conversa e alvos salvos com segurança](task_02.md) | backend | high | 01 | 3/3 | completed |
| [03 — Issue Author sugere alvos e partes novas](task_03.md) | backend | high | 02 | 4/4 | completed |
| [04 — Alvo obrigatório e vínculo ao publicar](task_04.md) | backend | critical | 3/3 | completed |
| [05 — Aceitar a parte nova proposta](task_05.md) | backend | high | 3/3 | completed |
| [06 — API de vínculos](task_06.md) | backend | high | 3/3 | completed |
| [07 — Alvos no rascunho da issue](task_07.md) | frontend | high | 05 | 5/5 | completed |
| [08 — Issues no mapa e itens no trabalho](task_08.md) | frontend | medium | 06, 07 | 5/5 | completed |
| [09 — Documentação e jornadas no navegador](task_09.md) | test | medium | 03, 04, 08 | 2/2 | completed |

**Ordem:** 01 → 02 → 03, 04, 05 e 06 → 07 → 08 → 09. A 07 só espera a 05.

**Podem rodar em paralelo:** depois da 02, a 06 roda junto com a 03, a 04 ou a 05. A 03 e a 04 não rodam juntas: as duas mudam `packages/api/src/infra/composition.ts`. A 05 pode rodar com qualquer uma delas. A 07 pode rodar com a 03, a 04 ou a 06.

## Como executar (controle)
1. **Escolha** a próxima tarefa liberada: `pending`, com todas as dependências em `completed`.
2. **Implemente** em uma sessão do plano, aberta pelo Flow Dev. Quem implementa:
   - muda o `status` para `in_progress`;
   - marca `[x]` em cada mini-tarefa só depois de rodar o "Pronto quando" dela;
   - anota no "Registro de execução" os comandos e o resultado.
3. **Feche a tarefa:** ela passa a `completed` quando todas as mini-tarefas estão marcadas e os critérios de sucesso foram comprovados. Atualize também a tabela acima.
4. **Revisão final, uma vez, depois de todas as tarefas:** **spec-conformance** na feature inteira. O veredito vai para `reviews/` e para a seção "Revisão final".
5. **Se REPROVADO:** o prompt de correção vira uma rodada de correções e, depois, uma nova revisão final.
6. **Regressão:** a etapa própria do fluxo roda as suítes completas de unidade e integração. Nenhuma tarefa daqui as roda.

## Revisão final
<!-- spec-conformance acrescenta uma linha por revisão final. -->
- 2027-01-01 · review-001 · REPROVADO (3 bloqueantes) · high · 4 lotes · reviews/review-001.md
- 2027-01-01 · review-002 · APROVADO COM RESSALVAS (3 menores) · medium · 2 lotes · reviews/review-002.md
- 2027-01-01 · review-003 · APROVADO COM RESSALVAS (1 menor) · low · 1 lote · reviews/review-003.md

## Restrições globais
- Arquivos `.ts` com até 100 linhas, funções com até 30 linhas e 3 parâmetros, sem comentários nem linhas em branco dentro de funções (`.agents/rules/code-standards.md`).
- Vários arquivos afetados já têm mais de 90 linhas: extraia antes de acrescentar.
- Textos da interface em português.
- O texto publicado de um rascunho sem alvo não muda nem um caractere.
- Nenhum teste usa GitHub, IA ou banco de produção. Não defina `TEST_DATABASE_URL`.
- Verificação durante as tarefas: só os testes citados, o typecheck e o lint. `packages/api` não tem script de lint.
- Playwright só na 09.2, em um único comando.

## Premissas e bloqueios
- **Plano gerado sem aprovação prévia da divisão:** o pedido foi salvar os arquivos e parar para revisão. Ajustes na divisão podem ser feitos agora.
- **Ordem de merge das migrations (atenção):** a 0081 está em `feat/ajuste-rapido`, com `when` 1795800000022. O migrator do Drizzle só aplica migrations com `when` maior que o da última aplicada. Se a 0082 chegar primeiro ao banco, a 0081 será ignorada em silêncio. Faça o merge da 0081 antes ou, se a ordem se inverter, dê a ela um `when` maior que o da 0082.
- **DEC-11 e DEC-12:** estão em alterações ainda sem commit na pasta da `main`. Commite-as antes da 09.1, para evitar conflito em `arquitetura.md`.
- **"Só lê" hoje significa repositório arquivado:** pela DEC-06 da arquitetura, todo membro que lê o projeto edita o mapa. A Carla da US-05, em um repositório ativo, também poderia vincular. As tarefas seguem o código e não criam permissão nova.
- **`requiresMapTarget` em `tasks.byId`:** campo a mais em relação à §15, necessário para a tela dizer que falta alvo.
- **P-01 a P-05 da spec:** seguidas como estão escritas.
- **Sem prova automática:** a qualidade das sugestões com Claude Code e Codex reais e a aparência da seção no GitHub real (spec §22). Não viraram tarefa.

## Matriz de cobertura
| ID da spec | Descrição curta | Mini-tarefa |
|---|---|---|
| REQ-001 | 0 a 20 alvos | 01.3 |
| REQ-002 | busca no mapa | 07.1, 07.2 |
| REQ-003 | adicionar, mudar e tirar alvos | 07.3 (servidor: 02.2) |
| REQ-004 | nada encontrado | 07.2 |
| REQ-005 | sugestão da IA | 03.1, 03.4 |
| REQ-006 | proposta de entidade | 03.2, 03.3 |
| REQ-007 | aceitar proposta | 05.1, 05.2 (tela: 07.5) |
| REQ-008 | recusa do mapa | 05.1 (tela: 07.5) |
| REQ-009 | recusar proposta | 05.2 (tela: 07.5) |
| REQ-010 | descartar só a sugestão errada | 03.3 |
| REQ-011 | alvos no refinamento | 07.3 (servidor: 02.3) |
| REQ-012 | alvo no painel do mapa | 08.1 |
| REQ-013 | guardar e entregar a origem | 02.1, 03.4 |
| REQ-014 | incluir a origem omitida | 03.3 |
| REQ-015 | publicação recusada sem alvo | 04.1, 04.2 |
| REQ-016 | dizer o que falta | 07.4 |
| REQ-017 | alvo removido bloqueia | 04.1, 04.2 (tela: 07.4) |
| REQ-018 | aviso de mapa vazio | 07.4 |
| REQ-019 | seção no corpo | 01.4 |
| REQ-020 | vínculos na criação | 04.3 |
| REQ-021 | itens no trabalho | 06.2 (tela: 08.4) |
| REQ-022 | issues no inspetor | 06.2 (tela: 08.3) |
| REQ-023 | abrir item pela issue | 08.2 |
| REQ-024 | vínculo de item removido | 06.2 (tela: 08.4) |
| REQ-025 | editar vínculos | 06.1 (tela: 08.4) |
| REQ-026 | último vínculo | 06.1 (tela: 08.4) |
| REQ-027 | edição simultânea | 06.1 (tela: 08.4) |
| REQ-028 | aviso na importada | 08.5 |
| REQ-029 | exclusão da issue | 01.2 |
| BR-01 | quando é obrigatório | 02.1, 04.1 |
| BR-02 | alvo válido | 04.1 |
| BR-03 | operação inicial | 02.1 |
| BR-04 | um alvo por item | 01.1, 01.3 |
| BR-05 | intenção | 01.3 (seletor: 07.2) |
| BR-06 | revisão base | 02.2 (vínculos: 06.1) |
| BR-07 | estado mostrado | 06.2 |
| BR-08 | só vínculos diretos | 06.2 |
| BR-09 | rascunho abandonado | 05.2 |
| §7 | permissões | 05.2, 06.3 |
| B-01 | sem item selecionado | 02.1 (tela: 08.1) |
| B-02 | origem removida antes | 03.3 |
| B-03 | mapa não carrega | 07.2 |
| B-04 | aceitar com edição pendente | 07.5 |
| B-05 | aceite repetido | 05.1, 05.3 |
| B-06 | 300 entidades | 05.1 |
| B-07 | removido após aprovação | 04.2 |
| B-08 | removido após envio | 04.3 |
| B-09 | item renomeado | 01.4 |
| B-10 | marcação e @menção | 01.4 |
| B-11 | lista falha | 08.3, 08.4 |
| B-12 | item sem issue | 08.3 |
| B-13 | instruções no mapa | 03.4 |
| §9 | o que não muda | 01.1, 01.4, 02.1, 04.1, 09.2 |
| NFR-01 | desempenho | 06.2 (servidor), 07.1 (busca) |
| NFR-02 | sem chamada extra de IA | 03.4 |
| NFR-03 | acessibilidade | 07.2, 07.5, 08.3 |
| NFR-04 | registro sem conteúdo | 03.4 |
| §14, §20 | migration 0082 e rollback | 01.1 |
| §19 | registro da geração e das recusas | 03.4, 04.1 |
| DEC-03, §24 | DEC-13 e documentos do produto | 09.1 |
| V-01a | rascunho sem alvo, inclusive revisão salva sem o campo → corpo idêntico ao atual | 01.4 |
| V-01b | um alvo de cada operação → linhas "Criar", "Alterar", "Remover" e "Investigar" com nome, tipo e intenção, logo após "Objetivo" | 01.4 |
| V-01c | nome e intenção com crase, quebra de linha e `@ana` → uma linha, em código, sem menção ativa | 01.4 |
| V-01d | só proposta → corpo sem a seção; proposta e alvo → só o alvo aparece | 01.4 |
| V-01e | 20 alvos → aceito; 21 → `input_limit` em `mapTargets` | 01.3 |
| V-01f | intenção de 500 caracteres → aceita; de 501 ou em branco → recusada | 01.3 |
| V-01g | mesmo item duas vezes → `map_target_invalid` | 01.3 |
| V-01h | item renomeado depois da escolha → texto usa o nome guardado no alvo | 01.4 |
| V-01i | alvos diferentes → `mapTargets` em `changedDraftPaths`; `authoredFields` não contém nenhum `itemId` | 01.3 |
| V-02a | mapa com "Pedidos" (Identificado), `start` com essa origem → exigência verdadeira, origem com `change` e a revisão atual do mapa | 02.1 |
| V-02b | origem "Cupons" (Planejado) → operação `create` | 02.1 |
| V-02c | origem conexão "API → Banco" → `kind` `connection` e operação `change` | 02.1 |
| V-02d | origem removida ou de outro projeto → `map_target_invalid`, nenhuma tarefa criada | 02.1 |
| V-02e | mapa vazio → exigência falsa; mapa com itens e sem origem → exigência verdadeira e origem nula | 02.1 |
| V-02f | repetir a mesma `requestKey` → mesma tarefa; mesma chave com outra origem → `request_key_reused`; envio sem origem mantém o hash atual | 02.1 |
| V-02g | mapa com entidades, conexões e removidos → apelidos `e1`, `c1`, sem removidos e sem nenhum UUID | 03.1 |
| V-02h | responsabilidade de 500 caracteres → cortada em 200 | 03.1 |
| V-02i | índice acima de 100.000 bytes → saem as responsabilidades; se ainda passar, as conexões; resultado dentro do teto | 03.1 |
| V-02j | saída válida com alvos e proposta → lida; operação fora da lista → saída inválida | 03.2 |
| V-02k | JSON Schema gerado → no máximo 10 níveis | 03.2 |
| V-02l | apelido conhecido → alvo com ID, nome, tipo e revisão do índice | 03.3 |
| V-02m | apelido desconhecido ou removido entre válidos → só ele é descartado | 03.3 |
| V-02n | intenção de 600 caracteres → 500; 25 alvos → 20; item repetido → um | 03.3 |
| V-02o | proposta com pai conhecido → `proposalId` e `parentId` resolvido; pai desconhecido → descartada | 03.3 |
| V-02p | primeiro rascunho sem a origem → incluída com o título como intenção | 03.3 |
| V-02q | origem já sugerida com `remove` → uma só vez, com `remove` | 03.3 |
| V-02r | origem removida do mapa → não incluída, demais sugestões mantidas | 03.3 |
| V-02s | US-01 cen. 1, "API" e "Banco" sugeridos → rascunho salvo com os dois, `change` e intenção | 03.4 |
| V-02t | mapa vazio → prompt sem índice, `newMapEntities` ignorado e rascunho salvo | 03.4 |
| V-02u | refinamento que tira a origem → ela não volta; prompt sem UUID dos alvos | 03.4 |
| V-02v | nome no mapa com instruções e proposta na saída → índice enviado como dado e nenhuma linha do mapa alterada | 03.4 |
| V-02w | uma geração → uma chamada à IA; registro com itens, bytes, sugeridos, descartados e propostos, sem nome, intenção ou conversa | 03.4 |
| V-03a | alvo novo com nome, tipo e revisão forjados → salvo com os valores do mapa | 02.2 |
| V-03b | item de outro projeto → `map_target_invalid`, revisão inalterada | 02.2 |
| V-03c | item novo já removido → recusado; alvo mantido cujo item foi removido depois → salvo | 02.2 |
| V-03d | proposta inventada ou alterada pelo cliente → `map_target_invalid` | 02.2 |
| V-03e | mudar operação e intenção depois de o mapa avançar → `baseRevision` não muda | 02.2 |
| V-03f | tirar um alvo → nova revisão sem ele e com `mapTargets` entre os caminhos editados | 02.2 |
| V-03g | aplicar os 8 campos gerados do refinamento → alvos da proposta valem | 02.3 |
| V-03h | aplicar só o título, ou descartar → alvos atuais intactos | 02.3 |
| V-03i | `tasks.byId` → `requiresMapTarget` igual ao gravado | 02.1 |
| V-04a | exigência ativa e nenhum alvo, `preview` → `map_target_required` com `fieldErrors.mapTargets` | 04.1 |
| V-04b | mesmo caso em `publish` direto → recusado, zero criações no GitHub | 04.1 |
| V-04c | tentativa já aprovada sem alvo válido → worker recusa, zero criações, tarefa em `draft_ready` com o motivo | 04.2 |
| V-04d | só proposta sem decisão → recusado; proposta e alvo válido → aceito | 04.1 |
| V-04e | alvo em entidade Planejada → aceito | 04.1 |
| V-04f | um alvo removido e outro válido → `map_target_removed` com o nome do removido | 04.1 |
| V-04g | item removido entre a aprovação e o envio → worker recusa com `map_target_removed`, zero criações, rascunho editável | 04.2 |
| V-04h | mapa vazio desde o início → publica sem alvo | 04.1 |
| V-04i | conversa iniciada com mapa vazio e mapa montado depois → publica sem alvo | 04.1 |
| V-04j | exigência ativa e mapa esvaziado antes da publicação, sem alvo → publica | 04.1 |
| V-04k | tarefa e rascunho anteriores à regra → publica com o mesmo corpo de hoje | 04.1 |
| V-05a | publicação criada → um vínculo por alvo, com operação, intenção, revisão base, autoria e versão 1 | 04.3 |
| V-05b | resposta incerta e depois confirmada por "Verificar agora" → mesmos vínculos | 04.3 |
| V-05c | item removido depois do envio → publicação concluída e vínculo gravado | 04.3 |
| V-05d | registro repetido → sem duplicar nem falhar | 04.3 |
| V-05e | existe revisão mais nova que a aprovada → valem os alvos da aprovada | 04.3 |
| V-05f | proposta sem decisão na revisão aprovada → não vira vínculo | 04.3 |
| V-06a | aceite → entidade Planejada com posição, revisão do mapa com autoria da pessoa e alvo `create` no lugar da proposta | 05.1 |
| V-06b | repetir com a mesma `requestKey` → mesmo resultado e uma só entidade | 05.1 |
| V-06c | dois aceites simultâneos com chaves diferentes → uma entidade; o outro recebe `revision_conflict` | 05.3 |
| V-06d | entidade pai removida → `map_entity_refused` com o motivo; mapa e rascunho iguais | 05.1 |
| V-06e | mapa com 300 entidades → recusa citando o limite; nada gravado | 05.1 |
| V-06f | versão ou revisão antiga → `revision_conflict`; nada gravado | 05.1 |
| V-06g | salvar o rascunho sem a proposta → ela some e o mapa não muda | 05.2 |
| V-06h | aceitar e depois tirar o alvo → entidade continua Planejada no mapa | 05.2 |
| V-07a | adicionar "API" com `investigate` a uma importada → vínculo com autoria, data, versão 1 e revisão atual do mapa | 06.1 |
| V-07b | alterar operação e intenção → versão 2, nova autoria da mudança, mesma revisão base | 06.1 |
| V-07c | tirar um de dois → resta o outro | 06.1 |
| V-07d | tirar o único de issue publicada com alvo → `map_link_last`, vínculo mantido | 06.1 |
| V-07e | tirar o único de importada, ou de issue publicada sem alvo → removido | 06.1 |
| V-07f | duas remoções simultâneas dos dois vínculos de uma publicada → uma passa, a outra recebe `map_link_last` | 06.1 |
| V-07g | alterar ou tirar com versão antiga → `map_link_conflict` e leitura seguinte com o valor atual | 06.1 |
| V-07h | item já vinculado → `map_link_conflict`; item removido → `map_target_invalid` | 06.1 |
| V-07i | rascunho não publicado → `publication_required`; exclusão em andamento → `deletion_fenced` | 06.1 |
| V-08a | outra administradora → `author_required`; autora que deixou de ser administradora → `admin_required` | 05.2 |
| V-08b | autora em repositório arquivado → `repository_archived`; proposta e mapa iguais | 05.2 |
| V-08c | membro do projeto que não é administrador → lê, adiciona, altera e tira | 06.3 |
| V-08d | pessoa sem acesso ao projeto → recusada nos cinco procedimentos | 06.3 |
| V-08e | repositório arquivado → leituras funcionam com `canEdit` falso; as três mudanças respondem `repository_archived` | 06.3 |
| V-08f | tarefa, vínculo ou item de outro projeto → `NOT_FOUND`, igual a um ID inexistente | 06.3 |
| V-09a | item sem issue → lista vazia e sem cursor | 06.2 |
| V-09b | 20 issues → sem cursor; 21 → 20 e a mais antiga na página seguinte, sem repetir | 06.2 |
| V-09c | rascunho com o alvo e issue ligada só a um item interno → fora da lista do item | 06.2 |
| V-09d | planejamento, spec, tarefas, execução e revisão → etapa e situação iguais às da lista "Em andamento" | 06.2 |
| V-09e | issue sem ninguém responsável → marcada como sem responsável | 06.2 |
| V-09f | `byTask` com entidade, conexão e item removido → todos os campos de REQ-021, nível certo, `mapHasItems`, e o removido como "Removido" sem nível | 06.2 |
| V-09g | 1.000 vínculos no projeto → primeira página em até 300 ms | 06.2 |
| V-10a | "notificacoes" acha "Notificações"; "BAN" acha "Banco"; tipo e tecnologia também acham | 07.1 |
| V-10b | itens de mesmo nome em níveis diferentes → caminhos distintos; conexão aparece como "API → Banco" | 07.1 |
| V-10c | item removido → fora do resultado | 07.1 |
| V-10d | 300 entidades e 600 conexões → resposta em até 100 ms por tecla | 07.1 |
| V-10e | escolher item Identificado → "Alterar" e intenção igual ao título; Planejado → "Criar" | 07.2 |
| V-10f | sem resultado → mensagem e orientação de descrever na conversa | 07.2 |
| V-10g | mapa não carrega → erro com "Tentar de novo" e alvos já escolhidos visíveis | 07.2 |
| V-10h | buscar, escolher e confirmar só com o teclado → alvo adicionado; quantidade de resultados anunciada; item já escolhido indisponível | 07.2 |
| V-10i | mudar operação e intenção, tirar um alvo e salvar → `saveDraft` recebe os alvos finais | 07.3 |
| V-10j | refinamento com alvos diferentes → campo "Alvos no mapa" com atual e proposto, aplicável sozinho | 07.3 |
| V-10k | exigência ativa e nenhum alvo, ou só proposta → "Criar Issue" bloqueado, texto do que falta e ação que foca o seletor | 07.4 |
| V-10l | alvo removido do mapa → bloqueio com o nome dele, mesmo com outro válido | 07.4 |
| V-10m | mapa vazio → aviso com "Montar mapa do projeto" e publicação liberada | 07.4 |
| V-10n | exigência falsa e nenhum alvo, com mapa montado → sem bloqueio | 07.4 |
| V-10o | aceitar → `acceptMapEntity` com versão, revisão e proposta; rascunho recarrega com o alvo "Criar" | 07.5 |
| V-10p | edições não salvas → aceitar desabilitado e aviso para salvar antes | 07.5 |
| V-10q | recusar → proposta sai e o rascunho é salvo sem ela | 07.5 |
| V-10r | servidor recusa → motivo anunciado e proposta mantida | 07.5 |
| V-11a | "Pedidos" (Identificado) selecionado → painel mostra "Pedidos | 08.1 |
| V-11b | conexão "API → Banco" selecionada → painel mostra a conexão e o envio leva `kind` `connection` | 08.1 |
| V-11c | nenhum item, ou conexões agrupadas → painel sem alvo e envio sem `mapOrigin` | 08.1 |
| V-11d | pessoa que não é administradora → "Criar issue" não aparece | 08.1 |
| V-11e | `?item=` de entidade ou conexão existente → nível aberto com o item selecionado no inspetor | 08.2 |
| V-11f | `?item=` inexistente ou removido → nível aberto, nada selecionado, sem erro | 08.2 |
| V-11g | item sem issue → "Nenhuma issue ligada a este item" | 08.3 |
| V-11h | lista → número, título, operação, andamento em texto e link para o trabalho; a página seguinte entra sem apagar a primeira | 08.3 |
| V-11i | lista falha → erro com "Tentar de novo" e detalhes do item intactos | 08.3 |
| V-11j | vínculos no trabalho → todos os campos de REQ-021 e link para o item; removido aparece como "Removido", sem link | 08.4 |
| V-11k | adicionar, alterar e tirar → chamadas certas e lista atualizada; conflito mostra o valor atual; último vínculo mostra a orientação de adicionar outro antes | 08.4 |
| V-11l | `canEdit` falso → lista sem ações; falha ao carregar → erro com "Tentar de novo" e resto do trabalho disponível | 08.4 |
| V-11m | importada sem vínculo e mapa com itens → aviso, com as etapas disponíveis; vincular faz o aviso sumir | 08.5 |
| V-11n | issue do Flow Dev, mapa vazio ou vínculo existente → sem aviso; `canEdit` falso → aviso sem ação | 08.5 |
| V-12a | excluir issue com vínculos → exclusão concluída, zero vínculos, entidade ainda no mapa | 01.2 |
| V-12b | `task_map_links` está em `CLEANUP_TABLE_ORDER` antes da última `tasks` | 01.2 |
| V-13a | migrar com tarefa e rascunho existentes → `requires_map_target` falso, `map_origin` nulo e rascunho igual | 01.1 |
| V-13b | operação desconhecida, intenção vazia ou de 501, revisão negativa, nenhum item ou os dois → recusados pelos checks | 01.1 |
| V-13c | mesma entidade ou mesma conexão duas vezes na tarefa → recusada; em outra tarefa → aceita | 01.1 |
| V-13d | entidade de um mapa com `map_id` de outro → recusada pela FK | 01.1 |
| V-13e | rollback → tabela e duas colunas somem, tarefas e entidades ficam; reaplicar funciona | 01.1 |
| V-13f | testes de migration da 0080 continuam passando com a 0082 presente | 01.1 |
| V-14 | rascunho semeado sem alvo, com exigência ativa → bloqueio visível → busca "ban", escolhe "Banco", salva e recarrega → alvo presente e bloqueio ausente | 09.2 |
| V-15 | seleciona a entidade → "Ajustar" → "Criar issue" → painel mostra o alvo → envia → `map_origin` gravado com o item | 09.2 |
| V-16 | importada com aviso → vincula → aviso some → abre o item no mapa → inspetor lista a issue → volta ao trabalho | 09.2 |

## Foco de revisão
1. Nome ou intenção com crases → o texto continua em uma linha e em código, sem menção ativa → V-01c, em 01.4.
2. Revisão mais nova que a aprovada no momento do registro → valem os alvos da aprovada → V-05e, em 04.3.
3. Rascunho reenviado à IA → nenhum ID real do mapa no prompt → V-02u, em 03.4.
4. Mapa esvaziado depois de a conversa começar → a publicação sem alvo é aceita → V-04j, em 04.1.
5. Endereço com item removido → o mapa abre no nível, sem seleção e sem erro → V-11f, em 08.2.
