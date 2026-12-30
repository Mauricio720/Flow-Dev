# Critérios de aceite: arquitetura do Application Map

Issue #81 (AM-01). Rota: Execução direta. A entrega é só de documentação.

## Critérios de aceite

- **CA-01** (Objetivo): existe `docs/specs/application-map/arquitetura.md`, com o inventário dos pontos de integração e as decisões do módulo.
- **CA-02** (Pronto quando, item 1): o inventário cobre criação de issues, publicação de issues, prompts das sessões, Skill Human, permissões, pasta local e publicação do trabalho. Cada ponto traz arquivo e linha existentes no repositório, o que o código faz hoje e a tarefa AM que o usa.
- **CA-03** (Pronto quando, item 2): cada decisão traz o que foi escolhido, ao menos uma alternativa descartada, o motivo e a consequência. As decisões registradas são:
  - armazenamento: banco do Flow Dev;
  - tipos iniciais de entidade: frontend, backend (inclui gateway), banco, worker, fila e serviço externo;
  - tipos iniciais de conexão: chama, lê, grava, publica, consome e depende de;
  - IDs estáveis: UUID gerado pelo banco, que não muda ao mover ou renomear, com remoção lógica;
  - revisões: numeradas por mapa, com autoria e antes e depois do item, conflito só no mesmo item e nenhuma revisão ao mover figuras;
  - permissões: todo membro que lê o projeto edita, repositório arquivado fica só para leitura e criar issue continua só para administradores;
  - canvas: React Flow 13 (`@xyflow/react`).
- **CA-04** (Considerações de produto, item 2): o documento registra o ts-morph como ferramenta de leitura de código da AM-05, com as alternativas descartadas e o motivo.
- **CA-05** (Pronto quando, item 3): o documento diz que uma issue vinda do quadro do GitHub sem alvo mostra um aviso, pode ser vinculada a qualquer momento e, sem vínculo, planeja, executa e publica como hoje. Também explica por que a obrigação de ter alvo não a alcança.
- **CA-06** (Pronto quando, item 4): os textos de AM-02 a AM-12 e o `README.md` do Application Map não contradizem as decisões, e as perguntas já respondidas deixam de aparecer neles como abertas. O documento lista o que mudou em cada tarefa e quais ficaram iguais.
- **CA-07** (Pronto quando, item 4): o documento separa as decisões que a pessoa operadora respondeu das escolhas propostas pelo agente (IDs e remoção lógica) e informa que a aprovação final é a revisão dele por uma pessoa.
- **CA-08** (Restrições): a mudança só toca arquivos em `docs/specs/application-map/`. Nenhum código de produto, dependência ou migration muda.

## Testes previstos

Não há teste automatizado novo, porque nenhum código muda. As conferências abaixo são feitas por comando ou leitura.

- Conferir por comando que cada referência `arquivo:linha` do documento e das tarefas alteradas aponta para um arquivo e uma linha existentes, e por leitura que a linha contém o que o texto afirma — CA-02
- Conferir que as sete áreas do inventário têm ao menos um ponto com arquivo e linha — CA-01, CA-02
- Conferir que cada decisão tem escolha, alternativa descartada, motivo e consequência — CA-03, CA-04
- Ler a regra das issues do GitHub e compará-la com os textos da AM-03 e da AM-04 — CA-05
- Buscar nas tarefas AM-02 a AM-12 e no README perguntas já respondidas ou textos contrários às decisões — CA-06
- Conferir a origem de cada decisão e o registro da aprovação pendente — CA-07
- Conferir com `git status` e `git diff --stat` que só `docs/specs/application-map/` mudou — CA-08

Typecheck, lint, testes unitários, de integração e e2e não se aplicam: nenhum pacote é alterado.

## Fora do escopo

- Implementar qualquer parte do mapa, instalar o React Flow ou o ts-morph e criar tabelas ou migrations.
- Definir colunas, índices e contratos tRPC; isso fica para a AM-02.
- Criar ou editar issues no GitHub; o ajuste das tarefas é feito nos arquivos de `docs/specs/application-map/issues/`.
- Responder às considerações de produto próprias de cada tarefa, como mostrar os alvos no corpo da issue ou ligar a obrigação por projeto (AM-03).
- Exportar o mapa para arquivos no repositório.
