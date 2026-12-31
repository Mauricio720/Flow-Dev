# Revisão da execução — Issue #86

veredito: aprovada

Critérios: versão 1 de `criterios.md`. Escopo comparado: mudanças não commitadas da branch `flow/issue-86` (não há commits além da `main`). Os caminhos partem de `apps/web/`.

| Critério | Situação | Evidência ou motivo |
| --- | --- | --- |
| CA-01 | cumprido | `src/features/projects/project-shell/index.tsx:27` não tem mais a barra lateral. `e2e/project-menu.spec.ts` confirma cabeçalho e conteúdo com x = 0 e a largura inteira da janela em 390, 1024 e 1440 px. |
| CA-02 | cumprido | `src/features/projects/project-shell/components/ShellDrawer.tsx:16`, sem `lg:hidden`. `e2e/project-menu.spec.ts` vê o botão inteiro nas três larguras; `ProjectShell.test.tsx:133` confirma que é o primeiro botão do cabeçalho. |
| CA-03 | cumprido | `ShellDrawer.tsx:20` abre a gaveta à esquerda, com a camada de fundo em qualquer largura. `e2e/project-menu.spec.ts` confirma a gaveta em x = 0 e a mesma largura do conteúdo com ela aberta. A camada de fundo é exercitada em `ProjectShell.test.tsx:164`. |
| CA-04 | cumprido | A gaveta recebe o mesmo `ProjectSidebar`, com os limites (`index.tsx:25` e `:28`). `ProjectShell.test.tsx:140` confere marca, projeto, "Trocar projeto", menus, limites e estado do acesso; `:31` e `:41` conferem os menus por papel. Nenhum lugar novo foi criado: o "Seu acesso" da Visão geral (`RepositoryPanel.tsx:54`) já existia. |
| CA-05 | cumprido | `ShellDrawer.tsx:9` começa fechada e `:10` fecha ao escolher um link. `ProjectShell.test.tsx:133`, `:150` (link da tela atual), `:156` (botão de fechar), `:164` (clique fora) e `:170` (Esc). `e2e/project-menu.spec.ts` confirma a gaveta fechada depois de navegar. |
| CA-06 | cumprido | `ProjectShell.test.tsx:170`: abre com Enter, mantém o foco dentro da gaveta e o devolve ao botão depois de Esc. Conferido em jsdom, não em navegador. |
| CA-07 | cumprido | `src/components/shared/ShellSkeleton.tsx:8` só tem cabeçalho e conteúdo; `ShellSkeleton.test.tsx` passa. |
| CA-08 | cumprido | `e2e/layout-screens.spec.ts`: os 8 testes passaram em 390, 768, 1280 e 1440 px, nos temas claro e escuro. |
| CA-09 | cumprido | `DESIGN.md:390` descreve a gaveta em qualquer largura, com os limites e o estado do acesso dentro dela; `DESIGN.md:370` descreve o esqueleto sem coluna lateral. |

## Verificação

- Nesta revisão: `vitest run` em `project-shell` e `ShellSkeleton.test.tsx`, com 30 testes aprovados.
- Na execução, nesta mesma sessão e sem mudança posterior no código destes fluxos: typecheck e lint de `apps/web` aprovados. O lint tem um aviso em `useConversationScroll.ts`, arquivo não alterado.
- E2e da execução, nove arquivos em lote: 29 passaram, 2 falharam e 22 foram pulados. Os pulados são `test.fixme` que já existiam e não contam como verificados.
  - `skill-human.spec.ts` falhou no lote e sozinho, por efeito da área mais larga; passou depois da correção em `SectionView.tsx`, junto com os 8 testes de `comprehension-examples.spec.ts`.
  - `application-map.spec.ts` (V-13a) estourou os 30 s no lote e passou sozinho em 13,9 s, sem mudança no código: instável.

## Observação

- `src/features/comprehension/components/sections/SectionView.tsx:12` mudou sem constar nos critérios: a seção dividida só vira duas colunas a partir de 1280 px de área, antes 1024 px. Sem isso, o mapa das experiências virava lista em janela de 1440 px. Não contraria nenhum critério nem o que está fora do escopo.
