# CH-review-decision-garbage-input: Mandar orientações inválidas e decisões repetidas ao cartão bloqueado

```yaml
charter:
  id: CH-review-decision-garbage-input
  mission: "Tentar quebrar o campo de orientação e a decisão com entradas e cliques ruins, porque uma decisão dupla ou um texto aceito fora do limite muda o laço sem a operadora querer."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: flaky
    locale: pt-BR
  journey: J-execution-review-blocked-decision
  scenarios: [EXEC-guidance-input-limits, EXEC-blocked-decision-twice]
  tour: Garbage Tour
  time_box_minutes: 30
  guidance:
    must_try:
      - "Campo vazio, só espaços, 2.000 e 2.001 caracteres, emoji e quebras de linha"
      - "Duplo clique em Aceitar pendências"
      - "Duas abas no mesmo bloqueio: decidir numa e depois na outra"
    must_avoid:
      - "Nada específico"
```
