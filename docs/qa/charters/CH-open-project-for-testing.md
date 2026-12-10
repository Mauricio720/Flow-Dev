# CH-open-project-for-testing: Abrir o projeto pronto para testar e tentar quebrar o clique

```yaml
charter:
  id: CH-open-project-for-testing
  mission: "Interromper e repetir o pedido de Abrir para testar — clique duplo, versão trocada, pasta removida, preparo inválido — para provar que o servidor só executa a versão gravada e que o botão nunca mente sobre o que vai abrir."
  mode: charter-with-tour
  persona:
    name: Marina
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-open-project-for-testing
  scenarios: [TEST-open-project-runs-prepare, TEST-open-double-click, TEST-open-without-prepare-steps, TEST-open-after-folder-removed]
  tour: Interrupt Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Clique duplo e conferir uma única linha no log do lançador dublê"
      - "Trocar a versão pronta entre carregar a aba e clicar"
      - "Gerar instruções com URL fora de localhost e com 11 passos"
      - "Remover a pasta do worktree com a aba aberta e clicar"
    must_avoid:
      - "Janela real do gnome-terminal (fica em CH-open-project-real-desktop)"
```
