# Definir os estados das telas e aprovar versões do layout

## Contexto

Carregando, vazio, erro e sucesso costumam ser esquecidos no desenho e improvisados no código. Além disso, a implementação precisa apontar para uma versão exata do desenho; sem aprovação, ninguém sabe qual vale.

Tarefa AM-08 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-07 (Evoluir o sketch para o layout definitivo e responsivo).

## Objetivo

Desenhar os estados de cada tela, percorrer a jornada como uma pessoa usuária e congelar uma versão aprovada, comparável com as mudanças posteriores.

Pronto quando:

**Estados e navegação**

- Uma tela aceita os estados carregando, vazio, erro e sucesso, além de estados com nome próprio.
- Um estado guarda só o que difere da tela base.
- O modo de navegação segue as conexões e permite escolher sucesso ou exceção.
- Dá para trocar dispositivo e estado durante a navegação.
- A tela indica quais estados ainda não foram definidos.

**Aprovação e comparação**

- Aprovar registra quem aprovou, quando e a versão exata de telas, estados, variantes, tokens e conexões.
- A versão aprovada não muda; editar depois cria uma nova versão em rascunho.
- A comparação mostra as telas lado a lado e lista o que mudou.
- O fluxo mostra se a tela está aprovada, em rascunho ou alterada depois da aprovação.

## Restrições

- A navegação é uma simulação: não chama APIs.
- Aprovar não inicia implementação.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- Já existe um contrato de prévia de telas, com áreas, 13 tipos de elemento e destino por elemento (`goTo`), usado nas experiências da spec. (packages/api/src/application/comprehension/contract/modules/screens.ts:4)
- O schema do banco do Flow Dev é escrito em Drizzle, em arquivos TypeScript por assunto. (packages/api/src/infra/database/schema/tasks/records.ts:5)

## Considerações de produto

- Definir quem pode aprovar e se a aprovação é por tela ou pela jornada inteira.
