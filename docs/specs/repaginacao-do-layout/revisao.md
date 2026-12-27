# Revisão da execução — Issue #70, rodada 3

veredito: aprovada

Critérios: `criterios.md`, versão 1. Comparação: mudanças não commitadas sobre `cd2f080`; a branch não tem commits próprios. Resultado: 23 cumpridos, nenhum pendente, nenhum bloqueado. A correção de CA-21, único pendente da rodada 2, foi confirmada.

Caminhos relativos a `apps/web/src`. `trabalho/` abrevia `features/issues/assigned-work/`.

| Critério | Situação | Evidência ou motivo |
| --- | --- | --- |
| CA-01 | cumprido | `app/globals.css:62` (claro) e `app/globals.css:156` (escuro) acrescentam etapas, estados e barras sem remover cor da paleta. `../DESIGN.md:247` descreve as cores e o uso. |
| CA-02 | cumprido | `app/themeContrast.test.ts` passa nos dois temas. Nome da etapa escrito em `trabalho/components/StageBar.tsx:15` e inteiro na aba. |
| CA-03 | cumprido | `trabalho/components/SessionDialog.tsx:29` ocupa a janela; foco devolvido em `trabalho/components/SessionDialogScope.tsx:25`. `SessionDialog.test.tsx` e e2e `session-conversation` passaram. |
| CA-04 | cumprido | Divisão 2 para 3 em `trabalho/components/SessionWorkspace.tsx:19`; sem documento, largura de leitura na linha 39. O e2e `session-workspace` mediu o documento entre 55% e 65%. |
| CA-05 | cumprido | Corrigido: `trabalho/components/SessionConversation.tsx:61` retira o aviso ao sair da sessão. `SessionWorkspace.test.tsx` cobre a troca para terminal externo, para sessão sem pergunta e para outra com pergunta. |
| CA-06 | cumprido | Ordem em `trabalho/sessionDocumentsModel.ts:57` e tipo de leitura na linha 54. `sessionDocumentsModel.test.ts` e `SessionDocuments.test.tsx` cobrem leitora e terminal externo. |
| CA-07 | cumprido | `trabalho/hooks/useSessionDocuments.ts:13` abre o mais recente até haver escolha; selo na linha 15. `SessionDocuments.test.tsx` e e2e `session-workspace` passaram. |
| CA-08 | cumprido | Pergunta fora da rolagem em `trabalho/components/SessionDock.tsx:25`; envio fixo em `QuestionRequestCard.tsx:52`. O e2e `session-workspace` confirmou o botão visível nos quatro tamanhos. |
| CA-09 | cumprido | Corrigido: o campo que já tinha foco abre com toque (`trabalho/components/SessionComposer.tsx:48`) ou ao digitar (linha 30), sem perder o texto. Coberto em `SessionComposer.test.tsx`. |
| CA-10 | cumprido | `trabalho/pendingRequestModel.ts:13` tira só os pedidos pendentes da lista; a aprovação usa a mesma posição (`PermissionRequestCard.tsx:29`). `QuestionRequestCard.test.tsx` e os testes de `SessionConversation` passam. |
| CA-11 | cumprido | `trabalho/documentReadingModel.ts:17` abre a experiência pronta primeiro. `DocumentReading.test.tsx` e e2e `work-documents` passaram. |
| CA-12 | cumprido | Larguras medidas pelo painel em `features/comprehension/components/sections/SectionView.tsx:20`; mapa em `features/comprehension/mapFit.ts`; tabela larga rola dentro da moldura (`TableModule.tsx:17`). O e2e `session-workspace` passou em 1280×720; a experiência usada nele não garante todos os tipos de módulo. |
| CA-13 | cumprido | Corrigido: o item aberto segue o estado lido com o conteúdo (`features/skill-human/components/SkillHumanItem.tsx:35` e `GuideItemNav.tsx:20`). `SkillHumanItem.test.tsx` cobre geração, pronta, desatualizada e falha; e2e `skill-human` passou. |
| CA-14 | cumprido | Nome, porcentagem, barra e reinício em `components/shared/UsageLimitBar.tsx:31`, usada nos cinco lugares. `UsageLimitBar.test.tsx`, os testes de cada lugar e os e2e `ai-accounts` e `work-accounts` passaram. |
| CA-15 | cumprido | Faixas em `lib/agentAccounts/usageLimitLevel.ts`; ícone e texto em `components/shared/UsageLimitBar.tsx`. `UsageLimitBar.test.tsx` cobre 69%, 70%, 89% e 90%. |
| CA-16 | cumprido | O mesmo bloco vai para a lateral e para o menu que abre (`features/projects/project-shell/index.tsx:25`); a lista rola em `components/SidebarLimits.tsx:32`. `SidebarLimits.test.tsx` passa. A rolagem com muitas contas foi conferida só no código. |
| CA-17 | cumprido | Estados tratados em `lib/agentAccounts/usageLimitsParts.ts`. `UsageLimitsPanel.test.tsx`, `WorkAccountLimitsSummary.test.tsx` e `SidebarLimits.test.tsx` cobrem os textos e a leitura antiga com falha. |
| CA-18 | cumprido | Cor na aba (`trabalho/components/StageTabList.tsx:49`) e na barra (`StageBar.tsx:15`). O e2e `work-stage-layout`, repetido após a mudança das abas, mediu até 35% nos dois tamanhos. |
| CA-19 | cumprido | `trabalho/components/ActiveWork.tsx:29` e `features/projects/project-shell/components/RecentIntents.tsx:45`; `index.test.tsx` e `ProjectOverview.test.tsx` passam. A ordem vale para os itens já carregados. |
| CA-20 | cumprido | Corrigido: no login, entrada em bloco próprio antes das permissões (`features/auth/login/index.tsx:53`); no chat, título e campo juntos no meio antes da primeira mensagem (`features/issues/issue-composer/components/StageFrame.tsx:23`) e estado da tarefa no topo (`TopBar.tsx:24`). Os textos e ações anteriores continuam; testes das telas passam. O texto da busca de tarefas saiu de dentro do campo e virou rótulo visível, com o mesmo nome (`features/issues/issue-composer/components/SessionRail.tsx:20`). |
| CA-21 | cumprido | Corrigido: o nome da conta quebra linha em `trabalho/components/AccountLimitsStrip.tsx:22`, e o rótulo da busca fica acima do campo em `features/issues/issue-composer/components/SessionRail.tsx:20`. O e2e `layout-screens` passou nos quatro tamanhos e nos dois temas, agora conferindo também o nome da conta e os exemplos dentro dos campos; `work-stage-layout` confere os nomes das etapas e `session-workspace`, a sessão. |
| CA-22 | cumprido | O e2e `layout-screens` passou nos quatro tamanhos, repetido após o ajuste do campo de pasta em `features/projects/project-settings/components/LocalCheckoutForm.tsx:32`. As animações respeitam `app/globals.css:436`, e a lista de etapas se posiciona sem animação. Foco visível conferido no código. |
| CA-23 | cumprido | `git status --short packages` não mostra mudança: API, banco, regras e textos dos agentes estão intactos. |

## Observações

- Em CA-21, não contei como falha as reticências em nomes e títulos escritos por pessoas (projeto, repositório, tarefa).
- A checagem de exemplos cortados cobre campos de uma linha. O campo de mensagem recolhido da sessão, que ela não alcança, foi medido em uma réplica no navegador com os mesmos tamanhos e rótulos: o texto cabe nos quatro tamanhos.
- No celular, a faixa de limites fica acima das abas e gruda junto com elas, e cresce com o nome em duas linhas e com duas barras por conta. CA-18 limita só a lista e a barra da etapa, que cabem; o conjunto com a faixa cheia não foi medido.

## Verificação

- **Agora:** 113 arquivos de teste unitário, 615 testes, todos passaram. Typecheck sem erros; lint sem erros, com um aviso antigo.
- **E2e, após a última mudança de código:** 15 passaram (`layout-screens`, `work-accounts`, `work-stage-layout` e o retorno da autorização em `task-workspace`). O código não mudou desde então, e por isso não repeti.
- **E2e, rodadas anteriores desta sessão:** `session-workspace`, `session-conversation`, `work-documents`, `skill-human` e `ai-accounts` passaram; o código próprio desses fluxos não mudou depois.
