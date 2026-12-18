# CH-legacy-direct-work-canary: Conferir que trabalhos diretos antigos e rotas com spec seguem como antes

```yaml
charter:
  id: CH-legacy-direct-work-canary
  mission: "Canário de regressão: um trabalho direto sem escolha de revisor mantém a aba Revisão e a regra de publicação antiga, e uma rota PRD não muda."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: flaky
    locale: pt-BR
  journey: J-direct-execution-self-review
  scenarios: [EXEC-legacy-direct-work-keeps-review]
  tour: Back-Button Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Trabalho antigo: aba Revisão com Iniciar revisão, Publicação pedindo aceite"
      - "Abrir sessão nova nesse trabalho e ver a aba Revisão sumir"
      - "Voltar/avançar no navegador entre as abas e conferir que o estado não se mistura"
      - "Rota PRD: aba Revisão presente"
    must_avoid:
      - "Nada específico"
```
