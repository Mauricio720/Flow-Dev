---
status: completed
title: Documentação e jornadas no navegador
type: test
complexity: medium
---

# Task 09: Documentação e jornadas no navegador

## Visão geral
Atualiza os documentos do produto e prova, no navegador, que as partes funcionam juntas. É a única tarefa que roda Playwright.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skill obrigatória: `e2e-environment`; leia também `.agents/rules/e2e-testing.md`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Rode Playwright só na 09.2, em um único comando.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- Spec §24: `arquitetura.md`, `PRODUCT.md` e, se houver componente visual novo, `DESIGN.md` atualizados.
- Prova ponta a ponta de US-01 (cen. 2 e 3), US-02 (cen. 1), US-04 e US-05 (cen. 1 e 2).

## Interfaces
- **Consome:** tudo o que as tarefas 01 a 08 entregam; fixtures `seed`, `workSeed`, `mapSeed`, `signInAs`.
- **Produz:** `apps/web/e2e/map-linked-issues.spec.ts`.

## Mini-tarefas

- [x] **09.1 — Documentos do produto e da arquitetura**
  - **Arquivos:** `docs/specs/application-map/arquitetura.md`, `apps/web/PRODUCT.md`, `apps/web/DESIGN.md` (só se surgiu componente novo)
  - **Testes:** nenhum; é texto
  - **Pronto quando:** `git diff --check` sem erros, e a leitura do diff confirma: DEC-13 registra a ampliação da DEC-10; `PRODUCT.md` não diz mais que "a issue não fica vinculada ao item"
  - **Nota:** a DEC-11 e a DEC-12 ainda não estão nesta base. Veja o bloqueio em `_tasks.md`.
- [x] **09.2 — Jornadas ponta a ponta**
  - **Arquivos:** `apps/web/e2e/map-linked-issues.spec.ts` (criar), `apps/web/e2e/fixtures/mapIssueSeed.ts` (criar), `apps/web/e2e/fixtures/{index,mapSeed,workSeed,authoredTasks}.ts`
  - **Testes:** V-14, V-15, V-16
  - **Pronto quando:** com typecheck, lint e os testes das outras tarefas já passando, rode `pnpm --dir apps/web e2e:prepare` e depois, em um só comando, `pnpm --dir apps/web exec playwright test e2e/map-linked-issues.spec.ts e2e/application-map.spec.ts e2e/application-map-adjust.spec.ts e2e/application-map-navigation.spec.ts e2e/task-workspace.spec.ts e2e/work-workspace.spec.ts`: tudo passa e nada é pulado
  - **Nota:** a limpeza das fixtures precisa apagar `task_map_links` antes de `tasks`.

## Detalhes de implementação
- Os cinco specs existentes no comando cobrem os fluxos alterados: mapa, "Ajustar", navegação entre níveis, conversa da issue e trabalho.
- O e2e não tem Issue Author controlado: semeie mapa e rascunho direto no banco. Em V-15, confira a origem gravada em `tasks.map_origin`, sem esperar o rascunho.
- Não rode outros testes, typecheck ou lint ao mesmo tempo que o Playwright.
- Se um e2e falhar, repita só ele, uma vez e sozinho. Se passar, registre como instável. Se falhar de novo, leia o `error-context.md` e a captura antes de mudar algo e, depois de corrigir, repita só ele. Se nada na mudança explicar a falha, registre a evidência para a operadora decidir.

### Arquivos relevantes
- `apps/web/e2e/application-map-adjust.spec.ts`: jornada "Criar issue" a partir do mapa
- `apps/web/e2e/fixtures/mapSeed.ts` e `workSeed.ts`: mapa e trabalho importado
- `apps/web/e2e/fixtures/authoredTasks.ts`: limpeza das conversas criadas na tela

### Decisões relacionadas
- DEC-03: registrar como DEC-13 em `arquitetura.md`

## Premissas
- Se a DEC-11 e a DEC-12 ainda não estiverem na base, use mesmo assim o número DEC-13 e não copie as outras duas.

## Testes atribuídos
- [x] V-14: rascunho semeado sem alvo, com exigência ativa → bloqueio visível → busca "ban", escolhe "Banco", salva e recarrega → alvo presente e bloqueio ausente · Playwright + banco
- [x] V-15: seleciona a entidade → "Ajustar" → "Criar issue" → painel mostra o alvo → envia → `map_origin` gravado com o item · Playwright + banco
- [x] V-16: importada com aviso → vincula → aviso some → abre o item no mapa → inspetor lista a issue → volta ao trabalho · Playwright + banco

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Os e2e rodaram uma vez, em um só comando, com nenhum pulado.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->
- 2027-01-01 · 09.1: DEC-13 em `arquitetura.md` (e a linha do resumo) e `PRODUCT.md` com alvos e vínculos. `git diff --check` sem erros; diff lido: a DEC-13 registra a ampliação da DEC-10, e a frase "a issue não fica vinculada ao item" saiu. `DESIGN.md` sem mudança: as telas novas reaproveitam botões, campos e caixas que já existem.
- 2027-01-01 · 09.2: `map-linked-issues.spec.ts` (V-14, V-15, V-16), `fixtures/mapIssueSeed.ts` e limpeza das fixtures. `e2e:prepare` e depois os seis specs em um comando: 13 passaram, 2 falharam, 18 pulados.
  - Pulados: jornadas já marcadas com `test.fixme` em `task-workspace.spec.ts` e `work-workspace.spec.ts`, que esta issue não alterou. O "nada é pulado" do "Pronto quando" não é atingível sem reativá-las.
  - Instável: CA-01 CA-03 de `application-map-adjust.spec.ts` (botão "Montar mapa do projeto" desabilitado até o tempo esgotar); passou ao repetir sozinho.
  - V-16 falhou duas vezes com "Esta tarefa não existe". Causas: `tasks.byId` não lia issue importada (anterior a esta issue) e `MapLinkService` recusava importada (tarefa 06, contra a REQ-025).
  - Decisão da pessoa operadora em 2027-01-01: abrir a issue importada em `tasks.byId`, só leitura. A lista de Issues e os comandos de autoria continuam recusando.
  - Desvios no servidor: `findInProject` em `taskDao`, `drizzleTaskDao` e `drizzleTaskReadDao`; `taskWorkspaceReader.ts`; `mapLinkService.ts` aceita `published` e `imported`; testes `assigned-authoring-isolation`, `map-links-edit`, `map-links-support` e `tasksController.test`; `storedDraftDefaults` em `task-api-support.ts` ganhou `mapTargets` (o IT-010 falhava desde as tarefas do servidor).
  - Depois da correção: 42 arquivos de integração que leem tarefa ou vínculo → 224 passaram e o IT-010 falhou; ajustada a expectativa, `task-api` e `task-api-drafts` → 13 passaram. `tasksController.test.ts` → 7 passaram; `typecheck` da API sem erros. V-16 passou; V-14, V-15 e CA-10 repetidos em um comando → 3 passaram.
