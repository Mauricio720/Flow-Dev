# Vincular as issues ao mapa e exigir um alvo nas novas

## Contexto

Uma issue pode atravessar várias camadas: criar um serviço, alterar uma API e criar uma tabela. O vínculo diz o alvo e o que será feito com ele, usando o fluxo de issues que já existe. A obrigação de ter um alvo é regra de negócio e precisa valer na API, não só na tela.

Tarefa AM-03 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-02 (Criar o mapa de System Design do projeto, salvo e navegável).

## O que já existe

A Issue #88 entrega, no mini diálogo "Ajustar" do mapa, a ação "Criar issue" só para administradores: a conversa da issue abre em um painel sobre o mapa, com a mensagem preenchida com o ajuste, o nível, o item selecionado e as referências a código. Nada é gravado ligando a issue ao item. Confira no código o que foi entregue e parta disso.

## Objetivo

Ligar issues a entidades e conexões, gravar o vínculo das issues criadas a partir do mapa e impedir a publicação de uma issue nova sem alvo.

Pronto quando:

**Vínculo**

- Uma issue aceita vários vínculos, cada um com alvo, operação (criar, alterar, remover ou investigar), intenção e revisão do mapa usada como base.
- O alvo pode ser uma entidade ainda planejada.
- O vínculo definido no rascunho continua na issue publicada.
- Da issue se chega às entidades, e da entidade às issues, com o estado de cada uma.
- Remover uma entidade mantém os vínculos antigos.
- Issues já existentes continuam funcionando sem vínculo.

**Criar pelo mapa**

- A issue aberta pelo painel do mapa nasce com o alvo, a operação e o contexto do elemento, e o Issue Author os recebe.
- A ação existente continua a ser a entrada: está disponível em entidades e conexões.
- Dá para declarar uma entidade planejada e abrir a issue que a cria.
- O inspetor lista as issues ligadas ao elemento, com link.
- Quem não pode criar issues não vê a ação.

**Alvo obrigatório**

- A revisão do rascunho tem um seletor de alvos com busca, que também permite declarar uma entidade nova.
- Publicar sem alvo é recusado pela API, e a tela mostra o que falta.
- Uma issue com entidade planejada como alvo é aceita.
- Rascunhos e issues anteriores à regra não são bloqueados nem alterados.
- Uma issue vinda do GitHub sem alvo mostra um aviso no trabalho e pode ser vinculada a qualquer momento, por quem pode editar o mapa.
- Sem vínculo, essa issue é planejada, executada e publicada como hoje.

## Restrições

- Não criar outro formulário de issue.
- Nenhuma execução de IA nova: além das issues, só o chat e a leitura do mapa que já existem.
- Não apagar nem reescrever issues antigas.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- O rascunho da issue tem um schema próprio, e o corpo publicado é montado a partir dele. (packages/api/src/application/services/tasks/draftRules.ts:15)
- A publicação da issue passa por prévia, conferência de hash e aprovação da pessoa autora. (packages/api/src/controllers/taskPublicationController.ts:22)
- O schema do banco do Flow Dev é escrito em Drizzle, em arquivos TypeScript por assunto. (packages/api/src/infra/database/schema/tasks/records.ts:5)
- O prompt do Issue Author recebe o rascunho atual e a conversa como dados. (packages/api/src/infra/issue-author/issueAuthorPrompt.ts:8)
- O trabalho atribuído lê as issues do quadro do GitHub, inclusive as que não nasceram no Flow Dev. (packages/api/src/infra/github/assignedIssueQueries.ts:6)
- Uma issue vinda do GitHub vira uma tarefa sem pessoa autora e sem rascunho. (packages/api/src/infra/database/dao/assigned-issues/sourceBinding.ts:32)
- A exclusão de uma issue segue uma lista ordenada de tabelas; a dos vínculos precisa entrar nela. (packages/api/src/infra/database/dao/issue-deletion/deletionPurge.ts:9)
- O hash da prévia inclui a revisão do rascunho e o corpo; alvos guardados fora dos dois não seriam conferidos na publicação. (packages/api/src/application/services/tasks/draftRules.ts:60)

## Considerações de produto

- Definir se os alvos também aparecem no corpo da issue no GitHub, para quem a lê fora do Flow Dev.
- Pedir uma análise à IA sem abrir issue, prevista na proposta, fica fora; a primeira versão leva o pedido para a conversa com o Issue Author.
- Projetos sem mapa ficariam impedidos de criar issues: decidir se a regra é ligada por projeto e se o Issue Author sugere os alvos a partir da conversa, para a obrigação não virar trabalho manual.
