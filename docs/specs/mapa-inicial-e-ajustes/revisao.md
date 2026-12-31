# Revisão da execução: mapa inicial do projeto, mini diálogo de ajustes e issue pelo mapa

veredito: aprovada

Rodada 3, comparada com os critérios aprovados (versão 1). A branch não tem commits próprios; a revisão cobriu as mudanças não commitadas. Os dezoito critérios estão cumpridos.

| Critério | Situação | Evidência ou motivo |
|---|---|---|
| CA-01 | cumprido | Botão só sem entidade ativa: `apps/web/src/features/application-map/components/MapWorkspace.tsx:34`. Recusa no servidor: `packages/api/src/infra/database/dao/application-map/mapReadingGuard.ts:7`. Testes: `packages/api/test/project-reading-request.test.ts:12`, `:19` e `:25`; `adjust/ProjectReading.test.tsx:29` |
| CA-02 | cumprido | Pendência da rodada 2 corrigida: máscara própria da leitura em `packages/api/src/application/application-map/projectTextMask.ts`, aplicada ao arquivo inteiro antes do recorte e da busca. Todos os formatos apontados na rodada 2 foram repetidos em sonda pela leitura real e saíram mascarados. Testes: `packages/api/src/application/application-map/projectTextMask.test.ts` e `packages/api/test/project-reading-secrets.test.ts`. Commit único, credencial, ferramentas de consulta e caminhos com ponto: `packages/api/test/project-reading-context.test.ts:8` e `:29`. Limite registrado abaixo: senhas sem formato próprio, reconhecíveis só pelo contexto |
| CA-03 | cumprido | Limite de um nível interno: `packages/api/src/application/application-map/planEntityOperations.ts:39`. Testes: `packages/api/test/project-reading-map.test.ts:21` e `apps/web/e2e/application-map-adjust.spec.ts:9` |
| CA-04 | cumprido | `packages/api/src/application/application-map/projectReadingRules.ts:34`. Testes: `packages/api/test/project-reading-map.test.ts:31` e `:72` |
| CA-05 | cumprido | Agente das Configurações, máquina do pedido, cancelamento e repetição: `packages/api/test/project-reading-lifecycle.test.ts`. Andamento, cancelamento e nova tentativa na tela: `adjust/ProjectReading.test.tsx:44` e `:55` |
| CA-06 | cumprido | Limite de saída próprio da leitura em `packages/api/src/infra/application-map/projectReadingGateway.ts`. Um mapa com 300 entidades e 600 conexões foi gravado pelas CLIs falsas do Claude Code e do Codex (`packages/api/test/project-reading-capacity.test.ts:22`), e o pedido comum segue limitado (`:39` e `packages/api/test/project-reading-map.test.ts:56`). Observação: a leitura aceita até 900 mudanças por resposta (`mapOutputSchema.ts`); acima disso a resposta inteira é recusada, em vez de só o excedente |
| CA-07 | cumprido | `packages/api/src/infra/database/dao/application-map/drizzleMapDao.ts:68`. Testes: `packages/api/test/project-reading-lifecycle.test.ts:52`, com duas transações reais, e `adjust/ProjectReading.test.tsx:61` |
| CA-08 | cumprido | Aviso sem chamar o agente: `packages/api/test/project-reading-map.test.ts:64`. Exemplos no mini diálogo e no chat: `adjust/ProjectReading.test.tsx:83` e `chat/MapChat.test.tsx`. Observação: depois do aviso, os exemplos ficam só no chat (`adjust/AdjustDialog.tsx:21`), e o teste da linha 76 diz conferir os exemplos, mas confere só o botão |
| CA-09 | cumprido | Chat fechado ao abrir: `apps/web/src/features/application-map/hooks/useMapOverlays.ts:10`. Três larguras e teclado: `components/MapPanels.test.tsx:42`, `:51`, `:66` e `:79` |
| CA-10 | cumprido | `adjust/AdjustDialog.test.tsx:37` e `apps/web/e2e/application-map-adjust.spec.ts:32` |
| CA-11 | cumprido | Gravado, recusado, pergunta, falha e remoção: `adjust/AdjustDialog.test.tsx:48`, `:59`, `:64` e `:70`. Andamento: `:88` |
| CA-12 | cumprido | `adjust/AdjustDialog.test.tsx:77` e `:88` |
| CA-13 | cumprido | `apps/web/src/features/application-map/components/MapActions.tsx:25`. Testes: `adjust/IssuePanel.test.tsx:35` e `:40` |
| CA-14 | cumprido | O painel usa a mesma etapa da tela de Issues, sem trilho nem fontes e sem navegação: `apps/web/src/features/issues/issue-composer/components/IssueConversation.tsx:39`. Teste de anexo, ditado e endereço: `adjust/IssuePanel.test.tsx:49`. Rascunho, prévia e publicação vêm do código compartilhado e não foram exercitados dentro do painel |
| CA-15 | cumprido | `apps/web/src/features/application-map/adjust/issueText.ts`. Teste: `adjust/IssuePanel.test.tsx:40` |
| CA-16 | cumprido | `adjust/IssuePanel.test.tsx:59` e `:74`; tarefa vista na tela de Issues em `apps/web/e2e/application-map-adjust.spec.ts:32` |
| CA-17 | cumprido | Membro sem autorização do GitHub monta o mapa de um repositório público, sem envio de credencial (`packages/api/test/project-reading-public.test.ts:26`). Privado e interno são recusados (`:46`), e arquivado antes ou depois do pedido também (`:55`). Permissões e motivo na tela: `packages/api/test/application-map-access-cases.ts` e `adjust/ProjectReading.test.tsx:37` |
| CA-18 | cumprido | Testes atuais do mapa e da conversa de Issues adaptados e aprovados. E2e na sessão: `application-map.spec.ts` repetido depois das correções da rodada 1; `application-map-navigation.spec.ts` e `task-workspace.spec.ts` aprovados antes delas, sem mudança no código que exercitam. Dezesseis jornadas de `task-workspace.spec.ts` já estavam desativadas e não contam como prova. A consulta ao GitHub da conversa de Issues mudou só para repositório público sem autorização: deixa de enviar um cabeçalho vazio |

Os caminhos que começam em `adjust/`, `chat/` e `components/` ficam em `apps/web/src/features/application-map/`.

## Correção da rodada 2

- Outros formatos de segredo na leitura (CA-02): corrigida. Conferidos de novo: senha em endereço de conexão, inclusive na busca, `glpat-`, `sk_test_`, `Bearer` com JWT, `secretKey`, `privateKey`, `accessKey`, senha padrão depois de `process.env.X ??`, `npm_`, `GOCSPX-`, webhook do Slack, bloco YAML, senha com espaços e `<password>`.

## Limite que não impede a aprovação

O CA-02 pede a máscara de valores com formato de segredo. Uma senha comum, sem formato próprio e fora de um campo com nome de segredo, ainda chega ao agente. A sonda encontrou estes casos:

- argumento de função: `setPassword("...")`, `login("app", "...")` e `getConnection(url, "app", "...")`;
- `default = "..."` dentro de `variable "db_password"` no Terraform;
- opções de comando: `--requirepass ...` e `mysql -p...`;
- valor dentro de um grupo com nome de segredo: `senhas = { ana: "..." }`.

Se a operadora quiser cobrir também esses casos, é uma melhoria da máscara, sem mudança nos critérios.

## O que foi executado

- Nesta revisão: 229 testes unitários da api (mapa e GitHub), 39 de integração da leitura do projeto e o typecheck da api, todos aprovados.
- Nesta revisão: uma sonda temporária, já removida, com 14 arquivos lidos pelo caminho completo.
- Citados da correção, sem mudança de código depois: 229 testes de integração do mapa, da leitura e das consultas ao GitHub.
- Citados da rodada 2, sem mudança de código da web depois: 87 testes de componentes do mapa, typecheck e lint da web. A api não tem script de lint.
- Citados, e2e: o do mapa inicial (`application-map-adjust.spec.ts:9`) passou depois da última correção; o de ajuste com criação de issue (`:32`) e `application-map.spec.ts` passaram depois das correções da rodada 1, sem mudança no código que exercitam.

Sem prova automática: a qualidade do mapa com Claude Code e Codex reais, e se um modelo real consegue responder um mapa no tamanho máximo.
