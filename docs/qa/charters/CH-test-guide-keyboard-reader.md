# CH-test-guide-keyboard-reader: Ler e acionar a aba Teste manual com teclado e leitor de tela, também como leitora

```yaml
charter:
  id: CH-test-guide-keyboard-reader
  mission: "Percorrer a aba só com teclado e leitor de tela, como operadora e como leitora, porque as sub-abas, a lista de passos e o botão novo precisam ser anunciados e a leitora não pode ver o botão."
  mode: charter-with-tour
  persona:
    name: Lia
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-find-manual-test-instructions
  scenarios: [TEST-tab-keyboard-screen-reader, TEST-reader-sees-instructions-only]
  tour: Feature Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Chegar à aba Teste manual pelo teclado a partir do topo da página"
      - "Alternar Teste local e Produção com as setas"
      - "Acionar Abrir para testar com Enter e ouvir a mensagem"
      - "Entrar como leitora e confirmar que o botão não existe"
    must_avoid:
      - "Viewport de 375 px (tela do trabalho é desktop)"
```
