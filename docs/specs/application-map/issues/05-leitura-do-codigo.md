# Ler o código existente e importar para o mapa com revisão

## Contexto

Desenhar à mão uma aplicação existente é lento. A leitura estática da pasta local propõe boa parte do mapa, com prova no código, e a IA sugere para que serve cada parte. Nada disso pode sobrescrever o que alguém desenhou: uma pessoa decide o que entra.

Tarefa AM-05 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-03 (Vincular as issues ao mapa e exigir um alvo nas novas).

## Objetivo

Analisar a pasta local do projeto sem executar nada, sugerir responsabilidades com um agente local e aplicar ao mapa somente o que for aceito.

Pronto quando:

**Leitura estática**

- A leitura reconhece os pacotes do monorepo, as rotas do Next.js, os routers tRPC e as tabelas do Drizzle, e o próprio Flow Dev serve de caso real.
- Cada proposta traz arquivo, símbolo e commit lido.
- Nenhum código do projeto é executado e nada fora da pasta é lido.
- Valores com formato de segredo não são guardados.
- O que não foi reconhecido aparece como limite da leitura.
- O mapa não muda: o resultado são propostas.

**Revisão e importação**

- A tela separa o que é novo, o que mudou e o que não foi mais encontrado.
- Dá para aceitar ou recusar item a item ou em grupo.
- Uma proposta pode ser ligada a uma entidade desenhada à mão, sem duplicá-la.
- Reler o mesmo commit não gera duplicatas nem repete o que foi recusado.
- Edições manuais e vínculos com issues são mantidos.

**Interpretação por IA**

- As sugestões entram na mesma tela de revisão das propostas.
- Cada sugestão aparece como inferida até uma pessoa confirmar.
- Cada sugestão mostra o trecho de código em que se apoia; sem trecho, é descartada.
- A interpretação só roda quando a pessoa pede, com agente e modelo configuráveis.
- Uma falha da IA não perde a leitura estática.

## Restrições

- Um adaptador só: TypeScript com Next.js, tRPC e Drizzle.
- Usar ts-morph na leitura, instalado só em `packages/api`.
- Sem sincronização automática.
- Sem alterar o mapa sem revisão.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- A pasta local do projeto é registrada por pessoa, projeto e máquina. (packages/api/src/infra/database/schema/projectLocalCheckouts.ts:5)
- A conferência da pasta devolve a branch, mas o commit só quando não há branch; a leitura precisa obtê-lo. (packages/api/src/application/services/projects/localCheckoutService.ts:12)
- A Skill Human já lê a pasta local do projeto com conferência de que o arquivo está dentro dela. (packages/api/src/infra/skill-human/fsGuideFolderReader.ts:11)
- Já existe uma máscara para valores com formato de segredo. (packages/api/src/application/comprehension/secretMask.ts:8)
- O schema do banco do Flow Dev é escrito em Drizzle, em arquivos TypeScript por assunto. (packages/api/src/infra/database/schema/tasks/records.ts:5)
- Já existe um gateway que pede texto estruturado aos agentes locais. (packages/api/src/infra/comprehension/localComprehensionTextGateway.ts:13)

## Considerações de produto

- O ts-morph traz o próprio TypeScript, diferente do usado no monorepo: conferir que os arquivos são lidos igual.
- A pasta de cada pessoa pode estar em um commit diferente: definir se a leitura vale só para a branch principal.
