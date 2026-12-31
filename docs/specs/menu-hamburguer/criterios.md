# Menu hambúrguer em todas as resoluções — Issue #86

Rota: execução direta.

Decisão da operadora (2026-12-31): os limites de uso e o estado do acesso ao repositório ficam só dentro do menu, em qualquer largura.

Premissa: o registro da mudança vai para o `DESIGN.md`, que descreve o desenho atual. Os critérios da Issue #70 ficam como estão, por serem o histórico daquela entrega; o CA-04 daqui substitui a posição descrita no CA-16 de lá.

## Critérios de aceite

- **CA-01** (Objetivo: liberar o espaço da barra fixa): Nas telas do projeto, a barra lateral fixa deixa de existir em qualquer largura. Em 1440 px, com o menu fechado, o cabeçalho e o conteúdo começam na borda esquerda da janela.
- **CA-02** (Restrição: todas as resoluções): O botão "Abrir menu do projeto" aparece no início do cabeçalho em qualquer largura, inclusive 390 px, 1024 px e 1440 px.
- **CA-03** (Objetivo: acessar o menu pelo botão): O botão abre a gaveta à esquerda, sobre o conteúdo e com a camada de fundo, em qualquer largura. O conteúdo da página não muda de largura quando ela abre.
- **CA-04** (Considerações de produto: limites e conexão): A gaveta traz tudo o que a barra lateral tinha: marca, projeto ativo com "Trocar projeto", menus conforme o papel da pessoa, limites de uso e estado do acesso ao repositório. Os limites e o estado do acesso não ganham outro lugar na tela.
- **CA-05** (Objetivo: acessar o menu pelo botão): A gaveta começa fechada em cada tela. Ela fecha ao escolher um link dela, inclusive o da tela atual, e também por Esc, pelo botão "Fechar menu do projeto" e pelo clique fora.
- **CA-06** (Objetivo: acessar o menu pelo botão): O menu funciona só com o teclado: o botão recebe foco e abre com Enter, o foco fica dentro da gaveta enquanto ela está aberta e volta ao botão ao fechar por Esc.
- **CA-07** (Objetivo: liberar o espaço): O esqueleto de carregamento do projeto não mostra mais a coluna da barra lateral, para o conteúdo não se deslocar quando a tela carrega.
- **CA-08** (Restrição: todas as resoluções): As telas do projeto continuam sem rolagem horizontal e com a ação principal à vista nos tamanhos já verificados pelo projeto, nos temas claro e escuro.
- **CA-09** (Pendência: documentação): O `apps/web/DESIGN.md` descreve o menu do projeto como gaveta em qualquer largura, com os limites e o estado do acesso dentro dela, e o esqueleto de carregamento sem a barra lateral.

## Testes previstos

- `ProjectShell.test.tsx`: com o menu fechado, não há barra lateral, menus nem limites na tela, e o botão do menu existe → CA-01, CA-02, CA-05
- `ProjectShell.test.tsx`: abrir o menu mostra projeto ativo, "Trocar projeto", menus por papel, limites e estado do acesso; os testes atuais do shell passam a abrir o menu antes de conferir → CA-03, CA-04
- `ProjectShell.test.tsx`: a gaveta fecha ao clicar num link, por Esc e pelo botão de fechar, e o foco volta ao botão depois de Esc → CA-05, CA-06
- `ShellSkeleton.test.tsx` (novo): o esqueleto mantém o aviso de carregamento e não tem a coluna lateral → CA-07
- `e2e/project-menu.spec.ts` (novo): em 390, 1024 e 1440 px, o conteúdo começa na borda esquerda, o botão abre a gaveta sem mudar a largura do conteúdo, e escolher um menu navega e fecha a gaveta → CA-01, CA-02, CA-03, CA-05
- `e2e/project-context.spec.ts`, `project-access.spec.ts`, `project-admin.spec.ts`, `work-workspace.spec.ts`, `task-workspace.spec.ts`, `application-map.spec.ts` e `skill-human.spec.ts`: os passos que usam o menu ou o projeto ativo passam a abrir a gaveta → CA-03, CA-04
- `e2e/layout-screens.spec.ts`: telas sem rolagem horizontal e com a ação principal à vista nos dois temas → CA-08
- Conferência por leitura do `apps/web/DESIGN.md` → CA-09

## Fora do escopo

- Resumo de limites ou aviso de conexão no cabeçalho ou no botão do menu.
- Opção de fixar o menu aberto ou de lembrar o estado dele entre telas.
- Mudança nos itens, na ordem ou nas permissões do menu, e no conteúdo do cabeçalho.
- Outras colunas laterais, como o trilho de sessões da criação de issue e os painéis do mapa.
- Telas fora do projeto, como catálogo, Contas de IA, Notificações e Acessos.
- Largura máxima do conteúdo de cada tela, que continua a atual.
