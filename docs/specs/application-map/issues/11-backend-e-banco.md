# Criar as visões de Backend e banco e ligá-las às telas

## Contexto

A pergunta mais comum ao mexer em uma tela é o que acontece depois do clique. A resposta atravessa Frontend, Backend e Database. Essas visões não precisam de editor visual rico: o valor está em ver a execução, as decisões, as tabelas e as relações.

Tarefa AM-11 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-05 (Ler o código existente e importar para o mapa com revisão), AM-10 (Implementar uma jornada real a partir do mapa).

O mapa de um projeto existente é gerado por um agente que lê o repositório no GitHub e vai só até um nível de módulos, sem análise estática. O detalhe de fluxos e tabelas parte dessa mesma leitura.

## Objetivo

Abrir as entidades Backend e Database em visões próprias e seguir uma ação da tela até a tabela.

Pronto quando:

**Fluxos do Backend**

- Há nós de módulo, rota, controller, serviço, condição, evento e exceção, acrescentados ao conjunto fechado de tipos.
- Um fluxo mostra o caminho de sucesso e os de erro.
- O inspetor mostra responsabilidade, entradas e saídas, dependências, contratos, arquivos e testes.
- O que foi lido do código aparece com a sua evidência.
- Criar issue e ver issues ligadas funcionam em cada nó.

**Modelo de dados**

- O diagrama mostra tabelas, campos, chaves primárias e estrangeiras e a cardinalidade.
- O inspetor mostra constraints, índices e as migrations que tocaram a tabela.
- As tabelas do projeto, lidas do código pelo agente, aparecem sem digitação.
- Uma tabela planejada é diferente de uma existente à primeira vista.
- Com o schema do próprio Flow Dev, o diagrama continua legível, com busca e agrupamento.
- Criar issue e ver issues ligadas funcionam em cada tabela.

**Ligação entre camadas**

- Uma conexão de tela pode apontar para um endpoint, e ele para serviços e tabelas.
- Uma visão em faixas mostra o caminho completo de uma ação, da tela à resposta.
- De qualquer ponto do caminho dá para abrir a visão especializada e voltar.
- O fluxo de telas não fica poluído: as ligações técnicas só aparecem quando pedidas.
- Ligações confirmadas e inferidas têm aparências distintas.

## Restrições

- Sem rastreamento em tempo de execução.
- Sem conectar ao banco real nem mostrar dados.
- Não gera migrations.
- Sem descobrir em tempo de execução o que foi chamado.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- Os routers tRPC são registrados em um único `appRouter`. (packages/api/src/routers/index.ts:14)
- O schema do banco do Flow Dev é escrito em Drizzle, em arquivos TypeScript por assunto. (packages/api/src/infra/database/schema/tasks/records.ts:5)
