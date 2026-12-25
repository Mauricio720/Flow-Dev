# Relatório da entrega: Motor de compreensão

> **Data:** 2026-12-25 · **Spec:** [spec.md](spec.md) · **Tarefas:** [_tasks.md](_tasks.md) · **Issue:** #64 · sem commit

## O que foi entregue

- A geração tem duas etapas, leitura e composição, com conferência entre elas. A experiência usa o contrato v2, com plano, seções e onze representações.
- O Skill Human mostra a experiência na tela nova. As experiências da versão anterior são convertidas ao abrir.
- Spec, tarefa, revisão e QA têm perfis no mesmo motor e aparecem só como exemplos, em `/dev/comprehension`, fora de produção.

## Verificações e resultados

Só os testes da feature, por arquivo. A suíte completa de cada pacote fica para a etapa de Regressão, e o e2e completo não foi rodado.

| Verificação | Comando | Resultado |
|---|---|---|
| Tipos da API | `pnpm --dir packages/api typecheck` | sem erros |
| Tipos do web | `pnpm --dir apps/web typecheck` | sem erros |
| Lint do web | `pnpm --dir apps/web lint` | 0 erros; 1 aviso antigo em `useConversationScroll.ts` |
| Build | `pnpm build` (tarefa 09) | saída 0; 3 avisos do Turbopack em código que este trabalho não mudou. Depois dele só mudaram classes de estilo, orientações de texto, um perfil e um exemplo |
| Exemplos | `vitest run src/infra/comprehension/examples.test.ts` (API) | 12/12 |
| Web dos exemplos | `vitest run src/features/comprehension-examples` | 10/10 |
| Web da feature, na versão final | `pnpm --dir apps/web exec vitest run src/features/comprehension src/features/skill-human src/features/comprehension-examples` | 25 arquivos, 104 testes; depois das correções de layout, `comprehension` e exemplos de novo: 23 arquivos, 96 testes |
| Unitários da feature, na versão final | `vitest run src/application/comprehension src/application/services/comprehension src/application/services/skill-human src/infra/comprehension src/infra/agents/agentInstructions.test.ts` (API) | 29 arquivos, 97 testes |
| Integração da feature, na versão final | `pnpm --dir packages/api exec vitest run --config vitest.integration.config.ts test/comprehension test/skill-human` | 28 arquivos, 116 testes |
| Ambiente e2e | `pnpm --dir apps/web e2e:prepare` | banco `flow_dev_e2e` recriado com a 0077 |
| E2E | `pnpm --dir apps/web test:e2e skill-human.spec.ts comprehension-examples.spec.ts comprehension-controls.spec.ts` | V-13a passou (instável, abaixo); V-14a a V-14e, 12/12, nenhum pulado |

**Rodadas do e2e**

1. Os três arquivos num só comando (13 testes): 5 passaram e 8 falharam.
2. Os 8, um de cada vez (`--last-failed --workers=1`): a V-13a passou em 20 s; 7 falharam de novo.
3. Causas: um seletor do próprio teste que casava com os botões de ligação do mapa (V-14c e V-14e); o exemplo de QA com um cenário "Passou" no título e "não informado" no selo (V-14d); e rolagem horizontal em 390 px nos quatro exemplos (V-14a), por causa do texto só para leitor de tela do cabeçalho das tabelas e do botão do storyboard que não quebrava linha.
4. Depois das correções, `comprehension-examples` e `comprehension-controls`: 12/12. As capturas mostraram dois defeitos visuais (o ▶ dos módulos recolhidos sozinho na linha e a linha longa de código separada do número); corrigidos, 12/12 outra vez.

**Instável:** a V-13a estourou os 30 s na rodada com 13 testes em paralelo (a leitura só começou no fim do prazo) e passou sozinha. Já tinha oscilado na rodada da tarefa 07. Não foi rodada de novo depois: o que mudou em seguida não é desenhado na jornada dela.

Os comandos de cada mini-tarefa estão no "Registro de execução" de cada arquivo de tarefa.

**Falha que já existia:** `agentSettingsService.test.ts` › "V-07a falls back to Claude sonnet low when the project has no row" espera 2 agentes e recebe 3, por causa do `skill_human`. Este trabalho não mudou o teste nem o serviço. A etapa de Regressão vai encontrá-la.

## Capturas

Gravadas pela V-14b, em 1280 px, com a página inteira. O círculo "N" à esquerda é o indicador do servidor de desenvolvimento do Next.

| Exemplo | Claro | Escuro |
|---|---|---|
| Instrução | [claro](capturas/instruction-root-agents-light.png) | [escuro](capturas/instruction-root-agents-dark.png) |
| Rule | [claro](capturas/rule-code-standards-light.png) | [escuro](capturas/rule-code-standards-dark.png) |
| Spec | [claro](capturas/spec-session-task-selection-light.png) | [escuro](capturas/spec-session-task-selection-dark.png) |
| Revisão | [claro](capturas/review-work-machines-light.png) | [escuro](capturas/review-work-machines-dark.png) |

Não há captura da tela do Skill Human nem das larguras menores: a V-13a e a V-14a conferem essas telas sem salvar imagem.

## Cobertura real × prevista por tipo

"Papéis" são os elementos que o perfil procura. "Fora" são as afirmações que não aparecem em módulos; todas ficam em "Tudo o que a fonte diz". Nenhum exemplo teve afirmação ou módulo descartado.

| Exemplo | Tipo | Papéis achados / previstos | Afirmações | Fora | Seções não cobertas | Regras sem afirmação | Módulos | Gerações |
|---|---|---|---|---|---|---|---|---|
| `instruction-root-agents` | instrução | 5/5 | 42 | 1 | 0 | 0 | mapa, simulação, texto, 3 tabelas, jornada | 2 |
| `skill-flow-pull-request` | skill | 7/7 | 39 | 1 | 1 | 0 | tabela, jornada, simulação, texto | 2 |
| `skill-layered-backend` | skill | 7/7 | 24 | 0 | 5 | 2 | 3 textos, mapa, simulação, tabela, 2 jornadas | 2 |
| `rule-code-standards` | rule | 6/6 | 29 | 0 | 0 | 0 | tabela, 9 comparações, simulação | 3 |
| `rule-e2e-testing` | rule | 4/6 (faltam exceções e certo × errado) | 17 | 0 | 0 | 3 | 3 tabelas, simulação, código | 1 |
| `spec-session-task-selection` | spec | 4/4 | 31 | 6 | 1 | 0 | storyboard, 2 tabelas, simulação | 1 |
| `task-token-usage` | tarefa | 4/4 | 39 | 0 | 1 | 0 | jornada, simulação, 3 tabelas, texto | 1 |
| `review-work-machines` | revisão | 3/3 | 22 | 1 | 2 | 0 | casos, tabela, simulação, texto, jornada | 3 |
| `qa-execution-review` | QA | 4/4 | 28 | 0 | 6 | 1 | texto, casos, jornada, tabela, simulação | 3 |

Todos com Claude Code, `sonnet`, esforço baixo, sobre o commit `84bc268`. "Gerações" conta as vezes em que o comando foi rodado para o exemplo que ficou; a 04.5 é a primeira de `rule-code-standards`.

## Comparação: Markdown × experiência anterior × nova

Não há experiência anterior guardada no repositório para estes documentos, então essa coluna fica vazia nos quatro casos. A comparação é de leitura, sem medida de ganho.

### Instrução (`AGENTS.md` da raiz com `apps/web/AGENTS.md`)

| | Markdown | Nova experiência |
|---|---|---|
| Propósito | está em dois arquivos; o leitor junta os dois | modelo mental: as instruções se somam por escopo, e o tipo de tarefa diz que skill aplicar |
| Condição 1 | frase no topo: em `apps/web`, leia também o outro arquivo | escolher "apps/web" na simulação acende a raiz e `apps/web/AGENTS.md` no mapa |
| Condição 2 | linha da tabela de skills, no arquivo da raiz | marcar "tRPC" ou "Criar ou revisar testes e2e" soma a skill e a rule ao resultado |
| Consequência | e2e que falha duas vezes: ler o `error-context.md` | jornada "E2e falhou durante o trabalho", fechada por ser aprofundamento |
| Evidência | o próprio texto, sem indicar qual arquivo vale | ícone em cada elemento; o painel abre o arquivo certo com o trecho marcado |
| Atritos | dois arquivos e uma tabela longa | o mapa tem 11 nós e **uma ligação passa por trás de `packages/api`, parecendo ligar esse nó**; o bloco de texto mostra `**` e crases literais; a jornada e duas tabelas ficam recolhidas |

### Rule (`code-standards.md`)

| | Markdown | Nova experiência |
|---|---|---|
| Propósito | primeira linha: vale para todo código novo ou alterado | modelo mental e tabela de regras com a força de cada uma |
| Condição 1 | comentário só quando estritamente necessário | simulação: comentário sobre limitação externa → "Aceitável" |
| Condição 2 | linha em branco: proibida dentro, permitida entre funções | simulação: "Evitar" dentro da função, "Permitido" entre funções |
| Consequência | arquivo com mais de 100 linhas deve ser dividido | comparação "Arquivo: separar responsabilidades" |
| Evidência | o texto, com exemplos ao lado da regra | painel com o trecho; o exemplo de chave vem como `[segredo removido]` |
| Atritos | longo, mas regular | **nove comparações seguidas de formato parecido**; "Errado" e "Certo" aparecem duas vezes em cada painel; o destaque caiu nos comentários, não na regra mais pesada |

### Spec (`selecao-de-tarefas-por-sessao/spec.md`)

| | Markdown | Nova experiência |
|---|---|---|
| Propósito | "Problema", no topo | modelo mental: o diálogo muda o rascunho e só "Salvar" envia |
| Condição 1 | REQ-004: marcada em outra sessão não iniciada muda para esta | simulação: "Em outra sessão não iniciada" + "Marcada" → "Muda para esta sessão" |
| Condição 2 | REQ-004: sessão iniciada nunca muda | simulação: "Em sessão iniciada" → "Não muda" |
| Consequência | sessão que fica vazia sai do plano | no detalhe do resultado da simulação |
| Evidência | o ID do requisito | ícone por quadro, linha e resultado, com o trecho marcado |
| Atritos | requisitos e critérios em listas separadas | storyboard de 7 quadros, visto um por vez; a simulação fica recolhida; 6 afirmações só em "Tudo o que a fonte diz" |

### Revisão (`trabalho-por-maquina/reviews/review-002.md`)

| | Markdown | Nova experiência |
|---|---|---|
| Propósito | veredito REPROVADO no topo | lista de casos com o veredito e a contagem no título |
| Condição 1 | I-1: o teste finge o envio | simulação: envio fingido sem a trava → "defeito não detectado" |
| Condição 2 | correção esperada com o serviço real | simulação: serviço real sem a trava → "Cenário esperado (ainda não executado): deve falhar" |
| Consequência | o anexo pode perder a trava sem um teste falhar | abertura, erro comum e resultado da simulação |
| Evidência | arquivo e linha no texto do achado | painel por achado, com severidade da fonte e trecho marcado |
| Atritos | 14 KB, com os achados depois das tabelas de conferência | **todo caso traz o selo "não informado"**, porque uma revisão não dá situação aos achados; comparar esperado e observado exige abrir um caso por vez |

## Disponibilidade de imagem

Nenhum dos nove exemplos trouxe ilustração, então nenhum tem imagem e `--images` não foi usado. A ilustração no produto (pedido, imagem mantida pela identidade, falha e refazer) está provada com a CLI falsa; o Codex real não foi chamado neste trabalho.

## Migração

`0077_comprehension_stages.sql`, aditiva, sem preenchimento: `stage` e `knowledge` em `comprehension_requests` e `identity` em `comprehension_images`. **Não foi aplicada em banco nenhum em uso** (`db:migrate` não foi rodado); os testes a aplicam no Postgres descartável e a `e2e:prepare`, no banco de e2e.

- Rollout: parar as instâncias de todas as máquinas, aplicar a 0077 e subir a versão nova, sem misturar versões.
- Reversão: voltar o código e rodar o rollback, que apaga as três colunas. As experiências v2 ficam no banco, e o código antigo oferece Gerar de novo.

## Decisões

- DEC-01 a DEC-07 da spec foram seguidas: duas chamadas com conferência, contrato v2 convertido ao abrir, módulo inválido sai inteiro, plano conferido, cores `sense-*`, exemplos gerados e versionados e desenho próprio, sem dependência nova.
- As nove premissas de `_tasks.md` e os ajustes de implementação estão no histórico da spec.
- **P-04:** não recomendo trocar o agente padrão agora. Os exemplos não saíram rasos, mas seis dos nove precisaram de mais de uma geração, parte por orientação que foi corrigida. Se as recusas aparecerem no uso, o próximo passo é um modelo mais forte só na composição.

## Limitações

- Sem prova automática: se a explicação é mais clara que o Markdown, se as interpretações e analogias estão certas e quanto da assinatura cada geração consome.
- A CLI real do Claude foi exercitada só pelo comando de exemplos, não pelo worker do produto. A do Codex, não.
- `sonnet` em esforço baixo varia: a mesma fonte pode sair com outra composição ou com título diferente.
- Instrução de subpasta sem outra de mesmo nome passa uma vez a "A fonte mudou".
- A rule de comparações repetidas (acima) mostra que o motor não limita quantas vezes a mesma representação aparece além do limite de módulos.
- A IA às vezes escreve marcação Markdown no texto, que aparece como está (nada é interpretado, §18). Pedir texto puro em `composing.md` é o próximo ajuste.
- O desenho do mapa não desvia as ligações dos nós.
- No exemplo de QA, os títulos dos casos são os IDs dos cenários (`EXEC-…`), corretos e pouco legíveis.
- A conferência não compara o título de um módulo com a situação da afirmação; a orientação pede que o título não a escreva.
- `maskSecrets` altera de novo o texto que ele já mascarou. Não afeta o produto, que mascara uma vez.
