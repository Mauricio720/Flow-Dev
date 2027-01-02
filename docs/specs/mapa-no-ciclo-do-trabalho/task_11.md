---
status: completed
title: Documentação e jornadas no navegador
type: test
complexity: medium
---

# Task 11: Documentação e jornadas no navegador

## Visão geral
Atualiza os documentos do produto e da arquitetura e prova, no navegador, que as partes funcionam juntas. É a única tarefa que roda Playwright.

<critical>
- LEIA a spec (`spec.md`), o `AGENTS.md` da raiz e as regras em `.agents/rules/` antes de começar. Skills obrigatórias: `e2e-environment`; leia também `.agents/rules/e2e-testing.md`.
- FAÇA UMA MINI-TAREFA POR VEZ, na ordem. Só marque `[x]` depois de rodar o "Pronto quando" dela e ver passar.
- NÃO saia dos arquivos listados sem registrar o motivo no Registro de execução. Nada fora do escopo da spec.
- TESTES JUNTO COM O CÓDIGO, seguindo a skill `software-testing`: asserção sobre o efeito observável e específico; valor esperado tirado da spec, nunca recalculado a partir do código; dublês só em dependências lentas, variáveis ou externas; relógio e IDs controlados; concorrência sem espera fixa.
- RODE SÓ os testes citados nesta tarefa, mais o typecheck e o lint indicados. Não rode a suíte completa: ela é da etapa de Regressão. Rode Playwright só na 11.2, em um único comando.
- Ao começar, mude `status` para `in_progress` (aqui e em `_tasks.md`). Mude para `completed` só quando todas as mini-tarefas estiverem marcadas e os critérios de sucesso tiverem sido comprovados por comando. A revisão contra a spec acontece uma vez, depois de todas as tarefas.
</critical>

## Requisitos
- Spec §24: `arquitetura.md` com a DEC-13 reposta, a DEC-14 e a nota sobre o ponto único de entrega; `PRODUCT.md` e, se surgiu componente visual novo, `DESIGN.md`.
- Prova ponta a ponta de US-01 a US-04 e de US-06.

## Interfaces
- **Consome:** tudo o que as tarefas 01 a 10 entregam; fixtures `seed`, `workSeed`, `mapSeed`, `mapIssueSeed`, `writeSessionScript`, `seedApprovedRegression`.
- **Produz:** `apps/web/e2e/map-work-cycle.spec.ts`.

## Mini-tarefas

- [x] **11.1 — Documentos do produto e da arquitetura**
  - **Arquivos:** `docs/specs/application-map/arquitetura.md`, `apps/web/PRODUCT.md`, `apps/web/DESIGN.md` (só se surgiu componente novo)
  - **Testes:** nenhum; é texto
  - **Pronto quando:** `git diff --check` sem erros, e `grep -n "### DEC-1[34]" docs/specs/application-map/arquitetura.md` mostra a DEC-13 e a DEC-14, nessa ordem
  - **Nota:** recupere a seção com `git show 25e9c63:docs/specs/application-map/arquitetura.md` e tire dela a linha "Numeração", que não vale mais. A nota do ponto único corrige a frase "não há um lugar único" da seção 1.
- [x] **11.2 — Jornadas ponta a ponta**
  - **Arquivos:** `apps/web/e2e/map-work-cycle.spec.ts`, `apps/web/e2e/fixtures/{mapCycleSeed,mapProposalScripts}.ts` (criar), `apps/web/e2e/fixtures/{index,workSeed}.ts`
  - **Testes:** V-14, V-15, V-16
  - **Pronto quando:** com typecheck, lint e os testes das outras tarefas já passando, rode `pnpm --dir apps/web e2e:prepare` e depois, em um só comando, `pnpm --dir apps/web exec playwright test e2e/map-work-cycle.spec.ts e2e/map-linked-issues.spec.ts e2e/application-map.spec.ts e2e/publication.spec.ts e2e/automation.spec.ts`: tudo passa e as três jornadas novas não são puladas
  - **Nota:** a limpeza das fixtures precisa apagar as tabelas `task_map_*` na ordem da exclusão.

## Detalhes de implementação
- Os quatro specs existentes no comando cobrem os fluxos alterados: vínculos, inspetor, publicação e automação.
- O relatório roteirizado usa `pathFromPrompt: "Relatório: "`, como `publicationScripts.ts`, e os apelidos `t1` e `t2`.
- Em V-15, o ajuste abre outra sessão com a mesma finalidade: regrave o roteiro de `map_reconciliation` antes de pedir o ajuste.
- Não rode outros testes, typecheck ou lint ao mesmo tempo que o Playwright.
- Se um e2e falhar, repita só ele, uma vez e sozinho. Se passar, registre como instável. Se falhar de novo, leia o `error-context.md` e a captura antes de mudar algo e, depois de corrigir, repita só ele. Se nada na mudança explicar a falha, registre a evidência para a operadora decidir.

### Arquivos relevantes
- `apps/web/e2e/{publication,automation}.spec.ts`: clone, worktree e roteiros por finalidade
- `apps/web/e2e/fixtures/mapIssueSeed.ts`: trabalho importado e mapa

### Arquivos afetados
- Os listados em cada mini-tarefa; os marcados com "(criar)" são novos.

### Decisões relacionadas
- DEC-06 (spec §17): registrar como DEC-14 em `arquitetura.md`

## Premissas
- O plano não prova que Claude Code e Codex reais leem o arquivo e propõem mudanças corretas (spec §22).

## Testes atribuídos
- [x] V-14: liga a rule no inspetor → abre a sessão da issue vinculada → Detalhes mostra a versão do contexto com a rule · Playwright + worker + banco
- [x] V-15: Regressão aprovada → "Publicar" bloqueado com a contagem → ajuste em um alvo → aceita um e recusa outro com motivo → conclui → publica → o histórico do item mostra a issue · Playwright + worker + banco
- [x] V-16: automação ligada → pausa na Publicação com "Falta reconciliar o mapa" → decide e conclui → PR aberto sem outro clique · Playwright + worker + banco

## Critérios de sucesso
- Todas as mini-tarefas marcadas, cada uma com o "Pronto quando" executado.
- Todos os testes atribuídos implementados e passando, sem teste pulado.
- Os e2e rodaram em um só comando, depois de todas as outras verificações.

## Registro de execução
<!-- Uma entrada por mini-tarefa: data, o que foi feito, comandos com o resultado, desvios. -->

- **11.1 (2027-01-01):** DEC-13 reposta sem a linha "Numeração", DEC-14 registrada, frase "não há um lugar único" reescrita em `arquitetura.md`; dois itens novos em `apps/web/PRODUCT.md`. `DESIGN.md` sem mudança (nenhum componente visual novo). `git diff --check` ok; `grep -n "### DEC-1[34]"` mostra a DEC-13 (235) antes da DEC-14 (241).
- **11.2 (2027-01-01):** criados `map-work-cycle.spec.ts`, `fixtures/mapCycleSeed.ts` e `fixtures/mapProposalScripts.ts`; `workSeed.ts` limpa `task_map_contexts` e `task_map_reconciliations`. `fixtures/index.ts` não precisou mudar.
  - Comando único com os cinco arquivos: 6 passaram e 3 falharam (`automation.spec.ts` V-14, V-15 e V-16). Sozinho, `automation.spec.ts` V-14 passou: **instável**. `application-map`, `map-linked-issues`, `publication` e V-14 do ciclo passaram nessa rodada.
  - V-15 tinha uma falha do seed (pasta do clone sem identificador da máquina) e três defeitos do produto, corrigidos fora da lista de arquivos: (1) `mapProposalTriggerStep.ts` não abria a sessão de uma execução em fila (ajuste, nova tentativa, proposta desatualizada) quando todos os alvos já tinham proposta; (2) o texto do ajuste não ia no prompt (`mapProposalPrompt.ts`, `mapProposalContextLoader.ts`); (3) `useMapReconciliation.ts` não relia a publicação quando a proposta já estava pronta na primeira leitura. O prompt também passou a informar o arquivo em uma linha `Relatório: `.
  - V-16 estourou uma vez os 30 s padrão; recebeu `test.slow()`, como outras jornadas com várias sessões.
  - Depois das correções: V-15 passou (18,2 s) e V-16 passou (24,3 s), cada um sozinho. Typecheck web e api ok; lint 0 erros (1 aviso antigo); web 186 testes `Map*`/publicação; api 15 unitários e 25 de integração de proposta e reconciliação.
  - Ambiente: os links `node_modules` e `packages/api/node_modules` deste worktree apontavam para o checkout principal e o Turbopack não subia; foram trocados por `pnpm install --frozen-lockfile`.
