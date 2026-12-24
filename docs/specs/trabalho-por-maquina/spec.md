# Spec: Um trabalho por máquina, com troca explícita

> **Status:** Em revisão · **Data:** 2026-12-24 · **Nível:** L3 spec-first (segue para spec-to-tasks) · **Origem:** Issue #60 (rota Tech Spec, complexidade Alta)
> **Contexto lido:** `packages/api/src`: `infra/terminal/machineIdentity.ts`, `infra/worktrees/`, `application/services/worktrees/`, `application/services/terminal/` (`sessionLauncher`, `terminalOpenGuard`, `sessionControlAuthorization`, `heartbeatStep`, `orphanRecovery`, `sessionResume`), `application/services/{plan-run,review,publication,manual-test,execution-review,agent-accounts}/`, `application/services/assigned-issues/workAuthorization.ts`, `infra/sessionWorkerComposition.ts`, esquemas `tasks/*`, `projectLocalCheckouts.ts` e `agentAccounts.ts`; `apps/web/src/features/issues/assigned-work/`.

## Resumo para revisão

- **O que muda:** cada trabalho passa a ter uma máquina dona, a que abriu a primeira sessão. As outras mostram tudo, mas não executam. "Trazer para esta máquina" muda a dona e prepara a worktree a partir da branch da issue no GitHub. O caminho do projeto passa a ser salvo por máquina.
- **Por quê:** com duas instâncias no mesmo banco, as duas podem executar a mesma issue com arquivos diferentes.
- **Decisões principais:** DEC-01 posse em tabela própria, conferida na mesma transação que cria a execução; DEC-02 trava na autorização das ações, não só na tela; DEC-03 a troca prepara o git antes e muda o banco numa transação única; DEC-04 a máquina que perdeu a posse para os próprios agentes; DEC-05 sinal de vida medido pelo relógio do banco.
- **Riscos principais:** troca forçada enquanto a dona está viva, mas sem rede (DEC-04 limita o dano); alguma ação sem a trava (inventário da seção 7 e V-02); máquinas com o mesmo nome (P-01).
- **Como vamos verificar:** duas instâncias simuladas contra o mesmo Postgres real, git real com remoto local e um e2e da troca até a sessão rodar na máquina nova.
- **Pendências:** nenhuma.

---

# Parte 1 — Produto

## 1. Contexto e problema

Uma pessoa quer usar o Flow Dev em duas máquinas, uma instância em cada, com o mesmo banco. O banco compartilha trabalhos, etapas, planos, conversas e versões dos documentos. Código, documentos em arquivo e worktrees ficam no disco de cada máquina e só passam de uma para outra por git.

Hoje:
- nada define qual máquina responde por um trabalho;
- configurar a pasta do projeto em uma máquina sobrescreve a da outra;
- se a branch da issue não existe na máquina, a worktree nasce do commit atual do clone, mesmo que a branch esteja no GitHub, e o agente começa sem o trabalho já feito.

**Termos:** *dona* é a máquina responsável pelo trabalho. *Sem sinal* é a máquina cujo serviço de sessões não se manifesta há 2 minutos ou mais. *Sessão aberta* é a que ainda não terminou; *interrompida* é a sessão aberta que não tem mais agente rodando.

## 2. Usuários e papéis

- **Pessoa operadora do trabalho:** executa na dona e pode trazer o trabalho para outra máquina.
- **Membro que só lê:** vê em qual máquina o trabalho está, sem poder trazê-lo.

## 3. Objetivos

- **G1:** só uma máquina por vez executa um trabalho.
- **G2:** a pessoa continua o trabalho em outra máquina a partir do que foi enviado ao GitHub, mesmo com a anterior desligada.
- **G3:** cada máquina tem a própria configuração de pastas.
- **G4:** quem usa uma máquina só não precisa aprender nada novo.

## 4. Fora de escopo

- **Hospedar ou migrar o banco:** definido na Issue.
- **Levar arquivos sem commit, anexos ou logins do Claude e do Codex:** só o git leva arquivos; a tela avisa antes.
- **Transferir uma sessão em andamento:** a conversa do agente mora no disco da máquina.
- **Commit ou push automático na troca:** decisão da pessoa.
- **Bot do Telegram rodando em duas máquinas:** definido na Issue.

## 5. Histórias de usuário

### US-01 — Só a dona executa (P1)
Como pessoa operadora, quero que só uma máquina execute cada trabalho, para não misturar arquivos diferentes na mesma issue.
- **Teste independente:** iniciar um trabalho em A e tentar cada ação em B.
- **Cenários de aceite:**
  1. **Dado** o trabalho #42 sem dona, **quando** Ana abre a primeira sessão na máquina `casa`, **então** `casa` passa a ser a dona e a tela dela não muda.
  2. **Dado** o trabalho #42 em `casa`, **quando** Ana o abre em `notebook`, **então** vê etapas, conversas e documentos, com o aviso "Este trabalho está na máquina casa." e as ações bloqueadas.
  3. **Dado** o cenário 2, **quando** `notebook` chama direto a operação de iniciar sessão, plano, revisão, QA, Regressão ou publicação, **então** ela é recusada com o nome `casa` e nada é criado.
  4. **Dado** o trabalho #43 sem dona, **quando** `casa` e `notebook` iniciam uma sessão ao mesmo tempo, **então** uma consegue e a outra recebe a recusa com o nome da vencedora.

### US-02 — Trazer o trabalho para esta máquina (P1)
Como pessoa operadora, quero trazer um trabalho para a máquina em que estou, para continuar de onde o GitHub está.
- **Teste independente:** enviar commits em A, trazer para B e conferir os commits na worktree de B.
- **Cenários de aceite:**
  1. **Dado** o #42 em `casa`, sem sessão aberta e com 3 commits enviados, **quando** Ana confirma "Trazer para esta máquina" em `notebook`, **então** a worktree de `notebook` contém os 3 commits, `notebook` executa e `casa` fica bloqueada.
  2. **Dado** uma sessão aberta em `casa`, com sinal, **quando** Ana tenta trazer, **então** a troca é recusada com "Há uma sessão aberta em casa. Encerre-a antes de trazer o trabalho."
  3. **Dado** que Ana abre a confirmação, **então** lê, antes de confirmar, que alterações sem commit ou sem push em `casa` não serão trazidas.
  4. **Dado** que o GitHub não responde, **quando** Ana confirma, **então** a troca é recusada com o motivo, `casa` continua dona e nenhuma branch é criada.

### US-03 — Trazer com a dona desligada (P1)
Como pessoa operadora, quero trazer o trabalho quando a outra máquina caiu, para não ficar presa a ela.
- **Teste independente:** deixar uma sessão aberta numa máquina sem sinal e trazer o trabalho.
- **Cenários de aceite:**
  1. **Dado** o #42 com sessão aberta em `casa`, sem sinal há 5 min, **quando** Ana confirma a troca com o aviso extra, **então** a sessão é encerrada com a nota da troca e `notebook` vira a dona.
  2. **Dado** `casa` sem sinal há 1 min e com sessão aberta, **quando** Ana tenta trazer, **então** a troca é recusada e a tela diz que ela será liberada depois de 2 min sem sinal.
  3. **Dado** o cenário 1, **quando** `casa` volta com o agente ainda rodando, **então** ela para esse agente e não altera mais o trabalho.
  4. **Dado** que a branch da issue nunca foi enviada, **quando** Ana tenta trazer, **então** a tela informa isso e só prossegue com uma segunda confirmação.

### US-04 — Pasta do projeto por máquina (P1)
Como pessoa que usa duas máquinas, quero configurar a pasta do projeto em cada uma, para uma não desfazer a outra.
- **Teste independente:** salvar caminhos diferentes em A e B e reler os dois.
- **Cenários de aceite:**
  1. **Dado** `/home/ana/shop` salvo em `casa`, **quando** Ana salva `/work/shop` em `notebook`, **então** `casa` continua com `/home/ana/shop`.
  2. **Dado** `notebook` sem pasta configurada, **quando** Ana tenta trazer o #42, **então** a troca é recusada com um atalho para configurar a pasta.

### US-05 — Começar da branch que está no GitHub (P2)
Como pessoa operadora, quero que uma worktree nova parta da branch da issue quando ela já existe no GitHub, para o agente não recomeçar do zero.
- **Teste independente:** abrir sessão com a branch só no remoto.
- **Cenários de aceite:**
  1. **Dado** `flow/issue-42` só no GitHub, **quando** Ana abre uma sessão com worktree, **então** a worktree contém os commits dessa branch.
  2. **Dado** o GitHub fora do ar e a branch ausente na máquina, **quando** Ana abre o diálogo da sessão, **então** lê que não foi possível consultar o GitHub e só inicia se marcar que aceita criar a branch a partir do commit atual.

## 6. Requisitos funcionais

**Posse (US-01)**
- **REQ-001** (US-01): QUANDO uma máquina iniciar uma execução de um trabalho sem dona, o sistema DEVE torná-la a dona.
- **REQ-002** (US-01): SE duas máquinas iniciarem ao mesmo tempo um trabalho sem dona, ENTÃO o sistema DEVE aceitar só uma e recusar a outra.
- **REQ-003** (US-01): SE a tentativa que assumiu a posse falhar antes de criar uma sessão ou outra execução, ENTÃO o sistema DEVE deixar o trabalho de novo sem dona.
- **REQ-004** (US-01): ENQUANTO um trabalho tiver dona, o sistema DEVE recusar, vindas de outra máquina, as ações bloqueadas da seção 7, com o nome da dona.
- **REQ-005** (US-01): O sistema DEVE permitir a leitura do trabalho em qualquer máquina.
- **REQ-006** (US-01): ENQUANTO a tela estiver numa máquina que não é a dona, o sistema DEVE mostrar o aviso com o nome da dona e, para a pessoa operadora, a ação "Trazer para esta máquina".
- **REQ-007** (US-01): ENQUANTO houver sessão aberta na dona, o sistema DEVE permitir que a pessoa operadora a interrompa ou encerre a partir de outra máquina.
- **REQ-008** (US-01): QUANDO a pessoa responder a uma pergunta pelo Telegram, o sistema DEVE aceitar a resposta, qualquer que seja a máquina do bot.

**Troca (US-02, US-03)**
- **REQ-009** (US-02): SE houver sessão aberta não interrompida ou processo automático em andamento na dona, e ela tiver sinal, ENTÃO o sistema DEVE recusar a troca dizendo o que está em andamento.
- **REQ-010** (US-03): ENQUANTO a dona estiver sem sinal e houver algo em andamento nela, o sistema DEVE permitir a troca forçada, com um aviso extra e uma confirmação própria. Sem nada em andamento, vale a confirmação comum.
- **REQ-011** (US-02): QUANDO a pessoa abrir a troca, o sistema DEVE mostrar, antes de confirmar, os avisos da seção 7.
- **REQ-012** (US-02): QUANDO a troca for confirmada, o sistema DEVE buscar a branch da issue no GitHub e preparar a worktree conforme a tabela da seção 7.
- **REQ-013** (US-02): SE a busca no GitHub falhar, ENTÃO o sistema DEVE recusar a troca com o motivo, sem mudar a dona nem criar branch.
- **REQ-014** (US-03): SE a branch não existir no GitHub, ENTÃO o sistema DEVE informar isso e só trazer com uma segunda confirmação, usando a branch da máquina, se houver, ou criando uma a partir do commit atual do clone.
- **REQ-015** (US-02): SE a branch da máquina divergir da do GitHub, ENTÃO o sistema DEVE recusar a troca, mostrar a pasta e não alterar nenhum arquivo.
- **REQ-016** (US-02): QUANDO a troca terminar, o sistema DEVE permitir que a nova dona continue as etapas paradas (plano pausado, ciclo com ressalvas ou falha, publicação bloqueada) sem refazer o que já foi concluído.
- **REQ-017** (US-02, US-03): QUANDO a troca terminar, o sistema DEVE encerrar as sessões abertas que restarem da dona anterior, com a nota "O trabalho foi trazido para <máquina>. Esta sessão foi encerrada."
- **REQ-018** (US-03): QUANDO uma troca forçada ocorrer com processo automático em andamento, o sistema DEVE parar esse processo num estado que a pessoa possa retomar na nova dona, com o motivo "O trabalho foi trazido para <máquina>."
- **REQ-019** (US-03): QUANDO uma máquina que perdeu a posse voltar, o sistema DEVE parar os agentes dela nesse trabalho e ignorar documentos e resultados que ela tentar gravar.
- **REQ-020** (US-02): SE o trabalho usar "Sem worktree", ENTÃO a troca DEVE passá-lo para "Com worktree", sem mexer na branch nem nos arquivos do clone de destino.
- **REQ-021** (US-02): QUANDO a troca terminar, o sistema DEVE voltar ao login padrão os provedores cuja conta escolhida pertence a outra máquina.
- **REQ-022** (US-02): SE a dona mudar enquanto a confirmação estiver aberta, ENTÃO o sistema DEVE recusar a troca e mostrar a dona atual.

**Pasta por máquina (US-04)**
- **REQ-023** (US-04): O sistema DEVE guardar a pasta de cada projeto por pessoa e por máquina.
- **REQ-024** (US-04): SE a máquina não tiver pasta válida para o projeto, ENTÃO o sistema DEVE recusar a troca com um atalho para configurá-la.

**Abertura comum de sessão (US-05)**
- **REQ-025** (US-05): SE a branch da issue não existir na máquina ao preparar a worktree, ENTÃO o sistema DEVE procurá-la no GitHub e, se existir, partir dela.
- **REQ-026** (US-05): SE a branch não existir na máquina nem no GitHub, ENTÃO o sistema DEVE criá-la a partir do commit atual do clone, como hoje.
- **REQ-027** (US-05): SE a consulta ao GitHub falhar na abertura feita pela pessoa, ENTÃO o sistema DEVE avisar e só criar a partir do commit atual com o aceite dela; a caixa de aceite também DEVE aparecer depois de a abertura ser recusada. Numa abertura automática, DEVE falhar com o motivo.

**Dados existentes**
- **REQ-028** (US-01): QUANDO a atualização for aplicada, o sistema DEVE definir como dona de cada trabalho existente a máquina da última sessão aberta com sucesso; sem sessão com máquina registrada, o trabalho fica sem dona.
- **REQ-029** (US-04): QUANDO a atualização for aplicada, o sistema DEVE manter válidas as pastas já configuradas na máquina que as usava.

## 7. Regras de negócio

**Invariantes:** um trabalho tem no máximo uma dona; só a troca muda uma dona existente; encerrar sessões não libera a posse.

**Ações fora da dona**

| Ação | Fora da dona |
|---|---|
| Ver etapas, conversas, documentos, relatórios e consumo | Permitida |
| Interromper ou encerrar sessão aberta | Permitida à operadora |
| Trazer para esta máquina | Permitida à operadora |
| Iniciar sessão, enviar mensagem, anexar arquivo, responder pergunta ou permissão, decidir troca de rota, critérios ou revisão da execução | Bloqueada |
| Iniciar, pausar ou continuar o plano; salvar o plano | Bloqueada |
| Iniciar Revisão, QA e Regressão e agir nos ciclos | Bloqueada |
| Gerar o guia de teste manual ou abrir o projeto para testar | Bloqueada |
| Publicar; escolher ou remover worktree | Bloqueada |
| Replanejar; escolher conta de IA; ligar a troca automática de conta | Bloqueada |

**Em andamento (REQ-009):** sessão abrindo, rodando, perguntando, parada à espera da pessoa ou sem confirmação; sessão interrompida com mensagem ainda na fila; plano rodando; ciclo revisando, corrigindo ou com ação pendente; publicação em curso; guia na fila ou sendo gerado.

**Branch na máquina de destino (REQ-012)**

| Situação na máquina | Resultado |
|---|---|
| Sem branch | Cria a worktree a partir da branch do GitHub |
| Branch atrasada e pasta limpa, ou sem pasta | Avança até a do GitHub |
| Já contém tudo que está no GitHub | Mantém como está, inclusive mudanças sem commit |
| Atrasada e com mudanças sem commit | Recusa e mostra a pasta |
| Divergente | Recusa e mostra a pasta |
| Branch em uso em outra pasta, pasta ocupada por outra coisa ou em outra branch | Recusa e mostra a pasta |

**Avisos na confirmação (REQ-011):** sempre, "Alterações sem commit ou sem push em <dona> não serão trazidas."; se houver sessão interrompida, que ela será encerrada; se for sem worktree, que passará a usar worktree; se houver conta de outra máquina, que voltará ao login padrão; se for forçada, "<dona> está sem sinal desde <horário>. Se ela ainda estiver ligada e sem rede, o agente pode continuar alterando arquivos lá até reconectar."

**Nome da máquina:** o nome do computador; se as duas tiverem o mesmo nome, acrescenta o usuário do sistema, como `casa (ana)`.

## 8. Casos de borda e erros

| ID | Situação | Comportamento esperado | Ref. |
|---|---|---|---|
| B-01 | Dois cliques, ou nova tentativa depois de a troca já ter concluído nesta máquina | Responde sucesso, sem repetir efeitos | REQ-022 |
| B-02 | Duas máquinas trazem o mesmo trabalho ao mesmo tempo | Uma consegue; a outra vê a dona nova | REQ-022 |
| B-03 | Uma sessão abre na dona entre a conferência e a troca | A troca é recusada como em REQ-009; a worktree já preparada fica no disco e é reaproveitada | REQ-009 |
| B-04 | Trabalho encerrado (worktree removida depois do PR) | Não oferece a troca | REQ-006 |
| B-05 | O trabalho volta para uma máquina que já o teve | Segue a tabela da branch; pasta atrasada e limpa é atualizada | REQ-012 |
| B-06 | Item do plano cuja sessão foi encerrada pela troca | Aparece encerrado, com tarefas em aberto, e pode ser aberto de novo na nova dona | REQ-016 |
| B-07 | A Regressão foi aprovada na dona anterior com código que não foi enviado | A nova dona vê "código mudou" e precisa refazer a Regressão, como hoje | REQ-016 |
| B-08 | Documento gravado no banco, mas não enviado ao GitHub | Continua visível na tela; a worktree nova não o tem, conforme o aviso da troca | REQ-011 |
| B-09 | As duas máquinas usam o mesmo caminho de pasta e uma tem sessão aberta | A pasta só conta como ocupada pelas sessões da própria máquina | REQ-023 |
| B-10 | A página da dona anterior estava aberta durante a troca | Uma ação é recusada na hora; a tela mostra o bloqueio na próxima atualização automática | REQ-004 |
| B-11 | A dona nunca enviou sinal de vida | Conta como sem sinal | REQ-010 |
| B-12 | Encerrar pela outra tela com a dona sem sinal | A tela explica que a dona não responde e aponta para a troca | REQ-007 |

## 9. Comportamento que não muda

- QUANDO o trabalho for executado na dona, o sistema DEVE CONTINUAR A mostrar os mesmos fluxos, textos e ações de hoje, sem aviso de máquina.
- QUANDO a branch da issue já existir na máquina, o sistema DEVE CONTINUAR A abrir sessões sem consultar a rede.
- QUANDO o serviço de sessões reiniciar na dona, o sistema DEVE CONTINUAR A marcar as sessões como interrompidas e permitir continuá-las.
- QUANDO um trabalho ainda não tiver dona, o sistema DEVE CONTINUAR A permitir planejamento e escolha de worktree em qualquer máquina.
- QUANDO a pessoa excluir uma issue ou mexer nas notificações, o sistema DEVE CONTINUAR A funcionar em qualquer máquina.

## 10. Requisitos não funcionais

- **NFR-01** (integridade): a posse é conferida no servidor, na mesma transação que cria a execução; esconder o botão não conta como proteção.
- **NFR-02** (tempo): a consulta da branch desiste em 10 s e a busca dos commits em 60 s; passado o limite, vale REQ-013 ou REQ-027.
- **NFR-03** (privacidade): mensagens e logs de falha do git nunca incluem a URL do remoto, que pode conter credencial; o motivo é um de: sem rede, sem permissão, tempo esgotado ou falha do git.
- **NFR-04** (acessibilidade): aviso e diálogo navegáveis por teclado, com foco visível e bloqueios descritos em texto.

## 11. Premissas e dependências

- **P-01:** as máquinas têm nomes diferentes. Duas com o mesmo nome de computador e usuário seriam vistas como uma só; renomear o computador faz dele outra máquina, e o trabalho precisa ser trazido.
- **P-02:** planejamento, edição do plano e contas também ficam bloqueados fora da dona. A Issue não os cita; foram incluídos para a tela ser uma leitura coerente e para a outra máquina não mudar o que a dona executa.
- **P-03:** as duas instâncias usam a mesma versão do Flow Dev depois da atualização (seção 20).
- **P-04:** o acesso ao GitHub pelo git já funciona em cada máquina, como na publicação.
- **P-05:** a branch de origem da issue fica só no git da máquina antiga. Depois da troca, a publicação sugere como base do PR a branch padrão do GitHub, editável no formulário.

---

# Parte 2 — Técnica

## 12. Visão geral da solução

A posse mora em `task_machines`, uma linha por trabalho, com o `host_id` que já existe em sessões, planos, ciclos, publicações e guias. Ela é conferida em dois pontos: na autorização de cada ação (recusa cedo, com o nome da dona) e dentro da transação que cria a execução (garantia contra corrida).

A troca tem duas fases. A primeira prepara o git na máquina de destino, sem tocar no banco. A segunda, numa transação, trava a linha da posse, confere de novo os bloqueios, encerra ou pausa o que restou, passa as etapas para o novo `host_id` e muda a dona. O worker já filtra tudo por `host_id`; por isso a nova dona assume sem mudança nos passos, e a antiga deixa de encontrar trabalho.

## 13. Componentes e responsabilidades

Caminhos relativos a `packages/api/src`, salvo indicação.

| Componente | Responsabilidade | Local | |
|---|---|---|---|
| `WorkMachineDao` | Assumir, conferir, liberar e transferir a posse | `application/database/dao/`, `infra/database/dao/machines/` | Novo |
| `claimOrCheckMachine` | Assume ou confere a posse dentro de uma transação existente | `infra/database/dao/machines/` | Novo |
| `MachineBoundAuthorization` | `requireOperate` seguido da conferência da posse | `application/services/machines/` | Novo |
| `WorkTransferService` | Prévia e execução da troca | `application/services/machines/` | Novo |
| `WorkMachineController` e router `tasks.machine` | Transporte | `controllers/`, `routers/machine.ts` | Novo |
| `RemoteBranchReader` | Consultar, buscar e comparar a branch remota | `application/worktrees/`, `infra/worktrees/` | Novo |
| `GitWorktreeManager`, `SessionFolderService` | Criar a partir da branch remota (REQ-025 a 027) | `infra/worktrees/`, `application/services/worktrees/` | Alterado |
| `OwnershipFenceStep` | Parar agentes de sessões finais ou de trabalho de outra dona; roda logo após o sinal de vida | `application/services/terminal/` | Novo |
| DAOs de sessão, sucessão, plano, ciclo, publicação e guia | Chamar `claimOrCheckMachine` ao inserir | `infra/database/dao/` | Alterado |
| `DrizzleArtifactCaptureDao` | Não capturar quando a sessão é de máquina que não é a dona | `infra/database/dao/artifacts/` | Alterado |
| `DrizzleManualTestTriggerDao` | Só considerar trabalhos cuja dona é a máquina do worker | `infra/database/dao/` | Alterado |
| `LocalCheckoutDao` e consumidores | Chave com `hostId`; `hasActiveSessionAtPath` filtra por máquina (B-09) | `infra/database/dao/projects/`, composições | Alterado |
| `AssignedWorkReader.byTask` | Incluir `machine` na visão do trabalho | `application/services/assigned-issues/` | Alterado |
| Aviso, diálogo de troca e modo só leitura | `WorkMachineNotice`, `WorkTransferDialog`; `operate` falso fora da dona | `apps/web/src/features/issues/assigned-work/` | Novo/Alterado |

As composições que chamam `machineIdentity()` direto (`qaComposition`, `regressionComposition`, `publicationComposition`, `routeSwitchChoiceComposition`, `planComposition`) passam a aceitar `hostId` por parâmetro, como `reviewComposition` e `planRunComposition`, para os testes simularem duas máquinas.

## 14. Modelo de dados

Migration `0075_work_machines.sql`, com rollback.

**`task_machines`** (nova): `task_id` uuid PK → `tasks` (cascade); `host_id` text not null; `version` integer not null default 1; `assigned_by` uuid → `users` (set null), nulo no preenchimento inicial; `assigned_at` timestamptz not null default now(). Índice em `host_id`.

**`project_local_checkouts`** (alterada): coluna `host_id` text not null; PK passa a ser (`user_id`, `project_id`, `host_id`).

**`terminal_session_hosts`** (alterada): `last_seen_at` timestamptz nulo, gravado com `now()` do banco a cada sinal (DEC-05).

**Preenchimento**
- Posse: `host_id` da sessão mais recente por `opened_at`, com `host_id` não nulo e sem `launch_failed_at`.
- Pastas: `host_id` da última sessão da pessoa no projeto; na falta, a máquina com o sinal mais recente; na falta das duas, `''`. Uma linha com `''` é adotada pela primeira máquina que a ler e validar a pasta, com um `UPDATE` condicionado a `host_id = ''`.

**Rollback:** mantém, por pessoa e projeto, a pasta com `updated_at` mais recente, restaura a PK antiga e remove a tabela e as colunas novas.

## 15. Interfaces e contratos

```ts
type MachineView = { state: "none" | "here" | "other"; name: string | null; version: number; transferable: boolean };

type TransferPreview = {
  owner: { name: string; online: boolean; lastSeenAt: string | null };
  destination: { name: string; checkoutReady: boolean };
  blockers: { kind: "session" | "plan" | "cycle" | "publication" | "guide"; label: string }[];
  forceable: boolean;
  branch: { name: string; remote: "found" | "missing" | "unavailable"; reason: string | null; localExists: boolean };
  notices: ("interrupted_sessions" | "switches_to_worktree" | "accounts_reset")[];
  version: number;
};

type TransferInput = { projectId: string; taskId: string; version: number; force: boolean; withoutRemote: boolean };
```

- `assignedIssues.byTask` ganha `machine: MachineView`.
- `tasks.machine.preview` (query) → `TransferPreview`; `tasks.machine.transfer` (mutation) → `MachineView`. As duas exigem a operadora, sem exigir a posse.
- `tasks.terminal.open` ganha `acceptHeadBase: boolean` (padrão `false`), o aceite de REQ-027. O estado da worktree no preflight ganha `from_remote` e `remote_unavailable`.
- A linha do tempo da sessão troca `canControl` por `control: "full" | "stop_only" | "none"`.

| Motivo (`TaskError`) | Código | Quando |
|---|---|---|
| `work_on_other_machine` | PRECONDITION_FAILED | Ação bloqueada; `fieldErrors.machine` traz o nome |
| `machine_transfer_active` | CONFLICT | REQ-009 |
| `machine_changed` | CONFLICT | REQ-022 |
| `machine_branch_missing` | PRECONDITION_FAILED | REQ-014 sem `withoutRemote` |
| `machine_remote_unavailable` | PRECONDITION_FAILED | REQ-013, REQ-027 |
| `machine_branch_diverged` | PRECONDITION_FAILED | REQ-015 e pasta atrasada com mudanças |

`checkout_missing`, `checkout_invalid`, `worktree_branch_busy`, `worktree_folder_conflict` e `work_closed` são reaproveitados.

## 16. Fluxos principais

**Iniciar execução**
1. `MachineBoundAuthorization` confere a operadora e recusa se a dona for outra.
2. Se não houver dona, assume a posse antes de preparar a pasta, para a perdedora não deixar worktree no disco.
3. O DAO insere a execução na transação que chama `claimOrCheckMachine`: `INSERT … ON CONFLICT DO NOTHING`, depois leitura da linha com `FOR SHARE`; se o `host_id` for outro, desfaz e recusa.
4. Se algo falhar antes da inserção, a posse é liberada só se for desta máquina e o trabalho não tiver sessão, plano iniciado, ciclo, publicação ou guia.

**Troca**
1. Confere operadora, trabalho aberto, `version`, pasta configurada e bloqueios. Se a dona já for esta máquina, responde sucesso.
2. Identifica o remoto cuja URL corresponde ao repositório do projeto, sem supor `origin`. Consulta a branch e, se existir, busca só ela para a referência remota.
3. Aplica a tabela da seção 7: cria com acompanhamento da remota, avança com `--ff-only` ou recusa. Nunca usa `reset`, `--force` nem `stash`. Copia os `.env` como hoje.
4. Na transação, trava `task_machines` com `FOR UPDATE`, confere `version`, recalcula o sinal da dona e os bloqueios e, na ordem:
   - encerra as sessões abertas (`end_reason = 'machine_transfer'`, `ended_at = last_signal_at`), cancela perguntas pendentes e grava a nota;
   - na forçada, para os processos: plano → `paused` por quem iniciou a troca; ciclo em execução → `failed` com `stepStartedAt` atualizado e sem ação pendente; uma ação pendente em ciclo com ressalvas é limpa sem mudar o estado; publicação → `blocked`; guia → `failed`;
   - grava o novo `host_id` no plano, no último ciclo de cada tipo e na publicação mais recente, incrementando `revision`; nos ciclos, também limpa as referências às sessões e incrementa `attempt`;
   - ajusta o modo para worktree e apaga as escolhas de conta de outra máquina;
   - grava a nova dona e incrementa `version`.

`ended_at` usa o último sinal para a sessão encerrada pela troca não parecer trabalho recém-concluído e disparar o guia de teste manual.

**Máquina antiga que volta:** o `OwnershipFenceStep` consulta as sessões que ela mantém em memória. Se a sessão terminou ou o trabalho tem outra dona, abandona o agente e cancela os pedidos em memória. Gravações de ciclo, plano e publicação já falham pela `revision` incrementada.

## 17. Decisões técnicas

### DEC-01 — Posse em tabela própria, conferida na transação
- **Decisão:** `task_machines` com `claimOrCheckMachine` em todo ponto que insere execução. A linha da posse é sempre a primeira travada, para não haver impasse entre transações.
- **Alternativas:** deduzir a dona da última sessão (não resolve a corrida e muda sozinha); coluna em `tasks` (disputa a linha com planejamento e publicação de issue); trava consultiva do Postgres (some com a conexão e não registra a dona).
- **Consequências:** seis pontos de inserção precisam da chamada: sessão, sucessão de conta, plano, ciclo, publicação e guia. V-02 os percorre.

### DEC-02 — Trava como autorização composta
- **Decisão:** `MachineBoundAuthorization` tem a mesma forma de `requireOperate` e é injetada nas composições das ações bloqueadas. Interromper, encerrar, Telegram e troca recebem a autorização atual.
- **Alternativas:** pôr a regra dentro de `WorkAuthorization` (quebraria leitura, Telegram e o worker de planejamento, que a usam); middleware tRPC (não cobre rotas HTTP de anexos nem o worker).
- **Consequências:** cada composição declara de que lado está; o erro é `TaskError`, já traduzido para tRPC.

### DEC-03 — Git antes, banco depois
- **Decisão:** preparar a worktree fora da transação e só então mudar a dona.
- **Alternativas:** mudar a dona antes (uma falha do git deixaria a dona sem arquivos); manter a transação aberta durante a busca (seguraria travas por até 60 s).
- **Consequências:** uma recusa tardia pode deixar a worktree pronta no destino; ela é idêntica à do GitHub e será reaproveitada.

### DEC-04 — Contenção na máquina antiga
- **Decisão:** a troca forçada não depende da máquina antiga; ela se contém ao reconectar, e o banco rejeita o que ela gravar.
- **Alternativas:** exigir confirmação da antiga (impede o caso da máquina quebrada); o worker matar agentes ao perder o banco (derrubaria sessões de quem usa uma máquina só em qualquer oscilação).
- **Consequências:** entre a queda da rede e a volta, o agente antigo ainda altera arquivos no disco dele e pode fazer push. O aviso da troca forçada diz isso.

### DEC-05 — Sinal medido pelo relógio do banco
- **Decisão:** gravar `last_seen_at` com `now()` do banco e calcular a idade em SQL, com `coalesce(last_seen_at, heartbeat_at)`: o `heartbeat_at`, que vem do relógio da máquina, só vale enquanto ela não mandou sinal depois da atualização. O limite é 120 s.
- **Alternativas:** comparar `heartbeat_at` com o relógio local (relógios diferentes fariam uma dona ativa parecer desligada).
- **Consequências:** o teste atual de serviço ativo na própria máquina (15 s) não muda.

### DEC-06 — Consulta remota só quando a branch falta
- **Decisão:** a consulta ao GitHub na abertura comum só ocorre se a branch não existir na máquina.
- **Alternativas:** consultar sempre e avisar de atraso (rede em toda abertura, sem pedido na Issue).
- **Consequências:** uma branch local atrasada não é detectada fora da troca.

## 18. Segurança, privacidade e permissões

A troca exige a operadora no servidor. `task_machines` só é alterada por `WorkMachineDao`. O nome da máquina é visível a quem já lê o trabalho; o usuário do sistema só aparece no caso de nomes iguais. O nome da branch vem do número da issue, e os argumentos vão ao git sem shell, como em `gitCommands.ts`.

## 19. Observabilidade

Logs estruturados: `work_machine.claimed`, `work_machine.refused` (ação, dona), `work_machine.transferred` (origem, destino, forçada, sem remoto, sessões encerradas), `work_machine.transfer_refused` (motivo) e `work_machine.fenced` (sessão parada na antiga). Sem URL de remoto.

## 20. Migração, rollout e reversão

1. Encerrar as sessões e parar as duas instâncias.
2. Aplicar a migration uma vez, a partir de uma delas.
3. Atualizar e iniciar as duas.

Uma instância antiga não conhece a trava e falha ao salvar pastas, por causa da nova chave; por isso não é suportado misturar versões. Na reversão, parar as duas, aplicar o rollback e voltar a versão: a posse se perde e só a pasta mais recente de cada projeto é mantida.

## 21. Riscos técnicos

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Ação de execução sem a trava | Média | Alto | Tabela da seção 7, segunda barreira no DAO, V-02 por ação |
| Dona viva e sem rede durante troca forçada | Baixa | Alto | Limite de 2 min, aviso, DEC-04 |
| Etapa presa ao `host_id` antigo | Média | Médio | Atualização na mesma transação, V-06 |
| Código que usa a pasta gravada em sessão de outra máquina | Média | Médio | Montar o caminho pela pasta desta máquina; V-06 roda as máquinas com pastas diferentes |
| Pasta atribuída à máquina errada na migration | Baixa | Baixo | A validação atual acusa a pasta e a pessoa a configura de novo |

---

# Parte 3 — Verificação

## 22. Estratégia de testes

- **Ferramentas:** Vitest e a suíte de integração em `packages/api`, Testing Library e Playwright em `apps/web`.
- **Duas máquinas:** duas composições com `hostId` e pastas diferentes sobre o mesmo Postgres de teste.
- **Real:** Postgres, transações e git. O GitHub é um repositório bare local ligado por `url.<bare>.insteadOf`, para a URL continuar correspondendo ao projeto.
- **Dublês:** runtimes dos agentes (roteirizados), autorização do GitHub (falso existente) e relógio. A idade do sinal é controlada pelos valores gravados no banco.
- **Concorrência:** sincronizada por transações abertas em conexões separadas, nunca por espera fixa.
- **Jornada e2e única:** trazer um trabalho e iniciar uma sessão na worktree resultante.
- **Sem prova automática:** duas máquinas físicas com o mesmo banco, credenciais reais do GitHub e queda real de rede com um agente verdadeiro rodando.

## 23. Matriz de verificação

| ID | Cobre | Falha que detecta | Fronteira real | Casos (resumo) |
|---|---|---|---|---|
| V-01 | US-01 (1, 4), REQ-001–003, NFR-01 | duas donas; posse presa após falha | DAO + Postgres, duas conexões | primeira sessão assume; corrida tem uma vencedora e uma sessão; falha antes da sessão libera; falha com sessão existente não libera |
| V-02 | US-01 (3), REQ-004, B-10, seção 7 | ação esquecida sem trava | routers e rota de anexos + Postgres, duas máquinas | cada ação bloqueada recusa com `work_on_other_machine` e o nome, sem criar linha; os seis pontos de inserção recusam mesmo sem a autorização |
| V-03 | REQ-005, REQ-007, REQ-008, B-12 | leitura quebrada; Telegram recusado | routers + Postgres; cliente do Telegram falso | B lê trabalho, linha do tempo e documentos; B interrompe e encerra sessão de A; resposta do Telegram aceita com bot em B |
| V-04 | US-02 (1, 4), REQ-012–015, REQ-020, B-05, NFR-02, NFR-03 | recomeçar do HEAD; perder arquivo local; vazar URL | git real com bare local | cada linha da tabela da branch; remoto com nome diferente de `origin`; ausente sem e com confirmação; falha e tempo esgotado sem criar branch nem expor credencial; clone de destino intacto |
| V-05 | US-02 (2), US-03 (1, 2), REQ-009, REQ-010, REQ-022, B-01–B-04, B-11, DEC-05 | trocar com agente ativo; dona ativa tida como morta | serviço + Postgres | recusa para cada item de "em andamento"; sinal a 119 s recusa e a 120 s libera; relógio da dona adiantado ou atrasado; versão antiga; duas trocas; repetição; sessão aberta entre fases; trabalho encerrado |
| V-06 | REQ-016–018, REQ-021, B-06, B-07 | etapa presa na antiga; guia disparado à toa | serviço + worker de B + Postgres, runtime roteirizado | plano pausado continua em B; ciclo com falha refeito em B; publicação bloqueada refeita; forçada para cada processo; contas voltam ao padrão; nenhum guia criado pela troca |
| V-07 | US-03 (3), REQ-019 | agente antigo segue vivo ou sobrescreve documento | worker de A + Postgres, runtime roteirizado | A volta com agente vivo e o abandona; captura de A não cria versão; transição atrasada de A não altera ciclo, plano nem publicação |
| V-08 | US-04, REQ-023, REQ-024, B-09 | uma máquina sobrescreve a outra | serviço + Postgres | salvar e remover em B preserva A; troca sem pasta recusada; sessão de A no mesmo caminho não ocupa a pasta de B |
| V-09 | US-05, REQ-025–027, seção 9 | nascer do HEAD com a branch no remoto; exigir rede sem necessidade | serviço + git real | só no remoto; em nenhum; falha sem e com aceite; abertura automática falha com motivo; branch local não consulta a rede |
| V-10 | REQ-028, REQ-029 | trabalho com dona errada; pasta perdida | migrations no Postgres real | última sessão válida; só falhas; sem sessão; pasta pela sessão, pelo sinal e adotada; rollback com duas pastas |
| V-11 | US-01 (2), US-02 (3), US-03 (4), REQ-006, REQ-011, B-08, NFR-04 | aviso ausente; confirmação sem os riscos | componentes com Testing Library, cliente tRPC falso | aviso com nome; leitor sem botão; avisos por situação; segunda confirmação; confirmação da forçada; dona e sem dona não mostram aviso; teclado |
| V-12 | US-01, US-02 ponta a ponta | partes não conectadas | UI + API + worker + Postgres + git local | trabalho de outra máquina bloqueado; trazer; iniciar sessão; arquivo do commit enviado presente na worktree |

## 24. Definição de pronto

- Todos os REQ com teste passando, conforme a matriz.
- Durante o trabalho: testes dos arquivos alterados com `pnpm --dir packages/api exec vitest run <arquivo>` e `pnpm --dir apps/web exec vitest run <arquivo>`, o e2e de V-12, e `typecheck` e `lint` dos pacotes alterados.
- Depois da migration: `pnpm --dir apps/web e2e:prepare` antes do Playwright.
- Na Regressão: `pnpm --dir packages/api test`, `pnpm --dir packages/api test:integration`, `pnpm --dir apps/web test` e `pnpm --dir apps/web test:e2e`.
- `packages/api/drizzle/MIGRATION.md` descreve a 0075 e a ordem da seção 20.
- Spec atualizada com o que mudar na implementação.

---

## Questões em aberto

Nenhuma. Respondidas em 2026-12-24:
- **Q-01** (quando forçar): dona sem sinal há 2 min. → REQ-010
- **Q-02** (trabalhos existentes): máquina da última sessão. → REQ-028
- **Q-03** (branch local no destino): só avançar; recusar conflito. → REQ-012, REQ-015
- **Q-04** (branch fora do GitHub): avisar e pedir segunda confirmação. → REQ-014
- **Q-05** (controle pela outra tela): só interromper e encerrar. → REQ-007
- **Q-06** (sessão parada na dona): recusar até encerrar. → REQ-009
- **Q-07** (sem worktree): passa a usar worktree. → REQ-020
- **Q-08** (abertura comum): procurar no GitHub, com aviso se falhar. → REQ-025 a REQ-027

Respondidas ao quebrar em tarefas, em 2026-12-24:
- **Q-09** (base do PR depois da troca): branch padrão do GitHub, editável. → P-05
- **Q-10** (dona desligada sem nada em andamento): confirmação comum. → REQ-010
- **Q-11** (relógio da dona adiantado): usar só o relógio do banco. → DEC-05

## Sugestões fora do escopo

- Mostrar o nome da máquina na lista "Em andamento": ajuda a saber onde cada trabalho está sem abri-lo.
- Permitir dar um nome próprio à máquina: resolveria P-01 e a troca de nome do computador.
- Mostrar, na dona, commits ainda não enviados: lembra de fazer push antes de trocar de máquina.

## Histórico

- 2026-12-24 — Criação da spec, com Q-01 a Q-08 respondidas.
- 2026-12-24 — Q-09 a Q-11 respondidas: REQ-010 e DEC-05 ajustados, P-05 criada.
- 2026-12-24 — Fluxos atualizados: transferência limpa referências de sessão dos ciclos, incrementa `attempt`, atualiza `stepStartedAt` em ciclo parado e preserva o estado de ciclos com ressalvas; o plano pausado registra quem transferiu. REQ-027 registra o aceite após recusa.
