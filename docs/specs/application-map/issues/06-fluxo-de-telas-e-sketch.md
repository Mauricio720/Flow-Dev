# Criar o fluxo de telas do Frontend com sketches e conexões

## Contexto

Ao entrar em uma entidade Frontend, a pessoa deve ver as telas da jornada como nós. O sketch registra a intenção e a estrutura antes do visual, e as linhas entre telas guardam o que acontece: um clique, uma chamada, um sucesso ou um erro. O modelo de tela precisa sobreviver do sketch até o layout final.

Tarefa AM-06 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-03 (Vincular as issues ao mapa e exigir um alvo nas novas).

Um mapa gerado pela leitura do projeto pode já ter módulos dentro do Frontend, como entidades filhas dos seis tipos iniciais. As telas e jornadas convivem com eles; a leitura não cria telas.

## Objetivo

Abrir a entidade Frontend em um canvas em que se desenham telas, editam componentes e ligam comportamentos.

Pronto quando:

**Telas e modelo**

- Telas e componentes entram como tipos novos no conjunto fechado de entidades.
- Dá para criar jornadas e telas, posicioná-las e reabri-las. Mover uma tela no canvas não gera revisão.
- A estrutura da tela fica separada da fidelidade e do modo de desenhar.
- Cada componente tem ID próprio, que não muda ao mover ou renomear.
- Uma tela com componentes é desenhada como sketch dentro do nó.
- Afastar o zoom mostra a jornada; aproximar mostra a tela legível.

**Editor de sketch**

- O catálogo tem container, texto, campo, botão, lista e imagem.
- Dá para adicionar, mover, aninhar, reordenar, duplicar e remover componentes.
- O inspetor edita as propriedades e a responsabilidade do componente.
- Desfazer e refazer funcionam durante a edição.
- O sketch salvo reabre igual e editável.
- O menu de ações do mapa funciona em telas e componentes, inclusive para criar issue.

**Conexões lógicas**

- Uma conexão pode partir de um componente específico, como o botão Salvar.
- O inspetor da conexão mostra e edita origem, gatilho, ação, condições, destino em caso de sucesso e exceções.
- Mover ou editar o componente de origem não desfaz a conexão.
- Remover um componente com conexões avisa antes.
- Dá para filtrar entre jornada, chamadas técnicas, condições e estados.
- Uma jornada piloto de três telas (listagem, cadastro e confirmação) é montada e reaberta por completo.

## Restrições

- Sem cores, tokens ou estilo final.
- Sem ligação com endpoints e tabelas; ela vem na AM-11.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- Já existe um contrato de prévia de telas, com áreas, 13 tipos de elemento e destino por elemento (`goTo`), usado nas experiências da spec. (packages/api/src/application/comprehension/contract/modules/screens.ts:4)
- Já existe um componente que desenha essa prévia de telas. (apps/web/src/features/comprehension/components/modules/ScreenPreview.tsx:41)

## Considerações de produto

- O contrato atual da prévia de telas é feito para leitura e tem limites (8 telas, 16 elementos): decidir se ele é ampliado ou se serve só de referência.
