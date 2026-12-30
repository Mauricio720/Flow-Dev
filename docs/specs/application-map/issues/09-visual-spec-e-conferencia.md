# Orientar a implementação pela Visual Spec e conferir o resultado

## Contexto

O layout aprovado deve orientar a implementação como definição estruturada, e não só como captura. Depois, a revisão precisa olhar hierarquia, tamanhos, estados e interação, porque pixels iguais não provam que a tela funciona.

Tarefa AM-09 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-04 (Levar o contexto do mapa aos agentes e atualizar o mapa ao concluir o trabalho), AM-08 (Definir os estados das telas e aprovar versões do layout).

## Objetivo

Entregar a versão aprovada às sessões das issues vinculadas e comparar a tela implementada com ela.

Pronto quando:

**Visual Spec**

- A Visual Spec traz árvore, estilos, tokens, variantes, estados, eventos, conexões, imagens de referência e IDs.
- A issue aponta para a versão exata aprovada.
- Spec, execução e revisão recebem a mesma versão.
- As instruções da sessão pedem que uma divergência visual seja proposta, e não decidida pelo agente.
- Se surgir versão mais nova durante o trabalho, a tela avisa e a pessoa decide se troca.

**Conferência visual**

- A conferência captura a tela real nos tamanhos definidos e em cada estado que consiga reproduzir.
- O relatório mostra a referência e a captura lado a lado, com as divergências encontradas.
- Hierarquia, conteúdo e interação são conferidos, além da aparência.
- Um estado que não pôde ser reproduzido aparece como não conferido.
- Para cada divergência, a pessoa escolhe corrigir o código ou propor mudança no desenho.
- Trabalhos sem Visual Spec não ganham essa conferência.

## Restrições

- Uma issue sem versão aprovada roda sem Visual Spec.
- Reaproveitar os ciclos de Revisão e QA existentes, sem criar outra etapa se couber neles.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- O prompt de uma sessão tem limite de 20.000 caracteres, e o corpo da issue é cortado quando passa disso. (packages/api/src/application/services/terminal/terminalPromptBuilder.ts:6)
- A execução de uma sessão do plano tem um prompt próprio. (packages/api/src/application/services/terminal/taskPlanPrompts.ts:25)
- As capturas do QA já são guardadas em tabela própria. (packages/api/src/infra/database/schema/tasks/qaImages.ts:9)
- O pedido inicial da Revisão é montado em um arquivo de prompts. (packages/api/src/application/services/review/reviewPrompts.ts:46)

## Considerações de produto

- Definir se a conferência visual fica dentro da Revisão ou do QA; o QA já navega e captura telas.
