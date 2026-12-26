# Apêndice: contrato v2 do motor de compreensão

> Parte da [spec](spec.md). Descreve formatos, limites e regras de descarte. Os nomes podem mudar na implementação; os campos obrigatórios, os limites e as regras não.

## 1. Afirmação

Igual à v1 (`id`, `role`, `statement`, `kind`, `force`, `conditions`, `exceptions`, `basis`, `evidence`), com:

```ts
type UnitV2 = Omit<UnitV1, "kind"> & {
  kind: UnitV1["kind"] | "requirement" | "task" | "finding" | "result";
  severity: string | null;
  state: "planned" | "done" | "passed" | "failed" | "not_run" | "unknown" | null;
};
```

`null` em `state` significa que situação não se aplica; `unknown` aparece como "não informado". A normalização segue a regra 7.2 da spec. A IA devolve só `{ units }` na leitura.

## 2. Peças comuns

```ts
type Sense = "structure" | "decision" | "behavior" | "attention" | "constraint" | "source";
type Claim = { text: string; unitIds: string[] };
type Aspect = { id: string; label: string; explanation: string; unitIds: string[]; marks: { pane: number; lines: number[] }[] };
type Pane = {
  title: string; verdict: "right" | "wrong" | "neutral"; body: string | null; unitIds: string[];
  code: { language: string; lines: { text: string; change: "added" | "removed" | null; note: string | null }[] } | null;
};
type ModuleBase = {
  id: string; questionId: string; title: string; unitIds: string[];
  emphasis: "lead" | "standard" | "compact"; depth: "essential" | "detail";
};
```

`questionId` só é nulo em experiências convertidas da v1. A origem do código (fonte ou exemplo) não vem da IA: o Flow Dev a calcula, procurando o trecho na fonte.

## 3. Módulos

```ts
type Module = ModuleBase & (
  | { type: "text"; body: string }
  | { type: "table"; columns: string[]; rows: { cells: { text: string; stateUnitId: string | null }[]; unitIds: string[] }[] }
  | { type: "map"; arrangement: "layers" | "hub" | "scopes";
      regions: { id: string; label: string; sense: Sense }[];
      nodes: { id: string; label: string; detail: string; sense: Sense; regionId: string | null; unitIds: string[] }[];
      edges: { from: string; to: string; label: string | null; conditional: boolean; unitIds: string[] }[] }
  | { type: "journey"; variant: "process" | "timeline" | "states";
      steps: { id: string; label: string; detail: string; sense: Sense; inputs: string[]; outputs: string[]; unitIds: string[] }[];
      edges: { from: string; to: string; label: string | null }[];
      scenarios: { id: string; label: string; stepIds: string[]; unitIds: string[] }[] }
  | { type: "simulation"; mapId: string | null; match: "first" | "all";
      conditions: { id: string; label: string; multiple: boolean; options: { id: string; label: string }[] }[];
      rules: { id: string; when: { conditionId: string; optionId: string }[]; outcome: Outcome; unitIds: string[] }[];
      fallback: Outcome | null }
  | { type: "comparison"; axis: "right_wrong" | "expected_observed" | "before_after" | "alternatives"; panes: [Pane, Pane]; aspects: Aspect[] }
  | { type: "code"; pane: Pane; aspects: Aspect[] }
  | { type: "storyboard"; frames: { id: string; title: string; actor: string; action: string; observable: string;
      elements: { kind: "heading" | "text" | "field" | "button" | "list" | "status"; label: string; emphasized: boolean }[];
      criteriaUnitIds: string[]; unitIds: string[]; next: { frameId: string; label: string }[] }[] }
  | { type: "screens"; screens: { id: string; title: string; surface: "page" | "dialog" | "panel"; address: string | null; purpose: string;
      elements: { id: string; area: "top" | "main" | "side" | "bottom"; kind: "heading" | "text" | "field" | "select" | "checkbox" | "button" | "link" | "tabs" | "list" | "table" | "status" | "notice" | "steps";
        label: string; value: string | null; items: string[]; rows: string[]; tone: "neutral" | "success" | "attention" | "danger"; active: boolean; goTo: string | null }[];
      notes: { elementId: string; text: string; unitIds: string[] }[]; unitIds: string[] }[] }
  | { type: "cases"; items: { id: string; title: string; mainUnitId: string; expected: string | null; observed: string | null; impact: string | null; unitIds: string[] }[] }
  | { type: "chart"; form: "bars" | "proportion"; unit: string; total: { value: number; unitIds: string[] } | null;
      points: { label: string; value: number; unitIds: string[] }[] }
  | { type: "illustration"; key: string; purpose: string; scene: string; analogy: { element: string; concept: string; unitIds: string[] }[] }
);
type Outcome = { title: string; detail: string; highlights: string[]; unitIds: string[] };
```

- `match: "first"` aplica a primeira regra atendida. `"all"` soma todas e é obrigatório quando alguma condição aceita várias opções. Uma opção com `multiple` é atendida quando está marcada.
- `fallback: null` mostra "A fonte não especifica este caso".
- `stateUnitId` e `mainUnitId` apontam para a afirmação de onde vêm situação e severidade. O módulo não as declara.
- `highlights` são nós do mapa em `mapId`, que precisa estar na mesma seção.
- Ausências nas tabelas, nos casos e nos gráficos aparecem como "não informado".

## 4. Limites

| Item | Máximo |
|---|---|
| Afirmações | 120 (v1: 60) |
| Trecho de evidência | 600 caracteres |
| Perguntas do plano | 6, das quais até 3 de prioridade 1 |
| Seções · módulos no total · módulos por seção | 8 · 12 · 3 |
| Aberturas | 1, sempre na primeira seção |
| Mapa: regiões · nós · ligações | 6 · 24 · 40 |
| Jornada: passos · ligações · cenários | 20 · 40 · 5 |
| Simulação: condições · opções por condição · regras | 5 · 6 · 16 |
| Código por painel · aspectos | 40 linhas · 6 |
| Storyboard: quadros · elementos por quadro | 8 · 8 |
| Prévia de telas: telas · elementos · notas por tela · itens · linhas por elemento | 8 · 16 · 6 · 8 · 5 |
| Tabela: colunas · linhas | 8 · 30 |
| Casos | 30 |
| Gráfico: pontos | 12 |
| Ilustrações · correspondências por ilustração | 2 · 4 |

O esquema de cada etapa tem objeto na raiz, todos os campos obrigatórios (ausência é `null`), nenhum campo extra e até 10 níveis de objetos e listas. Campos escalares e palavras-chave de união (`anyOf`/`oneOf`) não contam como nível. Essa é a contagem do formato de saída estruturada usado pelo Codex. União usa `anyOf`, como na v1.

## 5. Regras de descarte

A conferência avalia cada módulo e registra o motivo no relatório.

| Motivo | Quando |
|---|---|
| `shape` | não segue o formato ou passa de um limite |
| `unknown_unit` | cita afirmação inexistente, ou elemento obrigatório sem afirmação |
| `no_question` | não responde a uma pergunta válida do plano |
| `no_learning` | é simulação, storyboard, mapa, jornada ou casos, e a pergunta não diz o que se aprende |
| `broken_link` | aponta para nó, passo, quadro, linha, painel ou opção inexistente |
| `unproven_number` | um valor de gráfico não está nas evidências das suas afirmações |
| `unsafe_scene` | a cena ou a finalidade viola a regra 7.4 |
| `too_many` | ilustração além da segunda |

- **Números:** comparados por valor, aceitando `1.234,5` e `1,234.5`. Somas e percentuais calculados pela IA não valem.
- **Pergunta inválida:** sem afirmação existente, sem `why` ou com representação desconhecida. Ela sai do plano com os módulos que dependem dela.
- **Seção sem módulo** some. **Composição sem módulo** é recusada (REQ-014).

## 6. Relatório v2

Mantém os campos da v1 (`requiredUnits`, `discardedUnits`, `missingRoles`, `uncovered`, `unread`, `locations`) e acrescenta:

```ts
type ReportV2 = ReportV1 & {
  uncoveredRules: { path: string; start: number; end: number }[];
  doubtfulForce: string[];
  discardedModules: { title: string; type: string; reason: string }[];
  unansweredQuestions: string[];
};
```

Na conversão da v1, as listas novas ficam vazias.

## 7. Conversão v1 → v2

| Bloco v1 | Módulo v2 |
|---|---|
| `text` | `text` |
| `table` | `table`, com `stateUnitId` nulo |
| `flow` | `journey` do tipo `process`, sem cenários |
| `simulation` | `simulation`, `match: "first"`, sem mapa, resultado padrão mantido |
| `comparison` | `comparison`, eixo `right_wrong` se houver veredito; senão `alternatives`; sem aspectos |
| `illustration` | `illustration`, sem correspondências, com a imagem já gerada |

`depth: "technical"` vira `detail`; os demais, `essential`. Nenhuma seção é abertura.

## 8. Cores de significado

Traço para linhas e bordas, tinta para texto, fundo para preenchimento. Contrastes calculados pela fórmula da WCAG sobre `raised`, `surface`, `ground` e o próprio fundo; a tabela mostra o menor.

| Significado | Claro: traço · tinta · fundo | Traço / tinta | Escuro: traço · tinta · fundo | Traço / tinta |
|---|---|---|---|---|
| Estrutura | `#2f7fc4` · `#1a5688` · `#e0edf8` | 3,56 / 6,46 | `#5fa8e6` · `#9ccbf5` · `#152c40` | 5,61 / 8,37 |
| Decisão | `#8a55c9` · `#643399` · `#efe6f9` | 4,11 / 7,01 | `#b48cf0` · `#d0b6fa` · `#2d2142` | 5,65 / 8,35 |
| Comportamento | `#138a9c` · `#0b5c69` · `#d8f0f3` | 3,44 / 6,43 | `#3fbfd1` · `#86dbe7` · `#0f3138` | 6,32 / 8,77 |
| Atenção | `#b3790f` · `#7a5104` · `#f8edd3` | 3,19 / 6,00 | `#e0a93a` · `#f2cb78` · `#352a12` | 6,64 / 9,11 |
| Restrição | `#d0504a` · `#a02f2a` · `#fbe4e2` | 3,51 / 5,89 | `#f07f78` · `#f9b0ab` · `#421f1d` | 5,54 / 8,18 |

Fonte usa os neutros atuais. Os tons podem ser ajustados na inspeção visual, desde que os mínimos de NFR-04 continuem valendo.
