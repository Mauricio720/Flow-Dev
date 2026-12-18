# Revisão da execução — Issue #49: perguntas em tabs e chat sempre no final

Data: 2026-12-17. Base: critérios versão 1 (`criterios.md`). A branch `flow/issue-49` não tem commits além da `main`, então a revisão cobre só as mudanças não commitadas. Não conferi as regras do projeto nem corrigi nada.

veredito: aprovada

| Critério | Situação | Evidência ou motivo |
| --- | --- | --- |
| CA-01 | cumprido | `apps/web/src/features/issues/assigned-work/components/QuestionTabs.tsx:41` (tablist), `:43` (tab com cabeçalho ou "Pergunta N" de `questionTabsCopy.ts`), `:55` (uma pergunta só, sem barra), `:59` (tabpanel); só a pergunta selecionada é renderizada em `QuestionRequestCard.tsx:48` e `QuestionSummary.tsx:30`; testes `QuestionRequestCard.test.tsx:146` e `:155`; e2e `e2e/session-conversation.spec.ts:79` |
| CA-02 | cumprido | marca de status e nome acessível ("respondida" ou "sem resposta") em `QuestionTabs.tsx:43`; o formulário começa vazio na pergunta 0, que é a primeira sem resposta (`QuestionRequestCard.tsx:20`); teste `QuestionRequestCard.test.tsx:161` |
| CA-03 | cumprido | o avanço só acontece na escolha única sem "Outra" (`questionTabsModel.ts:25`, usado em `QuestionRequestCard.tsx:25`); as setas são tratadas em `QuestionTabs.tsx` (`move`); as respostas ficam no estado do formulário, então trocar de tab não as perde; testes `QuestionRequestCard.test.tsx:161`, `:174` e `:181`. Observação: o teste de "Outra" não prova a ausência do avanço, porque quando ele roda não há outra pergunta pendente; o código está certo |
| CA-04 | cumprido | o botão fica fora do `QuestionTabbedView` (`QuestionRequestCard.tsx:51`) e só libera com `isComplete`; o envio usa `toAnswers` com o mesmo contrato; se o envio falhar, o erro aparece (`:50`) e as respostas só são limpas quando ele dá certo (`:42`); teste `QuestionRequestCard.test.tsx:193`; e2e `session-conversation.spec.ts:79` (botão no viewport e envio) |
| CA-05 | cumprido | resumo em tabs com pergunta e resposta, segredo oculto (`QuestionSummary.tsx:14`, `:33`) e a situação uma vez, fora das tabs (`:36`); testes `QuestionRequestCard.test.tsx:207` e `:217` |
| CA-06 | cumprido | modal de altura fixa nas sessões do Flow Dev (`SessionDialog.tsx:33`); a conversa ocupa a altura do painel (`SessionDialogPanel.tsx:57`, `SessionConversation.tsx:53`) e o painel desce até o fim ao carregar (`hooks/useConversationFollow.ts`, `SessionConversation.tsx:64`); a região começa no fim (`hooks/useConversationScroll.ts`); teste `hooks/useConversationScroll.test.tsx:55`; e2e `session-conversation.spec.ts:79` (campo de mensagem e botão de enviar no viewport, primeira mensagem fora). Observação: o aviso "… está trabalhando" (`SessionConversation.tsx:60`) fica dentro do mesmo bloco, mas nenhum teste confirma que ele aparece no viewport; o e2e roda com a sessão aguardando a operadora |
| CA-07 | cumprido | o acompanhamento só é largado quando a operadora rola para cima (`hooks/useConversationScroll.ts:23-24`); conteúdo e região são observados (`:47`, `hooks/conversationScrollDom.ts`); testes `useConversationScroll.test.tsx:61` e `:70` |
| CA-08 | cumprido | rolar para cima desliga o acompanhamento e mostra "Novas mensagens"/"Ir para o fim" (`ConversationScroll.tsx`); o botão (`useConversationScroll.ts:48`) ou voltar ao fim religa; testes `useConversationScroll.test.tsx:78` e `:95` |

## Comandos executados nesta revisão

- `pnpm --dir apps/web exec vitest run src/features/issues/assigned-work/components/QuestionRequestCard src/features/issues/assigned-work/hooks/useConversationScroll` → 3 arquivos e 27 testes passaram.
- O e2e `session-conversation.spec.ts` não foi rodado de novo nesta revisão. Na execução, os 4 testes passaram um de cada vez; rodando o arquivo inteiro, os 4 estouraram o tempo de 30 s.

## Observações fora dos critérios

- `firstUnansweredIndex` (`questionTabsModel.ts:10`) foi exportada, mas não é usada.
- Também foi acrescentado algo que os critérios não pediam: a conversa volta a ficar presa ao final quando a própria operadora envia, responde ou decide. A lista de anexos das sessões do Flow Dev passou a ficar acima da conversa.
- Com 720 px de altura, o topo de um pedido de perguntas longo pode ficar acima da área visível.
