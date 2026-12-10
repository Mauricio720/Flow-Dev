# CH-test-guide-failure-states: Alimentar a geração com relatórios ruins

```yaml
charter:
  id: CH-test-guide-failure-states
  mission: "Entregar à sessão de geração relatórios ruins — sem arquivo, sem seção, grande demais, preparo inválido — para ver se cada falha vira uma frase que a operadora entende e sabe o que esperar."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: wifi-fast
    locale: pt-BR
  journey: J-find-manual-test-instructions
  scenarios: [TEST-generation-fails-without-version, TEST-open-without-prepare-steps, TEST-failed-regeneration-keeps-version]
  tour: Garbage Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Relatório sem a seção Produção"
      - "Relatório com mais de 100 KB"
      - "Bloco de preparo com URL https://exemplo.com e com passo de 301 caracteres"
      - "Sessão que termina sem gravar o arquivo"
    must_avoid:
      - "Conteúdo de .env no relatório: o Flow Dev não verifica o texto (NFR-02, risco aceito)"
```
