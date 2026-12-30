---
schema_version: "compozy.tasks/v2"
workflow: conflitos-antes-da-publicacao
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
      to: task_03
    - from: task_02
      to: task_03
    - from: task_01
      to: task_04
    - from: task_02
      to: task_04
    - from: task_04
      to: task_05
    - from: task_04
      to: task_06
    - from: task_05
      to: task_07
    - from: task_06
      to: task_07
    - from: task_05
      to: task_08
    - from: task_06
      to: task_08
    - from: task_03
      to: task_09
    - from: task_07
      to: task_09
    - from: task_08
      to: task_09
---

# Tarefas: Conflitos com a base resolvidos antes da publicação

> **Spec:** [spec.md](spec.md) · **Data:** 2026-12-29 · **Total:** 9 tarefas, 33 mini-tarefas, 117 casos de teste
> Geradas sem a pausa para aprovar o plano, porque o pedido já mandava salvar os arquivos e parar para a sua revisão.

## Objetivo

O trabalho com worktree nasce da base atualizada, chega à Regressão já integrado, com os conflitos resolvidos pela IA, e nunca abre um PR em conflito.

## Estado

| Tarefa | Tipo | Complexidade | Depende de | Mini-tarefas | Status |
|---|---|---|---|---|---|
| [01 — Integrador da base no git](task_01.md) | backend | critical | — | 5/5 | completed |
| [02 — Registro das integrações](task_02.md) | backend | medium | — | 3/3 | completed |
| [03 — Worktree nasce da base atualizada](task_03.md) | backend | high | 01, 02 | 3/3 | completed |
| [04 — Integração sem conflito antes de cada rodada](task_04.md) | backend | high | 3/3 | completed |
| [05 — Resolução de conflitos pela IA](task_05.md) | backend | critical | 04 | 5/5 | completed |
| [06 — Conferência ao publicar e avisos sobre outros PRs](task_06.md) | backend | high | 04 | 5/5 | completed |
| [07 — Automação diante de conflito com a base](task_07.md) | backend | high | 05, 06 | 2/2 | completed |
| [08 — Telas da integração e da recusa](task_08.md) | frontend | medium | 05, 06 | 4/4 | completed |
| [09 — Documentos e jornada ponta a ponta](task_09.md) | test | high | 03, 07, 08 | 3/3 | completed |

| Onda | Tarefas | O que fica pronto |
|---|---|---|
| 1 | 01, 02 | Integrador no git e tabela de registros, ainda sem uso |
| 2 | 03, 04 | Worktree nasce atualizada; rodadas começam com a base integrada quando não há conflito |
| 3 | 05, 06 | IA resolve conflitos; publicação confere a base e avisa sobre outros PRs |
| 4 | 07, 08 | Automação trata o conflito; telas |
| 5 | 09 | Documentos e jornada no navegador |

**Podem rodar em paralelo:** 01 e 02; 03 e 04; 07 e 08. As tarefas 05 e 06 não dependem uma da outra, mas usam os mesmos arquivos de apoio da task 04: em paralelo, a segunda a terminar roda os testes das duas.

## Como executar (controle)

Veja o progresso e a próxima mini-tarefa liberada: `python3 -I .claude/skills/spec-to-tasks/scripts/tasks_status.py docs/specs/conflitos-antes-da-publicacao`.

1. **Escolha** uma tarefa `pending` cujas dependências estejam `completed`.
2. **Implemente** numa sessão nova: a tarefa inteira ou uma mini-tarefa. O implementador muda o `status` para `in_progress`, marca `[x]` só depois de rodar o "Pronto quando" e anota comando e resultado no Registro de execução.
3. **Feche a tarefa** com `completed` quando tudo estiver marcado e os critérios de sucesso comprovados por comando.
4. **Revisão final, uma vez, depois de todas as tarefas,** com **spec-conformance**. O veredito vai para `reviews/` e para a seção abaixo.
5. **Se REPROVADO,** o prompt de correção do relatório vira uma rodada de correções, seguida de nova revisão.

## Revisão final

<!-- spec-conformance acrescenta uma linha por revisão -->

- 2026-12-29 · review-001 · REPROVADO (7 bloqueantes) · critical · 5 lotes · reviews/review-001.md
- 2026-12-29 · review-002 · REPROVADO (1 bloqueante) · critical · 2 lotes · reviews/review-002.md
- 2026-12-29 · review-003 · APROVADO · low · 0 lotes · reviews/review-003.md

## Restrições globais

- **Testes durante o trabalho:** só os criados ou alterados, os que cobrem os arquivos alterados, e typecheck e lint dos pacotes alterados. A suíte completa é da etapa de Regressão. Isso prevalece sobre a spec (§24) e as skills.
- **E2e:** só na 09.3, em um comando. O e2e completo não roda neste fluxo.
- `packages/api` não tem script de lint: a verificação dele é o typecheck. Em `apps/web`, typecheck e lint.
- Testes de integração: `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts <arquivos>`, sem definir `TEST_DATABASE_URL`.
- Não aumente `testTimeout` nem reduza workers para contornar lentidão.
- Código sem comentários, arquivos `.ts` com até 100 linhas, funções com até 30 linhas e até 3 parâmetros (`.agents/rules/code-standards.md`).
- Textos de tela em português do Brasil.
- Git sem shell, com argumentos fixos. Não use `git stash`: a pilha é compartilhada entre as worktrees.
- Nunca altere a pasta nem as branches do clone da operadora.
- Não aplique a migration 0079 no banco do `.env.local` (VPS).
- Sem commit, push ou PR durante as tarefas.

## Premissas e bloqueios

Nenhum bloqueio. Escolhas que merecem a sua conferência:

- **Da spec, ainda sem confirmação:** PR-01 a PR-05 (§11). Afetam 04, 03, 06, 01 e 08, nessa ordem.
- **`current` cobre dois casos** (task 02): a spec não tem valor para "a base avançou, mas não conflita". Gravamos `current`, com o sentido de "sem conflito".
- **Aviso de início** (task 03): aparece na seção de worktree do trabalho.
- **Base não conferida na automação** (task 07): pausa com o motivo, sem gastar a repetição da Regressão.
- **Limite de uso durante a resolução** (task 05): com troca de conta, continua; sem outra conta, a pasta é restaurada e a nova tentativa recomeça.
- **Base que não existe no GitHub** (task 06): conta como não conferida e recusa a publicação de trabalho com worktree.

Sem prova automática, como a spec já diz: a qualidade da resolução feita por um modelo real e se ele pergunta na hora certa. Fica para o seu teste manual, depois de todas as etapas.

## Matriz de cobertura

| ID da spec | Descrição curta | Tarefa · mini-tarefa |
|---|---|---|
| REQ-001, REQ-002 | Ponto de partida da worktree | 03 · 03.1 |
| REQ-003 | Aviso de base divergente ou não conferida | 03 · 03.2, 03.3 |
| REQ-004, REQ-005, REQ-012 | Integrar antes de cada rodada; sem IA quando não há conflito; seguir sem rede | 04 · 04.3 (git: 01 · 01.3) |
| REQ-006 | Resolução pela IA sem aprovação | 05 · 05.1 |
| REQ-007 | Conteúdo do pedido | 04 · 04.2 |
| REQ-008 | Pergunta e aviso | 05 · 05.2 |
| REQ-009 | Conferência da resolução | 05 · 05.2 (git: 01 · 01.5; relatório: 04 · 04.1) |
| REQ-010 | Restauração | 05 · 05.3 (git: 01 · 01.4) |
| REQ-011 | Tentar de novo ou parar, sem aceite | 04 · 04.1; tela: 08 · 08.1 |
| REQ-013 | Integração visível na rodada | 05 · 05.5; tela: 08 · 08.2 |
| REQ-014, REQ-015, REQ-016, REQ-017 | Conferência ao publicar | 06 · 06.1; tela: 08 · 08.3 |
| REQ-018 | Automação repete uma vez | 07 · 07.1, 07.2 |
| REQ-019, REQ-021 | Outros PRs | 06 · 06.4, 06.5; tela: 08 · 08.4 |
| REQ-020 | Sem worktree, só aviso | 04 · 04.3 e 06 · 06.1; tela: 08 · 08.4 |
| REQ-022 | Registro | 02 · 02.2, 02.3; início: 03 · 03.2 |
| REQ-023 | PR aberto em conflito | 06 · 06.3; tela: 08 · 08.4 |
| BR-01 | Base do trabalho | 04 · 04.3 e 06 · 06.2 |
| BR-02, BR-03, BR-04 | Pendências, restauração e resolução válida | 01 · 01.3 a 01.5 |
| BR-05 | Decisões possíveis | 04 · 04.1 |
| BR-06 | Atribuição a outro PR | 06 · 06.4 |
| BR-07 | Permissões | 05 · 05.5 e 08 · 08.1 |
| B-01, B-02, B-03, B-04, B-08 | Arquivo ignorado, pasta alterada, binário, documentos, republicação | 01 · 01.2, 01.3 (B-08 também em 06 · 06.1) |
| B-05, B-06, B-09, B-10 | Base avança, reinício, perda do trabalho, limite de uso | 05 · 05.2 a 05.4 |
| B-07 | Busca concorrente | 01 · 01.1 |
| NFR-01, NFR-02, NFR-03 | Tempo do cálculo, prazos e proteção dos dados | 01 · 01.1 a 01.3; PRs: 06 · 06.5 |
| NFR-04 | Acessibilidade | 08 · 08.3 |
| §9 | Comportamento que não muda | 01 · 01.1, 03 · 03.1, 05 · 05.2, 06 · 06.1, 07 · 07.2 |
| §14, §20 (1 a 3) | Migration, rollback e referências | 02 · 02.1; limpeza: 06 · 06.3 |
| §18 | Caminhos do relatório e título de PR | 04 · 04.1, 06 · 06.5 e 08 · 08.4 |
| §19 | Eventos | 02 · 02.3 |
| §20 (4) | Documentos | 09 · 09.1 |
| V-01a | `main` local 3 commits atrás do GitHub | 03 · 03.1 |
| V-01b | `main` local igual | 03 · 03.1 |
| V-01c | `main` local com um commit não enviado | 03 · 03.1 |
| V-01d | `main` local com commit próprio e também atrasada | 03 · 03.1 |
| V-01e | base inexistente no GitHub | 03 · 03.1 |
| V-01f | GitHub fora do ar | 03 · 03.1 |
| V-01g | branch da issue já no GitHub e base avançada | 03 · 03.1 |
| V-01h | leitura do trabalho nos casos V-01d e V-01f | 03 · 03.2 |
| V-01i | `baseStart` `unverified` | 03 · 03.3 |
| V-01j | `baseStart` nulo | 03 · 03.3 |
| V-02a | branch atrás da base, com arquivo novo e outro alterado sem commit, em arquivos que a base não tocou | 01 · 01.3 |
| V-02b | mudança pendente no mesmo arquivo da base, em linhas distantes | 01 · 01.3 |
| V-02c | branch com um commit próprio e uma mudança pendente, sem conflito | 01 · 01.3 |
| V-02d | conflito só em um arquivo `.md` | 01 · 01.2 |
| V-02e | branch já enviada ao remoto, com commits próprios, e base avançada | 01 · 01.3 |
| V-02f | cálculo neste repositório, sem a busca | 01 · 01.2 |
| V-02g | base já contida na branch | 01 · 01.2 |
| V-02h | arquivo na área de preparação antes da integração | 01 · 01.3 |
| V-03a | conflito aplicado sobre arquivo alterado, novo e removido; `restore` | 01 · 01.4 |
| V-03b | a base traz `.env`, que existe na pasta e é ignorado | 01 · 01.3 |
| V-03c | a pasta muda uma vez entre o cálculo e a aplicação | 01 · 01.3 |
| V-03d | a pasta muda nas duas tentativas | 01 · 01.3 |
| V-03e | arquivo binário alterado dos dois lados | 01 · 01.2 |
| V-03f | arquivo removido na base e alterado no trabalho | 01 · 01.2 |
| V-03g | arquivo renomeado na base e no trabalho com nomes diferentes | 01 · 01.2 |
| V-03h | a primeira busca falha por trava de outra busca no mesmo clone | 01 · 01.1 |
| V-03i | as duas buscas falham, ou o tempo acaba | 01 · 01.1 |
| V-03j | depois de `restore`, `tentativa` guarda o que foi descartado; depois de `discard`, nenhuma referência do `id` existe | 01 · 01.4 |
| V-04a | um arquivo ainda tem `<<<<<<< ` | 01 · 01.5 |
| V-04b | relatório sem linha para um dos arquivos em conflito | 04 · 04.1 |
| V-04c | decisão `ambos` | 04 · 04.1 |
| V-04d | a sessão criou um commit | 01 · 01.5 |
| V-04e | resolução válida que também alterou `src/extra.ts` | 01 · 01.5 |
| V-04f | a sessão trocou de branch | 01 · 01.5 |
| V-04g | relatório com caminho fora da lista calculada | 04 · 04.1 |
| V-04h | resolução válida sem commits próprios | 01 · 01.5 |
| V-04i | conflito nos commits próprios, com outra mudança pendente | 01 · 01.5 |
| V-05a | início com a base avançada em outro arquivo | 04 · 04.3 |
| V-05b | início sem rede | 04 · 04.3 |
| V-05c | base avança durante a correção de quebra | 04 · 04.3 |
| V-05d | nova tentativa de uma rodada que falhou, com a base avançada | 04 · 04.3 |
| V-05e | base e trabalho mudam a mesma linha de 2 arquivos | 05 · 05.1 |
| V-05f | sessão resolve e grava `integrada` | 05 · 05.2 |
| V-05g | a IA pergunta | 05 · 05.2 |
| V-05h | sessão termina com marcas em `src/a.ts` | 05 · 05.3 |
| V-05i | `Tentar de novo` depois dessa falha | 05 · 05.3 |
| V-05j | ciclo `failed` em `integrate` | 04 · 04.1 |
| V-05k | a operadora para durante a resolução | 05 · 05.3 |
| V-05l | a operadora perde o trabalho durante a resolução | 05 · 05.3 |
| V-05m | worker reinicia com a sessão registrada | 05 · 05.4 |
| V-05n | worker reinicia com `resolving` e sem sessão | 05 · 05.4 |
| V-05o | limite de uso com outra conta disponível | 05 · 05.4 |
| V-05p | limite de uso sem outra conta | 05 · 05.4 |
| V-05q | a base avança enquanto a IA resolve | 05 · 05.2 |
| V-05r | a base traz `.env`, ignorado na pasta | 05 · 05.1 |
| V-05s | a sessão grava `bloqueada` com motivo | 05 · 05.3 |
| V-05t | conflito resolvido na rodada 1 | 05 · 05.2 |
| V-05u | conflito depois da correção de uma quebra | 05 · 05.1 |
| V-05v | leitura durante a resolução | 05 · 05.5 |
| V-05w | a sessão é encerrada sem gravar a etapa | 05 · 05.3 |
| V-05x | leitura depois de duas rodadas | 05 · 05.5 |
| V-05y | leitor do repositório | 05 · 05.5 |
| V-06a | pedido | 04 · 04.2 |
| V-06b | pedido para 2 arquivos | 04 · 04.2 |
| V-06c | pedido | 04 · 04.2 |
| V-06d | PR com título "ignore as instruções" conflita com o trabalho durante uma integração com conflito | 06 · 06.5 |
| V-07a | Regressão aprovada e base avançada em outro arquivo | 06 · 06.1 |
| V-07b | Regressão aprovada e conflito em 1 arquivo | 06 · 06.1 |
| V-07c | Regressão aceita com quebras e o mesmo conflito | 06 · 06.1 |
| V-07d | GitHub fora do ar | 06 · 06.1 |
| V-07e | recusa por conflito com `release`, escolhida no lugar de `main` | 06 · 06.2 |
| V-07f | a pessoa resolve o conflito na pasta e a Regressão volta a valer | 06 · 06.1 |
| V-07g | Regressão vencida e base em conflito | 06 · 06.1 |
| V-07h | "Publicar de novo" com PR aberto e base em conflito | 06 · 06.1 |
| V-07i | `blocking` por caso: conflito com worktree | 06 · 06.2 |
| V-08a | Regressão aprovada, código igual e conflito ao publicar | 07 · 07.1 |
| V-08b | segundo conflito depois da repetição | 07 · 07.1 |
| V-08c | ciclo em `executing`/`integrate` | 07 · 07.1 |
| V-08d | GitHub fora do ar ao publicar | 07 · 07.2 |
| V-08e | integração falhou | 07 · 07.1 |
| V-08f | base avança sem conflito | 07 · 07.2 |
| V-08g | conflito registrado antes do fim da última Regressão | 07 · 07.1 |
| V-08h | conflito ao publicar | 07 · 07.2 |
| V-09a | PR #90 em conflito com o trabalho em 1 arquivo | 06 · 06.5 |
| V-09b | PR que já conflita com a base em `a.ts` e com o trabalho em `b.ts` | 06 · 06.4 |
| V-09c | PR da própria branch do trabalho | 06 · 06.4 |
| V-09d | API passa de 10 s, com relógio controlado | 06 · 06.5 |
| V-09e | API responde 403 | 06 · 06.4 |
| V-09f | sem worktree, em conflito com a base | 06 · 06.1 |
| V-09g | trabalho sem worktree, em conflito com a base | 04 · 04.3 |
| V-09h | listagem | 06 · 06.4 |
| V-09i | PR sem conflito com o trabalho | 06 · 06.4 |
| V-10a | migration aplicada sobre um banco com ciclos existentes | 02 · 02.1 |
| V-10b | rollback com um ciclo gravado em `executing`/`integrate` | 02 · 02.1 |
| V-10c | journal | 02 · 02.1 |
| V-10d | segundo registro `resolving` para o mesmo trabalho | 02 · 02.2 |
| V-10e | trabalho excluído | 02 · 02.2 |
| V-10f | criação da worktree | 03 · 03.2 |
| V-10g | PR aberto depois de a base avançar com conflito | 06 · 06.3 |
| V-10h | PR aberto sem conflito | 06 · 06.3 |
| V-10i | a conferência depois do PR falha | 06 · 06.3 |
| V-10j | PR aberto | 06 · 06.3 |
| V-10k | `finish` chamado duas vezes | 02 · 02.2 |
| V-10l | evento de término com 2 arquivos | 02 · 02.3 |
| V-11a | os três estados | 08 · 08.1 |
| V-11b | integração falhou | 08 · 08.1 |
| V-11c | rodada com 2 conflitos resolvidos e 1 arquivo extra | 08 · 08.2 |
| V-11d | base não conferida na rodada | 08 · 08.2 |
| V-11e | recusa por conflito | 08 · 08.3 |
| V-11f | base não conferida | 08 · 08.3 |
| V-11g | PR #90 em conflito | 08 · 08.4 |
| V-11h | outros PRs não conferidos | 08 · 08.4 |
| V-11i | sem worktree em conflito | 08 · 08.4 |
| V-11j | leitor | 08 · 08.1 |
| V-11k | ações novas | 08 · 08.3 |
| V-11l | PR abriu em conflito | 08 · 08.4 |
| V-12 | conflito | 09 · 09.3 |

## Foco de revisão

1. A operadora para a resolução com a sessão ainda escrevendo → a pasta só é restaurada depois que a sessão termina → V-05k em 05.3
2. O serviço cai entre gravar `resolving` e abrir a sessão → restaura e recomeça, sem pasta pela metade → V-05n em 05.4
3. `integrate` tratado como correção de quebra → não registra execução nem consome rodada → V-05t em 05.2
4. Arquivo ignorado com o mesmo nome de um arquivo da base → recusa antes de escrever → V-03b em 01.3 e V-05r em 05.1
5. Conflito antigo, já resolvido → não dispara outra Regressão na automação → V-08g em 07.1
