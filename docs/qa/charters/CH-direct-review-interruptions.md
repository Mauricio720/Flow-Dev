# CH-direct-review-interruptions: Interromper o laço da revisão e conferir que ele não se perde nem segue sozinho onde não deve

```yaml
charter:
  id: CH-direct-review-interruptions
  mission: "Sair, fechar e encerrar no meio do laço, e fazer o revisor terminar sem o bloco, porque um laço sem limite que trava ou roda depois de encerrado gasta tokens e confunde a operadora."
  mode: charter-with-tour
  persona:
    name: Caio
    device: laptop
    network: flaky
    locale: pt-BR
  journey: J-direct-execution-self-review
  scenarios: [EXEC-review-runs-while-away, EXEC-execution-ended-mid-review, EXEC-reviewer-turn-without-block]
  tour: Interrupt Tour
  time_box_minutes: 60
  guidance:
    must_try:
      - "Fechar o terminal e a aba do navegador durante a rodada 1 e voltar depois"
      - "Encerrar a sessão de execução antes da aprovação e conferir a Publicação bloqueada"
      - "Abrir sessão nova no mesmo trabalho e conferir que a revisão começa do zero"
      - "Roteiro de revisor sem bloco: uma recusa só por turno, cartão em Revisando"
    must_avoid:
      - "Limite de uso real dos agentes"
```
