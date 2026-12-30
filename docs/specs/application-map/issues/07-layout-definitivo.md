# Evoluir o sketch para o layout definitivo e responsivo

## Contexto

O sketch evolui para wireframe e layout definitivo dentro do mesmo fluxo, sem recriar telas ou conexões. Para servir de referência, a tela precisa de tokens, controle de layout, componentes compartilhados e variantes para desktop, tablet e celular.

Tarefa AM-07 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-06 (Criar o fluxo de telas do Frontend com sketches e conexões).

## Objetivo

Dar às telas do fluxo o visual definitivo, com tokens do projeto, componentes reutilizáveis e variantes por dispositivo.

Pronto quando:

**Fidelidade e tokens**

- Dá para alternar entre sketch, wireframe e definitivo no mesmo canvas.
- Trocar a fidelidade não muda IDs nem conexões.
- O projeto tem um conjunto de tokens, que pode ser preenchido a partir do DESIGN.md quando ele existir.
- Os estilos usam tokens; um valor avulso é possível e fica sinalizado.
- Temas claro e escuro são desenhados quando o projeto os define.

**Layout e componentes reutilizáveis**

- Dá para definir direção, alinhamento, espaçamento, colunas e tamanho de um container.
- Um conjunto de componentes pode virar reutilizável e ser usado em outras telas.
- Um componente reutilizável tem variantes, como primário e secundário.
- Alterar um componente reutilizável mostra antes as telas afetadas.
- Uma instância pode ter ajustes próprios sem se desligar do original.

**Variantes responsivas**

- Desktop, tablet e celular vêm prontos, e os tamanhos podem ser ajustados por projeto.
- Uma variante guarda só o que difere da tela base.
- Dá para mudar layout, ocultar conteúdo e adaptar a navegação por tamanho.
- Alternar o dispositivo redesenha todas as telas do fluxo.
- Uma conexão só muda entre dispositivos quando isso é definido explicitamente.

## Restrições

- Não é um editor gráfico universal: sem desenho livre ou vetores.
- Sem gerar código React.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- O DESIGN.md do projeto já declara cores e tokens de componentes. (apps/web/DESIGN.md:4)
- Os tokens em uso são variáveis CSS com tema claro e escuro. (apps/web/src/app/globals.css:12)
- Já existe um componente que desenha essa prévia de telas. (apps/web/src/features/comprehension/components/modules/ScreenPreview.tsx:41)
