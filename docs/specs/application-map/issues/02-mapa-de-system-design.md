# Criar o mapa de System Design do projeto, salvo e navegável

> **Substituído em 2026-12-30:** a Issue #83 trocou a edição manual descrita abaixo pela edição por chat com IA. Vale a [spec](../../mapa-de-system-design/spec.md).

## Contexto

O System Design é a porta de entrada do Application Map e precisa aceitar de um monólito a um sistema distribuído. O mapa é um grafo com significado: a estrutura (entidades e conexões) fica separada da aparência (posição e zoom), porque a mesma entidade aparecerá em várias visões.

Tarefa AM-02 de 12 do Application Map. O Application Map é o mapa visual da aplicação dentro do Flow Dev: o System Design é a entrada, e cada figura abre a sua própria visão.

Depende de: AM-01 (Definir a arquitetura do Application Map e registrar os pontos de integração).

## Objetivo

Criar o menu do mapa no projeto, com um canvas para desenhar a arquitetura, salvar, reabrir, entrar em cada figura e editar seus detalhes.

Pronto quando:

**Modelo e persistência**

- Uma entidade tem ID estável, tipo, pai, nome, tecnologia, responsabilidade, estado (planejado, identificado, inferido ou divergente) e referências a código.
- Uma conexão tem origem, destino, tipo (chama, lê, grava, publica, consome ou depende de), direção, protocolo e evidência.
- Mover ou renomear uma entidade não muda o ID dela nem as conexões.
- Cada alteração de entidade ou conexão gera uma revisão numerada do mapa, com autoria, data e o antes e depois do item. Mover figuras não gera revisão.
- Quando duas pessoas mudam o mesmo item, a segunda gravação é recusada com aviso; mudanças em itens diferentes não conflitam.
- Conexão com ponta inexistente ou de outro projeto é recusada.
- Todo membro que lê o projeto edita o mapa; quem não tem acesso não lê nem edita.
- Com o repositório arquivado, o mapa fica só para leitura.

**Canvas**

- Dá para criar frontend, backend, banco, worker, fila e serviço externo, com figura própria por tipo.
- Dá para arrastar, conectar, renomear, remover, dar zoom e mover o canvas.
- Reabrir o mapa mostra as mesmas entidades, conexões e posições.
- Um cenário de monólito e um distribuído (dois frontends, gateway, serviço, worker, fila e banco) são montados sem limitação de topologia. O gateway é uma entidade backend.
- O mapa vazio orienta a criar a primeira entidade.
- As ações principais funcionam pelo teclado.

**Navegação e inspetor**

- Abrir uma figura leva ao nível interno dela, com um canvas que aceita entidades filhas.
- O caminho no topo mostra onde a pessoa está e volta a qualquer nível.
- Cada nível tem endereço próprio, que pode ser compartilhado e recarregado.
- Selecionar uma entidade ou conexão mostra e permite editar seus dados no inspetor.
- Selecionar e abrir são gestos distintos, sem abertura acidental.

## Restrições

- Remover uma entidade não apaga o histórico dela.
- Usar React Flow 13 (`@xyflow/react`) no canvas, sem salvar o mapa no formato da biblioteca.
- Sem leitura automática do código.
- As visões especializadas de Frontend, Backend e Database ficam para a AM-06 e a AM-11.
- Seguir `docs/specs/application-map/arquitetura.md`, produzido na AM-01.

## Contexto relevante

- O schema do banco do Flow Dev é escrito em Drizzle, em arquivos TypeScript por assunto. (packages/api/src/infra/database/schema/tasks/records.ts:5)
- A leitura de um projeto é autorizada por `requireRead`. (packages/api/src/application/services/projects/repositoryAccessService.ts:17)
- `requireWrite` faz a mesma conferência e recusa repositório arquivado. (packages/api/src/application/services/projects/repositoryAccessService.ts:48)
- O rascunho de issue já recusa a gravação feita sobre uma versão antiga. (packages/api/src/infra/database/dao/tasks/drizzleTaskDraftDao.ts:24)
- Os routers tRPC são registrados em um único `appRouter`. (packages/api/src/routers/index.ts:14)
- Os menus do projeto ficam em uma lista única. (apps/web/src/features/projects/project-shell/components/ShellNav.tsx:11)
- O retorno depois do login só aceita rotas de projeto listadas em uma expressão regular; uma rota nova precisa entrar nela, e hoje cabe só um segmento depois do menu. (apps/web/src/lib/navigation/projectRoutes.ts:7)
- O DESIGN.md do projeto já declara cores e tokens de componentes. (apps/web/DESIGN.md:4)

## Considerações de produto

- O menu do mapa aparece para todo membro, diferente do menu Issues, que é restrito a administradores.
- Conferir se o React Flow já permite criar e conectar pelo teclado ou se isso precisa ser construído.
