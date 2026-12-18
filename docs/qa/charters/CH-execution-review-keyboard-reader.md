# CH-execution-review-keyboard-reader: Usar o campo do revisor e o cartão da revisão com teclado e leitor de tela, também como leitora

```yaml
charter:
  id: CH-execution-review-keyboard-reader
  mission: "Percorrer o grupo de rádio do revisor e o cartão (relatório, decisões, orientação) só com teclado e leitor de tela, e como leitora confirmar a ausência das ações."
  mode: charter-with-tour
  persona:
    name: Lia
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-execution-review-blocked-decision
  scenarios: [EXEC-review-card-keyboard-reader, EXEC-reader-sees-card-only]
  tour: Feature Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Alternar Mesmo modelo/Outro modelo com as setas e ouvir Agente, Modelo e Esforço"
      - "Ouvir o título do cartão a cada mudança de rodada"
      - "Abrir Ver relatório e o campo de orientação pelo teclado"
      - "Entrar como leitora e confirmar que não há ações nem campo do revisor"
    must_avoid:
      - "Viewport de 375 px (tela do trabalho é desktop)"
```
