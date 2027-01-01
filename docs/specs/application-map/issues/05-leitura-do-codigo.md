# Atualizar o mapa pela leitura do projeto, com revisão

## Contexto

O Flow Dev já monta o mapa inicial de um projeto: com o mapa vazio, um agente lê a branch padrão no GitHub e grava direto as partes, as conexões e um nível de módulos (Issue #88). Depois disso o mapa envelhece, e a leitura não roda de novo enquanto houver itens. Esta tarefa relê o projeto e propõe o que mudou. Nada pode sobrescrever o que já está no mapa: uma pessoa decide o que entra.

Tarefa AM-05 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-03 (Vincular as issues ao mapa e exigir um alvo nas novas).

## Objetivo

Ler de novo um projeto que já tem mapa e aplicar somente o que for aceito.

Pronto quando:

**Leitura**

- Com itens no mapa, dá para pedir a atualização pela leitura do projeto.
- A leitura usa o mesmo agente, as mesmas ferramentas de consulta e as mesmas proteções da leitura inicial, e recebe o mapa atual.
- Cada proposta traz arquivo e commit lido, e o commit da leitura fica guardado.
- O mapa não muda: o resultado são propostas.
- O que a leitura não conseguiu confirmar aparece como limite.

**Revisão e importação**

- A tela separa o que é novo, o que mudou e o que não foi mais encontrado.
- Dá para aceitar ou recusar item a item ou em grupo.
- Uma proposta pode ser ligada a uma entidade já existente, sem duplicá-la.
- Reler o mesmo commit não gera duplicatas nem repete o que foi recusado.
- Alterações anteriores, posições e vínculos com issues são mantidos.
- Uma falha da leitura não altera o mapa nem perde as propostas já salvas.

## Restrições

- Sem análise estática nem ts-morph, e sem ler a pasta local: a leitura é por agente, na branch padrão do GitHub.
- Nenhum código do projeto é executado.
- Sem sincronização automática.
- Sem alterar um mapa com itens sem revisão.
- A leitura inicial de mapa vazio continua gravando direto.
- Seguir `docs/specs/application-map/arquitetura.md`, em especial a DEC-11.

## Contexto relevante

- A leitura inicial roda o agente com `searchProject` e `readProjectFile`, presos a um commit. (packages/api/src/infra/application-map/projectReadingGateway.ts)
- Caminhos iniciados por ponto e arquivos de chave são recusados, e segredos são mascarados. (packages/api/src/infra/application-map/projectReadingContext.ts)
- O estado "Identificado" ou "Inferido" é decidido pela prova no commit lido. (packages/api/src/application/application-map/projectReadingRules.ts)
- A leitura inicial não guarda o commit lido.
- O servidor recusa a leitura de um mapa com entidades ativas. (packages/api/src/infra/database/dao/application-map/mapReadingGuard.ts)

## Considerações de produto

- Definir como reconhecer que um item lido é o mesmo que já está no mapa: o ID não vem do código, e nomes podem variar entre leituras.
