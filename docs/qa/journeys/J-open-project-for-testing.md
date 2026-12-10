# Abrir o projeto pronto para testar

```mermaid
flowchart TD
  A[Operadora na aba Teste manual com instruções prontas] --> B{Pode abrir?}
  B -->|leitora| B1[Sem botão; servidor recusa: Só a pessoa operadora pode abrir o projeto para testar.]
  B -->|pasta do trabalho não existe: PR aberto, worktree removido| B2[Botão desabilitado: A pasta do trabalho não existe mais nesta máquina.]
  B -->|operadora e pasta presente| C[Teste local lista os passos numerados; barra mostra Abrir para testar]
  C --> D[Clica Abrir para testar]
  D --> D0[Botão desabilitado enquanto o pedido corre]
  D0 --> E{Resposta do servidor}
  E -->|sem gnome-terminal ou sem display| E1[Erro: Não foi possível abrir um terminal nesta máquina.]
  E -->|ok| F[Efeito: terminal na pasta roda Passo N de M em ordem; VS Code abre a pasta]
  F --> G[Barra: Terminal aberto. O navegador abre quando URL responder.]
  F -->|VS Code ou abridor ausentes| G1[Terminal abre mesmo assim; aviso na resposta]
  F -->|um passo falha| H1[Terminal para: Falhou no passo N de M: comando; shell interativo fica aberto]
  F -->|versão sem preparo válido| H2[Terminal e editor abrem sem rodar nada; sub-aba avisa que não há passos automáticos]
  G --> I[Efeito: URL verificada a cada 2 s por até 180 s]
  I -->|responde| J[Fim real: navegador padrão abre na URL das instruções com o app de pé]
  I -.->|não responde em 180 s| X1[Abandono: nada abre; operadora pode clicar de novo]
```

```yaml
journey:
  id: J-open-project-for-testing
  name: Abrir o projeto pronto para testar
  value_statement: "Com um clique a operadora tem a pasta no editor, o preparo rodando num terminal visível e o navegador na tela a testar."
  personas: [Marina, Caio]
  entry_points:
    - url: /projects/<projectId>/work/<taskId> → Teste manual → Abrir para testar
      origin: in-app-nav
  actions:
    - step: 1
      verb: confere os passos de preparo na sub-aba Teste local
      expected_observable: lista numerada "Passos de preparo" com os comandos da versão pronta
    - step: 2
      verb: clica Abrir para testar
      expected_observable: em até 2 s, "Terminal aberto. O navegador abre quando <url> responder." e o botão volta
    - step: 3
      verb: acompanha o terminal
      expected_observable: "Passo N de M: <comando>" antes de cada passo
  goal:
    observable: terminal rodando os passos gravados na pasta do trabalho, VS Code aberto
    side_effects: [janela de terminal, VS Code, navegador padrão na URL]
  true_end_state: o navegador abre na URL das instruções quando ela responde; no ambiente E2E, o log do lançador dublê tem exatamente a pasta, os passos e a URL da versão pronta
  exit:
    natural: a operadora testa no navegador seguindo "Como testar"
  abandonment:
    - at_step: 3
      how: o app nunca responde (passo falhou ou porta errada)
      resume: o terminal fica aberto num shell na pasta; um novo clique abre outra janela
  crosses: [servidor Flow Dev, desktop Linux (gnome-terminal, code, xdg-open), app do projeto testado]
```

## Cobertura da taxonomia

- Jornadas: `TEST-open-project-runs-prepare` (dublê, verificável pela sessão) e `TEST-open-project-real-desktop` (desktop real).
- Funcionais: o servidor executa só a versão gravada (`TEST-open-project-runs-prepare`), botão desabilitado durante o pedido (`TEST-open-double-click`).
- Experienciais: resposta em até 2 s e mensagens da barra; percorridas no mesmo cenário feliz.
- Borda e erro: sem preparo válido (`TEST-open-without-prepare-steps`), pasta removida depois da Publicação (`TEST-open-after-folder-removed`), leitora sem botão (`TEST-reader-sees-instructions-only`). B-05/B-06 (sem gnome-terminal, sem VS Code) não têm cenário: só dá para provocar mexendo no PATH do servidor, o que a sessão não faz; ficam com os testes do lançador.
- Transversais: só Linux por decisão da spec; outros sistemas fora de escopo.
