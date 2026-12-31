---
status: completed
title: Jornadas no navegador, build e documentação
type: test
complexity: medium
---

# Task 09: Jornadas no navegador, build e documentação

## Visão geral
Prova que tela, fila, agente e banco funcionam juntos, com a CLI falsa. Também atualiza o `PRODUCT.md` e confere o build, porque há rotas novas.

<critical>
- LEIA a spec (`spec.md`) e as regras do projeto (AGENTS.md, `.agents/rules/`) antes de começar.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Dividir um arquivo para respeitar o limite de 100 linhas é permitido. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico, nada de `toBeTruthy` ou de só checar que não lança exceção; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e aleatoriedade controlados.
- NÃO rode a suíte completa nem o e2e completo. Os e2e desta feature rodam só na 09.3, em um só comando, sem outros testes, typecheck ou lint ao mesmo tempo.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas; não marque nada sem prova.
</critical>

## Requisitos
- US-01, US-02 e US-03 de ponta a ponta; REQ-032 ao recarregar e para outro membro.
- Spec §25: build, `PRODUCT.md` atualizado e os dois e2e em um só comando.

## Interfaces
- **Consome:** `createMapChatWorker` (05); a tela das tarefas 07 e 08; `seed.operator()`, `seed.project()` e `signInAs`.
- **Produz:** `startMapChatWorker(baseURL, scenario)` e `mapSeed` para os e2e.

## Mini-tarefas

- [x] **09.1 — Worker do mapa no ambiente e2e, roteiros e sementes**
  - **Arquivos:** `packages/api/test/e2e/mapChatWorker.ts` (criar); em `apps/web/e2e/`: `fixtures/mapChatWorker.ts`, `fixtures/mapChatScripts.ts`, `fixtures/mapSeed.ts`, `application-map.spec.ts`, `application-map-navigation.spec.ts` (criar), `fixtures/index.ts`, `globalSetup.ts`, `warmUpServer.ts`
  - **Testes:** nenhum executado aqui; escreve V-13a, V-14a e V-14b, que rodam na 09.3
  - **Pronto quando:** `pnpm --dir apps/web exec playwright test --list e2e/application-map.spec.ts e2e/application-map-navigation.spec.ts` lista os 3 testes; `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros
- [x] **09.2 — `PRODUCT.md` e build**
  - **Arquivos:** `apps/web/PRODUCT.md`
  - **Testes:** nenhum
  - **Pronto quando:** `PRODUCT.md` descreve o menu Mapa, a edição só pelo chat, a confirmação de remoção, os limites e o agente "System Design"; `pnpm build` termina sem erro e lista as rotas `/projects/[projectId]/map` e `/projects/[projectId]/map/[entityId]`
- [x] **09.3 — Rodada única dos e2e**
  - **Arquivos:** os da 09.1, se algum ajuste for necessário
  - **Testes:** V-13a, V-14a, V-14b
  - **Pronto quando:** depois de `pnpm --dir apps/web e2e:prepare`, `pnpm --dir apps/web test:e2e e2e/application-map.spec.ts e2e/application-map-navigation.spec.ts` termina com 3 testes passando e nenhum pulado
  - **Nota:** nada mais rodando ao mesmo tempo. Se um falhar, repita só ele, uma vez. Se passar, registre como instável. Se falhar de novo, leia o `error-context.md` antes de mudar algo e, depois de corrigir, repita só ele.

## Detalhes de implementação
Leia as skills `e2e-environment` e `software-testing` e `.agents/rules/e2e-testing.md`.

- Espelhe `packages/api/test/e2e/comprehensionWorker.ts` e `apps/web/e2e/fixtures/comprehensionWorker.ts`. O worker do mapa tem o próprio `HOME`, para o roteiro dele não se misturar com o do Skill Human.
- A CLI falsa escolhe a resposta pelo primeiro `match` contido no prompt, e o prompt leva as mensagens anteriores. Ordene os roteiros do último passo da jornada para o primeiro.
- Os roteiros usam os apelidos da 05 (`e…` por nome, `r…` dos removidos). Use nomes únicos e calcule os apelidos pela ordem descrita lá.
- Acrescente `/map` e `/map/<id>` ao aquecimento do servidor.
- Localize figuras por papel e nome acessível, nunca por classe do React Flow.
- V-14 semeia o mapa direto no banco e não usa o chat.

### Arquivos relevantes
- `apps/web/e2e/skill-human.spec.ts`: jornada com worker e CLI falsa.
- `packages/api/test/fixtures/agents/fakeCli.mjs`: `readHomeScenario`.

### Decisões relacionadas
- Spec §23: só duas jornadas; as regras ficam nos testes estreitos.

## Premissas
- `project-agents.spec.ts`, `project-context.spec.ts` e `skill-human.spec.ts` não entram na rodada. O menu e o quarto agente são acréscimos provados por V-15d e V-15g, e os seletores desses specs usam nomes exatos que não mudam.

## Testes atribuídos
Fronteira: Playwright, servidor, worker e PostgreSQL reais; CLI e GitHub falsos.
- [x] V-13a: mapa vazio → pedir o sistema distribuído → 7 figuras e a lista "Gravado" → pedir a remoção de uma entidade com conexões → confirmar → ela some → pedir de volta → ela volta com as conexões → recarregar → o mesmo mapa
- [x] V-14a: mapa semeado, só com o teclado → selecionar, mover, abrir um nível e voltar pelo caminho; recarregar mantém a posição e o nível
- [x] V-14b: outro membro do projeto abre o endereço do nível → vê o mesmo nível e o mesmo caminho

## Critérios de sucesso
- Mini-tarefas marcadas, com o "Pronto quando" executado.
- V-13a, V-14a e V-14b passando, sem `skip` nem `fixme`, com a contagem de passed, failed e skipped no registro.
- `pnpm build` sem erro.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data · mini-tarefa · o que foi feito · comandos e resultado · desvios. -->
- 2026-12-30 · 09.1 · Worker do mapa no ambiente e2e (HOME próprio), roteiros da CLI falsa, semente do mapa e as duas jornadas. · `playwright test --list` lista os 3 testes; `pnpm --dir packages/api typecheck` e `pnpm --dir apps/web typecheck` limpos; `pnpm --dir apps/web lint` 0 erros. · Desvio: `fixtures/mapPage.ts` criado para os localizadores usados pelas duas jornadas.
- 2026-12-30 · 09.2 · `PRODUCT.md` descreve o menu Mapa, a edição pelo chat, a confirmação de remoção, os limites e o agente "System Design". · `pnpm build` terminou sem erro e lista `/projects/[projectId]/map` e `/projects/[projectId]/map/[entityId]`.
- 2026-12-30 · 09.3 · Jornadas no navegador. · `pnpm --dir apps/web e2e:prepare` e depois os dois specs em um comando: 0 passed, 3 failed, 0 skipped. Repetidas uma a uma: V-14b passou (instável), V-14a passou (instável), V-13a falhou e, depois da correção abaixo, passou. Nenhuma ficou pulada. · Primeira rodada: os pacotes de JavaScript do `next dev` não responderam em 30 s (carga 35 em 8 núcleos) e a página ficou só no HTML do servidor. A V-13a leva 19 s dos 30 s do limite.
- 2026-12-30 · 09.3 · Defeito achado pela V-13a: `createMapChatService` gravava o pedido com a máquina `"local"`, então nenhum worker o assumia na aplicação. Corrigido em `applicationMapComposition.ts` com `machineIdentity`; `test/application-map-host.test.ts` falhava antes e passa depois. A V-14a e a V-14b não usam o envio pelo chat, por isso não foram repetidas depois da correção.
- 2026-12-30 · fora das mini-tarefas · V-04f (tarefa 04) falhava em parte das rodadas porque exigia o pai recuperado antes do filho, e a ordem depende de IDs aleatórios; a asserção agora confere os dois itens e os números 1 e 2. · `vitest --config vitest.integration.config.ts test/application-map`: 20 arquivos, 39 testes passaram; `pnpm --dir packages/api typecheck` limpo.
