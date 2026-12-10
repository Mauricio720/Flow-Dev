# Manter as instruções em dia depois das correções

```mermaid
flowchart TD
  A[Trabalho com instruções prontas] --> B[Ciclo de Revisão ou de QA roda]
  B --> C{O ciclo corrigiu algo depois do início da última geração?}
  C -->|não: aprovado sem correção| C1[Nenhuma geração nova; aba segue igual]
  C -->|sim e o ciclo parou: aprovado, ressalvas, falhou ou parado| D[Efeito: pedido de nova geração]
  D --> E{Já há geração em curso?}
  E -->|sim| E1[Fica na fila; no máximo um pedido; um terceiro não cria outro]
  E1 --> F
  E -->|não| F[Aba mostra a versão anterior + aviso Gerando uma nova versão das instruções]
  F --> G{Nova geração}
  G -->|falha| H[Mostra a versão anterior: A última geração falhou: motivo. Mostrando a versão de dd/mm hh:mm.]
  G -->|pronta| I[Fim real: barra com a nova data; conteúdo novo nas sub-abas depois de recarregar]
  A --> R[Refazer a execução e concluí-la de novo também gera outra versão]
  R --> D
  F -.->|operadora clica Abrir para testar durante a geração| X1[Abandono parcial: roda a versão pronta mais recente do servidor]
```

```yaml
journey:
  id: J-instructions-follow-fixes
  name: Manter as instruções em dia depois das correções
  value_statement: "A operadora não testa com um roteiro velho: depois das correções da Revisão ou do QA, as instruções se refazem sozinhas."
  personas: [Caio, Marina]
  entry_points:
    - url: /projects/<projectId>/work/<taskId> → Revisão ou QA → Teste manual
      origin: in-app-nav
  actions:
    - step: 1
      verb: deixa um ciclo de Revisão ou de QA corrigir e terminar
      expected_observable: a aba Teste manual mostra o aviso "Gerando uma nova versão das instruções" sobre a versão anterior
    - step: 2
      verb: espera a nova geração
      expected_observable: a data da barra muda
  goal:
    observable: nova versão pronta, com data posterior à correção
    side_effects: [nova sessão manual_test, nova linha em task_manual_test_guides]
  true_end_state: depois de recarregar, a barra mostra a nova data e a versão anterior não aparece mais
  exit:
    natural: segue para Abrir para testar ou Publicação
  abandonment:
    - at_step: 2
      how: a nova geração falha e a operadora vai embora
      resume: ao voltar, vê a versão anterior com o motivo da falha; a próxima correção gera de novo
  crosses: [ciclo de Revisão, ciclo de QA, worker de sessões, banco]
```

## Cobertura da taxonomia

- Jornadas: `TEST-regenerates-after-review-fix`.
- Funcionais: sem correção não gera (`TEST-no-regeneration-without-fix`); fila de um (`TEST-regeneration-queue-single`).
- Experienciais: aviso sobre a versão anterior durante a geração; percorrido no cenário feliz.
- Borda e erro: nova geração falha com versão anterior (`TEST-failed-regeneration-keeps-version`).
- Transversais: canário da Revisão e do QA — os ciclos continuam com os mesmos estados (percorrido em `TEST-regenerates-after-review-fix`). Refazer a execução (REQ-009) entra no mesmo cenário como variação, sem arquivo próprio.
