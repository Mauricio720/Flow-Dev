# Spec: Skill Human — compreender skills, rules e instruções do projeto

> **Status:** Em revisão · **Data:** 2026-12-24 · **Nível:** L4 ancorada (base das próximas fases; segue para spec-to-tasks) · **Origem:** Issue #56 (rota PRD, complexidade Alta)
> **Contexto lido:** `apps/web/{PRODUCT,DESIGN}.md`; `apps/web/src/features/projects/project-shell/`; `packages/api/src`: `infra/agents/`, `infra/planning/`, `controllers/task{Worker,PlanningWorker}Controller.ts`, `application/services/projects/`, `infra/terminal/fsCheckoutFileReader.ts`, `infra/github/scopedContextHelpers.ts`, esquemas `projectAgentSettings` e `tasks/artifacts`; spec `agentes-locais-por-assinatura`

## Resumo para revisão

- **O que muda:** o projeto ganha o menu **Skill Human**, que lista as skills, as rules e os arquivos CLAUDE.md/AGENTS.md da pasta local. Ao clicar em Gerar, a IA monta uma experiência com texto, fluxo, simulação, comparação e ilustrações, com cada afirmação ligada ao trecho de origem.
- **Por quê:** hoje, entender essas instruções exige ler arquivos longos, que se citam entre si.
- **Decisões principais:** DEC-01 núcleo independente de skills, para as próximas fases; DEC-02 uma chamada de IA com conhecimento e apresentação separados; DEC-03 o Flow Dev, e não a IA, confere citações e cobertura; DEC-04 experiência ligada ao conteúdo exato; DEC-06 imagens pelo Codex isolado.
- **Riscos principais:** a IA interpretar errado um trecho que existe (a fonte fica a um clique); experiência pobre em interações; consumo da assinatura.
- **Como vamos verificar:** Postgres e pasta git reais com CLI falsa, componentes com RTL e um e2e do menu até a experiência pronta.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

O comportamento dos agentes em um projeto é definido por skills, rules e instruções principais. São textos escritos para a IA: longos, condicionais e espalhados. Neste repositório há mais de 15 skills, duas rules e quatro arquivos de instrução, quase todos em duas cópias. O Flow Dev não mostra nada disso.

A Issue pede uma ferramenta em que "a compreensão é o produto". A pessoa solicitante acrescentou que ela servirá a outras etapas do sistema (Spec, Tarefas, Revisão, QA), ligadas em fases futuras.

**Termos:**
- *Item:* uma skill, uma rule ou uma instrução listada no menu.
- *Fonte:* o texto do item mais as referências lidas com ele.
- *Experiência:* o resultado gerado a partir de uma fonte.
- *Afirmação:* cada unidade de conhecimento da experiência.
- *Evidência:* o trecho literal da fonte que sustenta uma afirmação.
- *Perfil:* o que a análise procura em cada tipo de documento.

## 2. Usuários e papéis

- **Membro do projeto:** vê os itens da própria pasta local, gera e explora experiências.
- **Administrador:** faz o mesmo e escolhe o agente que gera.
- **Quem constrói as próximas fases:** liga um novo tipo de documento ao Skill Human.

## 3. Objetivos

- **G1:** a pessoa encontra em um só lugar todas as skills, rules e instruções do projeto.
- **G2:** a pessoa entende quando um item vale, o que exige e o que muda conforme a condição, sem ler o arquivo inteiro.
- **G3:** toda afirmação pode ser conferida na fonte.
- **G4:** um novo tipo de documento entra sem reconstruir o núcleo.

**Aceite do MVP** (definido pela pessoa solicitante): o novo menu mapeia bem as skills, as rules e os arquivos CLAUDE/AGENTS. As outras etapas virão por fases.

## 4. Fora de escopo

- **Ligar Spec, Tarefas, Revisão ou QA:** fases futuras. Esta entrega deixa só o encaixe.
- **Ler do GitHub:** a fonte escolhida é a pasta local.
- **Skills e instruções pessoais** (fora do repositório) **e formatos de outras ferramentas:** o pedido é sobre o projeto.
- **Editar arquivos, executar skills ou código, enviar retorno ao agente:** restrição da Issue.
- **Perguntas de conferência ou nota de compreensão:** aproximaria o produto de um curso.
- **Gerar o projeto inteiro de uma vez ou sozinho quando a fonte muda:** gastaria a assinatura sem pedido.

## 5. Histórias de usuário

### US-01 — Ver o que orienta os agentes (P1)
Como membro, quero ver todas as skills, rules e instruções do projeto em um menu, para saber o que orienta os agentes.
- **Teste independente:** abrir o menu com uma pasta configurada, sem gerar nada.
- **Cenários de aceite:**
  1. **Dado** uma pasta com 2 skills, 1 rule, `AGENTS.md` na raiz e em `apps/web`, **quando** Ana abre Skill Human, **então** vê Instruções (2), Rules (1) e Skills (2), cada item com nome, descrição, caminho e estado.
  2. **Dado** a skill `trpc-nextjs` idêntica em duas pastas, **quando** Ana abre o menu, **então** vê um item com os dois caminhos.
  3. **Dado** Bruno sem pasta configurada, **quando** abre o menu, **então** vê a orientação para configurar a pasta e o link para Configurações.

### US-02 — Entender um item explorando (P1)
Como membro, quero uma experiência que mostre comportamento e consequências, para entender com menos esforço do que lendo o arquivo.
- **Teste independente:** gerar a experiência de uma skill e usar cada interação.
- **Cenários de aceite:**
  1. **Dado** `spec-conformance` sem experiência, **quando** Ana clica em Gerar, **então** o item passa a "Em geração" e, ao terminar, mostra visão rápida, interações e detalhes, sem recarregar a página.
  2. **Dado** a simulação "Revisão final", **quando** Ana marca "há tasks pendentes" e "sem pedido de revisão parcial", **então** vê "a revisão é interrompida" e a regra que decide isso.
  3. **Dado** a rule `code-standards`, **quando** Ana abre a experiência, **então** vê o que é obrigatório, as exceções e uma comparação certo × errado com código anotado.
  4. **Dado** que o limite da assinatura acabou, **quando** a geração falha, **então** Ana vê esse motivo e Tentar de novo.

### US-03 — Conferir na fonte (P1)
Como membro, quero ver de onde veio cada afirmação, para confiar no que li.
- **Teste independente:** abrir uma experiência pronta e conferir uma afirmação de cada natureza.
- **Cenários de aceite:**
  1. **Dado** uma afirmação explícita, **quando** Ana clica em Ver na fonte, **então** o arquivo abre com o trecho destacado.
  2. **Dado** 20 afirmações com evidência, 2 delas com trecho inexistente, **quando** a geração termina, **então** as 2 são descartadas e a tela informa "2 afirmações descartadas".
  3. **Dado** 20 afirmações com evidência, 5 delas com trecho inexistente, **quando** a geração termina, **então** ela falha por falta de fidelidade.
  4. **Dado** uma seção da fonte sem nenhuma afirmação, **quando** Ana abre a experiência, **então** a seção aparece em "Não coberto", com link para ela.

### US-04 — Saber que a fonte mudou (P1)
Como membro, quero saber quando a experiência ficou para trás, para não me guiar por regra antiga.
- **Teste independente:** gerar, alterar o arquivo e reabrir.
- **Cenários de aceite:**
  1. **Dado** uma experiência pronta, **quando** o arquivo muda e Ana reabre o item, **então** ela vê a experiência anterior, "A fonte mudou" e Atualizar.
  2. **Dado** o cenário 1, **quando** a atualização falha, **então** a experiência anterior permanece, com o motivo da falha.
  3. **Dado** uma experiência de Ana, **quando** Bruno abre o mesmo item com conteúdo idêntico, **então** ele a vê sem gerar.
  4. **Dado** o arquivo de Bruno diferente do de Ana, **quando** ele abre o item, **então** vê "Sem experiência" e nada do texto de Ana.

### US-05 — Ver ilustrações (P2)
Como membro, quero ilustrações que expliquem conceitos abstratos, para formar um modelo mental mais rápido.
- **Teste independente:** gerar uma experiência com ilustração sugerida.
- **Cenários de aceite:**
  1. **Dado** uma experiência com 2 ilustrações sugeridas, **quando** o texto fica pronto, **então** Ana já pode ler enquanto as imagens são preparadas.
  2. **Dado** o Codex sem login, **quando** a experiência fica pronta, **então** cada ilustração mostra a descrição em texto, o motivo e Tentar de novo.

### US-06 — Usar o Skill Human em outra etapa (P1)
Como quem constrói as próximas fases, quero ligar um novo tipo de documento, para reaproveitar análise, conferência e tela.
- **Teste independente:** registrar um tipo fictício, usado só em teste.
- **Cenários de aceite:**
  1. **Dado** um tipo fictício com fonte e perfil próprios, **quando** ele é registrado, **então** gera, confere e mostra uma experiência sem mudar o núcleo nem a estrutura do banco.
  2. **Dado** esse tipo, **quando** alguém sem acesso à fonte pede a experiência, **então** o pedido é recusado pela regra da própria fonte.

## 6. Requisitos funcionais

**Menu e itens**
- **REQ-001** (US-01): O sistema DEVE mostrar o menu "Skill Human" a todo membro do projeto.
- **REQ-002** (US-01): QUANDO a pessoa abrir o menu, o sistema DEVE ler a pasta local dela nesta máquina e listar os itens da tabela 7.1 em Instruções, Rules e Skills.
- **REQ-003** (US-01): O sistema DEVE mostrar em cada item nome, descrição, caminhos e um estado da tabela 7.4.
- **REQ-004** (US-01): SE itens do mesmo tipo e nome tiverem fontes idênticas, ENTÃO o sistema DEVE juntá-los em um item com todos os caminhos.
- **REQ-005** (US-01): SE itens do mesmo tipo e nome tiverem fontes diferentes, ENTÃO o sistema DEVE listá-los separados, com o aviso "Existe outra versão em <caminho>".
- **REQ-006** (US-01): SE não houver pasta válida nesta máquina, ENTÃO o sistema DEVE mostrar o motivo e o link para Configurações.
- **REQ-007** (US-01): QUANDO a pessoa abrir um item sem experiência, o sistema DEVE mostrar a fonte, as relações e a ação Gerar.

**Geração**
- **REQ-010** (US-02): QUANDO a pessoa clicar em Gerar, o sistema DEVE reler a fonte e registrar o pedido com esse conteúdo.
- **REQ-011** (US-02): O sistema DEVE gerar com o agente, o modelo e o esforço do agente "Skill Human" nas Configurações do projeto.
- **REQ-012** (US-02): SE já houver um pedido em andamento para a mesma fonte, ENTÃO o sistema DEVE mostrar esse pedido em vez de criar outro.
- **REQ-013** (US-02): SE a geração falhar, ENTÃO o sistema DEVE mostrar o motivo e Tentar de novo.
- **REQ-014** (US-02): ENQUANTO um pedido estiver na fila, o sistema DEVE oferecer Cancelar.
- **REQ-015** (US-02): ENQUANTO um pedido esperar há mais de 2 minutos sem outro em execução na mesma máquina, o sistema DEVE avisar "O serviço de agentes da máquina <nome> pode estar parado".
- **REQ-016** (US-02): QUANDO a pessoa clicar em Gerar de novo numa experiência atual, o sistema DEVE substituí-la somente quando a nova ficar pronta.

**Conteúdo da experiência**
- **REQ-020** (US-02): O sistema DEVE procurar os elementos do perfil do item (tabela 7.2).
- **REQ-021** (US-02): SE nenhum trecho sustentar um elemento do perfil, ENTÃO o sistema DEVE mostrar "A análise não encontrou isto na fonte".
- **REQ-022** (US-02): O sistema DEVE apresentar a visão rápida primeiro e, depois, os blocos na ordem definida para aquele item.
- **REQ-023** (US-02): QUANDO a pessoa selecionar um passo de um fluxo, o sistema DEVE mostrar entradas, saídas, desvios e a evidência do passo.
- **REQ-024** (US-02): QUANDO a pessoa mudar uma condição de uma simulação, o sistema DEVE mostrar a consequência e a afirmação que a decide, sem novo uso de IA.
- **REQ-025** (US-02): O sistema DEVE apresentar comparações com dois cenários lado a lado e, ONDE houver código, com anotações por linha.
- **REQ-026** (US-01, US-02): O sistema DEVE mostrar, em cada item, os itens que ele cita e os que o citam, com a linha da citação e navegação entre eles.
- **REQ-027** (US-02): O sistema DEVE identificar toda simulação como explicação, com o aviso "Nada é executado".

**Fidelidade**
- **REQ-030** (US-03): O sistema DEVE marcar cada afirmação com uma natureza da tabela 7.3.
- **REQ-031** (US-03): QUANDO a pessoa clicar em Ver na fonte, o sistema DEVE abrir o arquivo com o trecho destacado.
- **REQ-032** (US-03): SE uma evidência não existir literalmente na fonte, ENTÃO o sistema DEVE descartar a afirmação e o que depender só dela.
- **REQ-033** (US-03): O sistema DEVE informar o número de afirmações descartadas.
- **REQ-034** (US-03): SE mais de 20% das afirmações que exigem evidência forem descartadas, ENTÃO o sistema DEVE falhar a geração com "A análise não ficou fiel à fonte".
- **REQ-035** (US-03): O sistema DEVE listar em "Não coberto" as seções da fonte sem afirmação válida.
- **REQ-036** (US-03): O sistema DEVE listar as referências citadas que não foram lidas, com o motivo.

**Mudança e reaproveitamento**
- **REQ-040** (US-04): SE a fonte atual da pessoa diferir da fonte da última experiência que ela abriu, ENTÃO o sistema DEVE mostrar essa experiência com "A fonte mudou" e Atualizar.
- **REQ-041** (US-04): ENQUANTO a experiência estiver desatualizada, o sistema DEVE abrir as evidências no texto que a gerou.
- **REQ-042** (US-04): QUANDO a fonte da pessoa for idêntica à de uma experiência pronta do projeto, o sistema DEVE mostrar essa experiência sem gerar outra.
- **REQ-043** (US-04): SE a pessoa nunca teve aquele conteúdo, ENTÃO o sistema DEVE negar a experiência, a fonte e as imagens dela.

**Ilustrações**
- **REQ-050** (US-05): QUANDO o texto ficar pronto, o sistema DEVE gerar sozinho as ilustrações sugeridas, no máximo 2 por experiência.
- **REQ-051** (US-05): O sistema DEVE mostrar a experiência assim que o texto ficar pronto, com as ilustrações "Em preparação".
- **REQ-052** (US-05): O sistema DEVE mostrar em cada ilustração a legenda "Ilustração gerada por IA. Não é fonte." e um texto alternativo.
- **REQ-053** (US-05): SE uma ilustração falhar, ENTÃO o sistema DEVE mostrar a descrição em texto, o motivo e Tentar de novo, mantendo a experiência pronta.
- **REQ-054** (US-05): QUANDO a pessoa clicar em Gerar outra, o sistema DEVE trocar a ilustração somente quando a nova ficar pronta.

**Encaixe para outras áreas**
- **REQ-060** (US-06): O sistema DEVE aceitar um novo tipo de documento apenas com o registro de sua fonte e de seu perfil.
- **REQ-061** (US-06): O sistema DEVE decidir o acesso à experiência pela regra de acesso da fonte.
- **REQ-062** (US-06): O sistema DEVE permitir que qualquer tela do projeto mostre uma experiência, com seus estados e ações, sem depender do menu.

## 7. Regras de negócio

### 7.1 O que é listado e lido

| Tipo | Onde procurar (na pasta do projeto) | Lido junto |
|---|---|---|
| Instrução | `CLAUDE.md`, `AGENTS.md` e `.claude/CLAUDE.md`, na raiz e em subpastas | arquivos importados com `@caminho` |
| Rule | arquivos `.md` em `.claude/rules/` e `.agents/rules/`, inclusive subpastas | nada |
| Skill | `SKILL.md` de cada pasta em `.claude/skills/` e `.agents/skills/` | arquivos `.md` e `.txt` da pasta da skill citados no `SKILL.md` |

- Subpastas ignoradas pelo git não são percorridas. As pastas da tabela, na raiz, são lidas mesmo se ignoradas.
- As referências têm um nível. Arquivo fora do projeto nunca é lido.
- **Limites:** 200 KB por fonte e 20 referências. O arquivo principal entra primeiro, e a referência que estourar o limite vai para REQ-036. Arquivo principal acima do limite aparece na lista, sem Gerar.
- Valores com formato de segredo (chave privada, token de provedor, senha atribuída) viram `[segredo removido]` antes de gravar, mostrar ou enviar à IA.

### 7.2 Perfis

| Tipo | Foco | Elementos procurados |
|---|---|---|
| Skill | quando dispara, o que faz e onde para | objetivo, gatilhos, limites, fluxo, decisões, regras, resultado |
| Rule | o que obriga e o que muda na prática | onde vale, obrigações, proibições, recomendações, exceções, certo × errado |
| Instrução | mapa do projeto | contexto, o que vale em cada pasta, skills e rules exigidas por situação, comandos de verificação, regras gerais |

### 7.3 Natureza das afirmações

| Natureza | Significado | Exige evidência |
|---|---|---|
| Na fonte | o texto diz isso | sim |
| Interpretação | reescrita ou junção de trechos | sim |
| Inferência | conclusão que o texto não diz | sim, dos trechos que a motivam |
| Exemplo hipotético | cenário criado para explicar | não, sempre rotulado |
| Não definido | a fonte deixa em aberto | não |

Obrigação, proibição, recomendação, restrição, condição e exceção mantêm a força do original: uma recomendação não pode aparecer como obrigação.

### 7.4 Estados do item

| Estado | Quando |
|---|---|
| Sem experiência | nenhuma experiência acessível à pessoa |
| Em geração | pedido de texto na fila ou em execução |
| Pronta | a fonte atual é a da experiência |
| A fonte mudou | REQ-040 |
| Falhou | o último pedido falhou e não há experiência acessível |

Com uma experiência acessível, um pedido em andamento ou com falha aparece junto dela, sem escondê-la.

### 7.5 Permissões

| Ação | Membro com pasta | Membro sem pasta | Administrador |
|---|---|---|---|
| Ver itens, gerar, cancelar, refazer ilustração | sim | não | sim, com pasta |
| Escolher o agente "Skill Human" | não | não | sim |

A geração usa o login padrão da máquina onde a pessoa pediu.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado |
|---|---|---|
| B-01 | Grupo sem itens | mostra "Nenhuma rule encontrada" e onde o Flow Dev procura |
| B-02 | Arquivo vazio ou que não é texto | aparece na lista com o motivo, sem Gerar |
| B-03 | Cabeçalho da skill ausente ou inválido | o nome vem da pasta; a descrição, do primeiro parágrafo |
| B-04 | Arquivo apagado entre abrir e gerar | recusa com "Este arquivo não existe mais" e atualiza a lista |
| B-05 | Link simbólico para fora do projeto | o arquivo não é lido nem listado |
| B-06 | O mesmo trecho aparece mais de uma vez | destaca a primeira ocorrência |
| B-07 | O serviço cai durante a geração | a mesma máquina retoma uma vez; na segunda queda, ou após 10 min sem retomada, o pedido falha e libera nova geração |
| B-08 | A fonte contém ordens à IA ou marcação executável | o texto é tratado só como conteúdo e nada dele é executado |
| B-09 | Experiência gravada em formato que a versão atual não lê | mostra "Gerada em uma versão anterior do Skill Human" e Gerar de novo |
| B-10 | O texto é regerado com ilustração em andamento | a ilustração antiga é descartada e não entra na nova experiência |

## 9. Comportamento que não muda

- QUANDO houver gerações do Skill Human na fila, o sistema DEVE CONTINUAR A atender Issue Author, Planejamento e publicação com as duas vagas atuais.
- QUANDO Issue Author ou Planejamento rodarem pelo Codex, o sistema DEVE CONTINUAR A mantê-los sem geração de imagens.
- O sistema DEVE CONTINUAR A usar as escolhas de agente já salvas e o padrão atual (Claude Code, sonnet, Baixo).
- QUANDO uma pessoa trocar a pasta local em Configurações, o sistema DEVE CONTINUAR A validar a pasta como hoje.

## 10. Requisitos não funcionais

- **NFR-01** (desempenho): a lista com 100 itens carrega em até 2 s, sem usar IA.
- **NFR-02** (latência): cada tentativa de texto dura no máximo 10 min e cada ilustração, 4 min; depois disso, falha por tempo.
- **NFR-03** (consumo): cada máquina gera no máximo um texto e uma ilustração do Skill Human por vez.
- **NFR-04** (privacidade): o pedido de imagem leva só a cena e o objetivo explicativo, nunca o texto da fonte.
- **NFR-05** (acessibilidade): fluxo, simulação, comparação e relações funcionam por teclado, com foco visível e equivalente em texto; nenhuma informação depende só de cor.

## 11. Premissas e dependências

- **P-01:** o site e o serviço de agentes rodam na mesma máquina da pasta local, como hoje.
- **P-02:** o Codex 0.159.3 isolado gera imagens pela assinatura. Confirmado em 2026-12-24 com uma imagem genérica: 33 s, PNG de 1536×1024 e cerca de 0,9 MB.
- **P-03:** a experiência é escrita em português; as evidências ficam no idioma da fonte.
- **P-04:** os números das seções 7.1 e 10 são valores iniciais, propostos nesta spec.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

O núcleo se chama `comprehension` no código e não conhece skills. Ele recebe uma fonte pronta, guarda o pedido, chama o agente local já existente, confere o resultado e devolve a experiência. O **Skill Human** é o primeiro consumidor: lê a pasta local, monta a fonte e registra três perfis.

```mermaid
flowchart LR
  A[Menu Skill Human] --> B[Leitor da pasta local]
  Z[Fases futuras: Spec, QA...] -.-> C
  B --> C[Núcleo comprehension]
  C --> D[(Postgres)]
  D --> E[tasksWorker: texto]
  E --> F[Conferência]
  F --> D
  D --> G[tasksWorker: ilustração no Codex]
  G --> D
  D --> H[Visualizador reutilizável]
```

## 13. Componentes e responsabilidades

| Componente | Responsabilidade | Local | Novo/Alterado |
|---|---|---|---|
| Contratos e registro | tipos da seção 15; registro de fontes e perfis | `packages/api/src/application/comprehension/` | Novo |
| Conferência | evidências, descarte em cascata, 20%, cobertura | idem | Novo |
| Serviço | abrir, gerar, cancelar, refazer ilustração | `application/services/comprehension/` | Novo |
| Fonte `project-guide` | descoberta, referências, duplicatas, segredos, relações, acesso | `application/services/skill-human/`, `infra/skill-human/` | Novo |
| Gateways de texto e imagem | chamam o agente e validam a saída | `infra/comprehension/` | Novo |
| Execução de imagem | argumentos próprios e coleta do PNG | `infra/agents/` | Novo |
| `AgentRun` e runners | contexto MCP passa a ser opcional | `application/agents/`, `infra/agents/` | Alterado |
| Agente `skill_human` | tipo, instruções e escolha em Configurações | `agentTypes.ts`, `resources/agents/skill-human/`, `project-settings/agentSettingsCopy.ts` | Alterado |
| Worker | dois laços próprios ao lado do pool atual | `controllers/`, `cli/tasksWorker.ts` | Novo/Alterado |
| Visualizador | blocos, painel da fonte, estados e ações | `apps/web/src/features/comprehension/` | Novo |
| Telas do menu | lista e página do item | `apps/web/src/features/skill-human/`, rotas `/projects/[projectId]/skill-human` e `/[itemKey]` | Novo |
| Menu e retorno do login | nova seção e caminho seguro | `ShellNav.tsx`, `lib/navigation/projectRoutes.ts` | Alterado |
| Documentação | novo menu, blocos e limites | `apps/web/PRODUCT.md`, `apps/web/DESIGN.md` | Alterado |

`features/skill-human` depende de `features/comprehension`, nunca o contrário.

## 14. Modelo de dados

Migration `0076_comprehension.sql`, aditiva, com rollback:

- **`comprehension_experiences`:** `project_id`, `profile`, `source_hash`, `contract_version`, `source_files` (jsonb, já sem segredos), `content` e `report` (jsonb, nulos até a primeira geração), agente, modelo, esforço e `generated_at`. Única por (`project_id`, `profile`, `source_hash`).
- **`comprehension_requests`:** `experience_id`, `source_type`, `source_ref`, `kind` (`text`, `illustration`), `illustration_key`, `host_id`, `requested_by`, `state` (`queued`, `running`, `ready`, `failed`, `cancelled`), `reason`, `attempts`, `fence`, `lease_until` e horários. Índice único parcial: um pedido ativo por experiência, tipo e ilustração.
- **`comprehension_images`:** `experience_id`, `illustration_key`, `alt_text`, tipo, tamanho, `sha256` e `content` (bytea, até 5 MB). Única por experiência e ilustração.
- **`comprehension_openings`:** chave (`user_id`, `project_id`, `source_type`, `source_ref`) e `experience_id`. Guarda a última experiência que a pessoa abriu, ou pediu e ficou pronta, com o conteúdo em mãos.

`profile` e `source_type` são texto sem lista fechada no banco: quem valida é o registro (REQ-060). Todas as tabelas somem com o projeto. A restrição de `project_agent_settings.agent` passa a aceitar `skill_human`; nenhuma linha existente muda.

`source_hash` é o SHA-256 dos pares ordenados (caminho relativo ao arquivo principal, texto). Por isso, cópias idênticas em `.claude/` e `.agents/` têm o mesmo valor.

## 15. Interfaces e contratos

Contrato do encaixe:

```ts
type SourceBundle = { title: string; profile: string; files: { path: string; text: string }[]; unread: { path: string; reason: string }[]; relations: Relation[] };
type ComprehensionSource = {
  type: string;
  resolve(actor: SessionPrincipal, input: { projectId: string; ref: string }): Promise<SourceBundle>;
};
type ComprehensionProfile = { id: string; roles: { id: string; label: string }[]; guidance: string };
```

`resolve` autoriza e lê; se a pessoa não pode, lança `source_forbidden`. As fases futuras registram uma fonte que lê os artefatos versionados do trabalho.

Conteúdo, versão 1:

```ts
type Unit = {
  id: string; role: string | null; statement: string;
  kind: "objective" | "rule" | "workflow" | "decision" | "relationship" | "example" | "criterion" | "reference";
  force: "obligation" | "prohibition" | "recommendation" | "restriction" | null;
  conditions: string[]; exceptions: string[];
  basis: "explicit" | "interpretation" | "inference" | "hypothetical" | "undefined";
  evidence: { path: string; excerpt: string }[];
};
type Block = { id: string; depth: "overview" | "functional" | "technical"; title: string; unitIds: string[] } & (
  | { type: "text"; body: string }
  | { type: "table"; columns: string[]; rows: string[][] }
  | { type: "flow"; nodes: FlowNode[]; edges: FlowEdge[] }
  | { type: "simulation"; conditions: Condition[]; rules: SimulationRule[]; fallback: Outcome }
  | { type: "comparison"; scenarios: [Scenario, Scenario] }
  | { type: "illustration"; key: string; purpose: string; scene: string });
type ExperienceContent = { version: 1; units: Unit[]; blocks: Block[] };
```

- **Limites:** 60 unidades, 12 blocos, 20 nós por fluxo, 5 condições com 4 opções e 12 regras por simulação, 2 ilustrações, 600 caracteres por trecho. Ilustrações acima de 2 são descartadas; a experiência continua válida.
- **Vínculos:** cada nó, regra, resultado e cenário aponta para `unitIds`. Vale a primeira regra da simulação cujas condições batem; sem nenhuma, vale `fallback`.

Procedimentos tRPC, todos protegidos:

| Procedimento | Entrada | Saída | Erros próprios |
|---|---|---|---|
| `skillHuman.catalog` | `projectId` | grupos de itens ou `checkout_missing` / `checkout_invalid` | — |
| `comprehension.view` | `projectId`, `sourceType`, `ref` | fonte, relações, experiência, `outdated`, pedidos | `source_forbidden`, `source_missing` |
| `comprehension.generate` | idem | pedido novo ou o já ativo | os de `view`, `source_too_large`, `source_empty`, `agent_settings_invalid` |
| `comprehension.cancel` | os de `view` e `requestId` | pedido | `request_not_queued` |
| `comprehension.redoIllustration` | `projectId`, `experienceId`, `key` | pedido | `experience_forbidden` |

`GET /api/comprehension-images/[imageId]` segue o padrão de `api/qa-images`, com a autorização da seção 18.

Motivos de falha de um pedido: `agent_unavailable`, `usage_limit`, `timeout`, `invalid_output`, `low_fidelity`, `provider_failed`, `interrupted`, `image_missing`. Cada um tem um texto em português na tela.

## 16. Fluxos principais

**Gerar o texto**
1. `generate` chama `resolve`, calcula o hash e cria ou encontra a experiência e o pedido na mesma transação, com o `host_id` de `machineIdentity()`.
2. O laço de texto pega o pedido da própria máquina, com lease de 60 s renovado a cada 15 s, como no Planejamento.
3. O agente recebe perfil, instruções e arquivos delimitados como dados, sem ferramenta nem MCP, e devolve `ExperienceContent`.
4. O Flow Dev valida o esquema, procura cada trecho (normalizando só espaços e quebras de linha), descarta unidades inválidas e poda os blocos: some o nó, a regra ou o cenário sem unidade. Um bloco sem conteúdo ou com estrutura quebrada também some.
5. Acima de 20% de descarte, falha. Senão, uma transação grava conteúdo e relatório, apaga imagens antigas, cancela ilustrações ativas, cria os pedidos novos e registra a abertura de quem pediu.

Só `provider_failed` e `interrupted` têm uma segunda tentativa automática. Um pedido com lease vencido há 10 min é encerrado como `interrupted` pelo laço de qualquer máquina. A tela consulta `view` a cada 3 s enquanto houver pedido ativo.

**Gerar a ilustração**
1. O laço de imagem roda o Codex no diretório isolado, com `image_generation` ligado e as demais ferramentas desligadas.
2. O pedido traz só `purpose`, `scene` e a regra "sem texto na imagem". A resposta estruturada traz `altText`.
3. O PNG é coletado em `<CODEX_HOME temporário>/generated_images/*/*.png` antes de a pasta ser apagada. A saída JSON do Codex não informa esse caminho.
4. O Flow Dev confere assinatura PNG e tamanho e grava. Sem arquivo, o motivo é `image_missing`.

**Abrir um item**
1. `view` resolve a fonte e procura a experiência pelo hash. Se a encontrar pronta, grava a abertura.
2. Se não, devolve a experiência da última abertura, com `outdated: true`.

## 17. Decisões técnicas

### DEC-01 — Núcleo `comprehension` separado do Skill Human
- **Decisão:** fonte e perfil são registrados; o núcleo só vê textos.
- **Alternativas:** construir para skills e generalizar depois — as próximas fases já são certas e exigiriam migrar dados; usar `task_artifacts` — exige um trabalho, que skills não têm.
- **Consequências:** uma camada a mais agora; uma fase futura entra com uma fonte, um perfil e o visualizador.

### DEC-02 — Uma chamada, com unidades e blocos separados
- **Decisão:** a IA devolve conhecimento e apresentação juntos, e os blocos só apontam para unidades.
- **Alternativas:** duas chamadas — dobra consumo e espera; a IA gerar HTML — não dá para conferir e abre risco de segurança.
- **Consequências:** a apresentação evolui sem mudar o conhecimento; novos blocos exigem nova versão do contrato.

### DEC-03 — Conferência feita pelo Flow Dev
- **Decisão:** busca literal do trecho e cobertura por seção (títulos de nível 1 a 3 e cabeçalho do arquivo).
- **Alternativas:** uma segunda IA revisora — custo maior e sem garantia; confiar em números de linha da IA — erram com frequência.
- **Consequências:** prova que o trecho existe, não que a interpretação está certa.

### DEC-04 — Experiência identificada pelo conteúdo
- **Decisão:** hash da fonte e registro de aberturas definem reaproveitamento, desatualização e acesso.
- **Alternativas:** por caminho e pessoa — impede o reaproveitamento; por projeto — expõe texto ainda sem push.
- **Consequências:** versões antigas ficam no banco até o projeto ser removido.

### DEC-05 — Laços próprios no `tasksWorker`, presos à máquina
- **Decisão:** um laço de texto e um de imagem, fora das duas vagas atuais, só com pedidos do próprio `host_id`.
- **Alternativas:** entrar em `WORK_KINDS` — gerações de minutos travariam Issues; um processo novo — mais um serviço para operar.
- **Consequências:** até dois agentes a mais por máquina; o login usado é sempre o da máquina de quem pediu.

### DEC-06 — Imagens pelo Codex isolado
- **Decisão:** lista própria de argumentos, sem alterar `codexArguments`.
- **Alternativas:** API paga — chave e cobrança novas, recusada pela pessoa solicitante.
- **Consequências:** o caminho do PNG é detalhe interno do Codex e pode mudar; a falha não afeta o texto.

### DEC-07 — Relações calculadas, não geradas
- **Decisão:** o Flow Dev procura, em links, `@imports` e trechos de código, nomes e caminhos de outros itens.
- **Alternativas:** a IA montar o mapa — a Issue pede diagramas exatos vindos de dados estruturados.
- **Consequências:** as relações aparecem antes de gerar; citação em texto corrido, sem marcação, não é detectada.

### DEC-08 — Desenho próprio, sem React Flow
- **Decisão:** fluxo e relações em HTML com ligações em SVG, na linguagem de trilhos do `DESIGN.md`.
- **Alternativas:** React Flow — dependência nova para grafos de até 20 nós e controles que não usaríamos; Mermaid, já instalado — não permite selecionar nós com acessibilidade.
- **Consequências:** o layout em níveis é nosso para manter; não há arrastar nem zoom.

## 18. Segurança, privacidade e permissões

- **Acesso:** `view` e `generate` passam por `resolve`, que exige o projeto e a pasta da própria pessoa. Cancelar exige pedido próprio ou fonte atual idêntica, para que uma máquina desligada não prenda os outros. Imagem e nova ilustração exigem acesso ao projeto e abertura registrada.
- **Leitura:** só caminhos dentro da pasta, com `realpath`, reaproveitando `FsCheckoutFileReader`. `ref` precisa constar no catálogo recém-lido, o que impede pedir um arquivo qualquer.
- **Agente:** sem shell, arquivos, MCP nem web. Ordens dentro da fonte não têm o que acionar.
- **Tela:** conteúdo da IA, trechos e a fonte entram como texto, com número de linha; o Markdown e o HTML da fonte não são renderizados, por isso nada dela vira elemento na página.
- **Segredos:** a máscara de 7.1 roda uma vez, na montagem da fonte. É por padrões conhecidos e não garante todos os casos.

## 19. Observabilidade

Uma linha de log por pedido: id, perfil, agente, modelo, duração, resultado, motivo, unidades, descartes e seções não cobertas. Sem texto da fonte nem do prompt.

## 20. Migração, rollout e reversão

1. Parar as instâncias, aplicar a 0076 e subir a nova versão em todas as máquinas.
2. Para reverter, voltar o código e rodar o rollback, que apaga as quatro tabelas e as linhas `skill_human` das Configurações. Perdem-se só experiências, que podem ser geradas de novo.

## 21. Riscos técnicos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Trecho certo com interpretação errada | Média | Alto | natureza visível, fonte a um clique, instruções com exemplos |
| Experiência só de texto | Média | Médio | instruções por perfil pedem interação quando há condição ou fluxo; Gerar de novo |
| Codex muda onde grava a imagem | Média | Baixo | `image_missing` com descrição em texto |
| Banco cresce com imagens | Baixa | Médio | até 2 por experiência e 5 MB cada; antigas apagadas ao regerar |
| Padrão sonnet/Baixo raso para skills longas | Média | Médio | administrador aumenta em Configurações |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Real:** Postgres de teste, pasta temporária com git, leitura de arquivos, tRPC e tela.
- **Dublê:** as CLIs do Claude e do Codex, pela CLI falsa já existente, que passa a gravar um PNG em `generated_images/`. Relógio e nome da máquina são injetados.
- **E2E:** uma jornada, com um serviço de agentes de teste ligado à CLI falsa.
- **Sem prova automática:** se a experiência de uma skill real explica melhor que o arquivo, se as interpretações estão corretas, se as ilustrações ajudam e quanto da assinatura cada geração consome. Bons casos para o seu teste: `spec-conformance`, `code-standards` e o `AGENTS.md` da raiz.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | US-01 (1, 2), REQ-002–005, B-02, B-03, B-05 | pasta com ponto ignorada; cópia duplicada; leitura fora do projeto | leitor + pasta git temporária | três grupos; subpasta; ignorado pelo git; cópias iguais e diferentes; cabeçalho inválido; vazio; link externo |
| V-02 | REQ-036, regra 7.1 | referência perdida em silêncio; segredo enviado | montagem da fonte + arquivos reais | citada e lida; segundo nível não lido; `@import`; 200 KB; 21ª referência; token mascarado |
| V-03 | REQ-026, DEC-07 | relação inventada ou sem direção | função pública, sem dublê | cita e é citado; linha certa; nome em texto corrido não conta |
| V-04 | US-03 (2–4), REQ-030, REQ-032–035, B-06 | trecho falso aceito; bloco apontando para o vazio; limite errado | conferência pública, sem dublê | 2 em 20; exatamente 20%; 5 em 20; cascata; quebra de linha diferente; seção não coberta |
| V-05 | US-02 (1, 4), REQ-010–014, REQ-016, REQ-020–021, B-04, B-07, NFR-02 | dois pedidos; falha apaga a anterior; queda deixa preso | serviço + worker + Postgres; CLI falsa | gera; clique duplo; limite de uso; tempo; cancela na fila; cancela rodando é recusado; outra pessoa com a mesma fonte cancela; retoma uma vez; 10 min sem retomada libera |
| V-06 | US-04, REQ-040–043, B-09 | texto sem push vaza; versão antiga some | tRPC + Postgres, duas pessoas e duas pastas | conteúdo igual reaproveita; diferente não vê; mudou mostra anterior, mesmo se mudou antes de abrir; imagem negada; versão desconhecida |
| V-07 | US-05, REQ-050–054, B-10, NFR-04 | imagem derruba o texto; imagem velha na nova experiência; fonte no pedido | worker de imagem + Postgres; CLI falsa | duas geradas; sem login; sem arquivo; não PNG; refaz; texto regerado no meio; pedido sem texto da fonte |
| V-08 | US-06, REQ-060–062 | núcleo preso a skills | tipo fictício de ponta a ponta + Postgres; RTL | gera e lê sem mudar banco; acesso negado pela fonte; visualizador em outra tela |
| V-09 | Seção 9, NFR-03, DEC-05, DEC-06, REQ-011 | Skill Human ocupa vaga alheia; outra máquina pega o pedido; imagem ligada no Planejamento | laços do worker + Postgres; argumentos do Codex | Issue anda com texto rodando; um por vez; só do próprio `host_id`; argumentos atuais iguais; agente salvo é usado |
| V-10 | US-02 (2, 3), REQ-022–025, REQ-027, NFR-05 | consequência errada; interação só por mouse | componentes com RTL | primeira regra vence; `fallback`; passo por teclado; anotação por linha; aviso; visão rápida primeiro |
| V-11 | US-01 (3), REQ-001, REQ-003, REQ-006–007, REQ-015, REQ-031, REQ-041, REQ-051–053, B-01, B-08 | estado sem saída; trecho destacado errado; marcação executada | telas com RTL, API simulada | cada estado de 7.4; sem pasta; grupo vazio; serviço parado; destaque; texto antigo; `<script>` inofensivo |
| V-12 | Seções 14 e 20 | configuração antiga perdida | migration e rollback em Postgres | aplica com escolhas salvas; `skill_human` aceito; reverte |
| V-13 | US-01–03, US-05 ponta a ponta | partes não ligadas | UI + API + worker + banco; CLI falsa | membro abre o menu, gera uma skill, muda uma condição, abre a fonte e vê a ilustração |
| V-14 | NFR-01 | leitura lenta em projeto grande | catálogo + pasta git com 100 itens | lista em até 2 s |

## 24. Definição de pronto

- V-01 a V-14 implementados e passando, com os testes da feature rodados por arquivo, conforme o `AGENTS.md`.
- `pnpm --dir packages/api typecheck`, `pnpm --dir apps/web typecheck` e `pnpm --dir apps/web lint` sem erros; `pnpm build`, porque há rotas novas.
- E2E de V-13 depois de `pnpm --dir apps/web e2e:prepare`.
- `PRODUCT.md` e `DESIGN.md` atualizados, e esta spec corrigida no que mudou.

---

## Questões em aberto

Nenhuma.

## Sugestões fora do escopo

- **Piloto na aba Spec:** é a fase mais curta depois desta, porque as specs já têm versões no banco.
- **Aviso quando a geração terminar:** útil se as gerações passarem de alguns minutos.
- **Alerta de cópias divergentes entre `.claude/` e `.agents/`:** a lista já revela o problema; um alerta próprio ajudaria a corrigi-lo.

## Histórico

- 2026-12-24 — Criação da spec. Decisões da pessoa solicitante: pasta local como fonte; um foco por tipo; simulação, fluxo, comparação e mapa de relações no MVP; imagens pela assinatura do Codex, geradas junto; geração no clique; acesso por conteúdo idêntico; aviso em vez de recusa; agente nas Configurações; núcleo pronto para outras áreas; aceite pelo mapeamento no novo menu, com as demais etapas por fases.
- 2026-12-24 — Implementação. Premissas aceitas de `_tasks.md`: (1) fonte mostrada como texto, sem renderizar o Markdown, e §18 corrigida; (2) o nome da instrução é o caminho; (3) quando duas cópias iguais passam a divergir, o histórico fica com a de `.agents/`; (4) a ilustração usa o primeiro modelo do Codex no catálogo, com esforço Baixo; (5) pedido que nunca começou, em máquina desligada, fica na fila, com o aviso de REQ-015 e o Cancelar; (6) tempo esgotado não tem segunda tentativa automática; (7) o contrato da §15 ganhou `blocked` na fonte e as posições dos trechos no relatório; (8) o acesso às imagens usa o acesso ao projeto e a abertura registrada, sem consultar o GitHub.
- 2026-12-24 — Ajustes da implementação: o pedido em execução com prazo vencido na própria máquina é retomado ou encerrado por ela; cada experiência tem no máximo 2 ilustrações; arquivo principal acima de 1 MB aparece na lista como acima do limite; as relações mostram o caminho do arquivo que cita dentro do projeto; item que deixou de existir leva de volta à lista com "Este arquivo não existe mais".
- 2026-12-25 — A [spec do motor de compreensão](../motor-de-compreensao/spec.md) (Issue #64) substitui SH-REQ-021 (a mensagem vai para "Limites da leitura"), SH-REQ-022 (a ordem fixa dá lugar a REQ-020 e REQ-021), SH-REQ-025 (passa à representação Comparação), SH-REQ-031 (o botão repetido dá lugar a REQ-030 e REQ-031), SH-DEC-02 (passa a DEC-01, duas chamadas) e, em SH-7.1, a linha de instrução (REQ-002).
