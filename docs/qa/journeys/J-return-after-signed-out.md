# Voltar ao ponto em que estava depois de perder a sessão

```mermaid
flowchart TD
  A[Entrada: link salvo ou aba antiga de uma página privada] --> B{Tem sessão?}
  B -->|sim| G[Página abre direto]
  B -->|não| C[Login com o motivo do redirecionamento e next guardando a página]
  C -->|link de confirmação de e-mail| C1[Mensagem: entre para confirmar este endereço]
  C -->|outra página privada| C2[Mensagem: sua sessão expirou]
  C --> D[Entra com o GitHub]
  D --> E[Fim real: volta à página pedida, não à lista de projetos]
  C -.->|desiste| X1[Abandono: fecha a aba; nada muda]
```

```yaml
journey:
  id: J-return-after-signed-out
  name: Voltar ao ponto em que estava depois de perder a sessão
  value_statement: "Quem perde a sessão entende por que precisa entrar e volta exatamente à página que abriu."
  personas: [Caio, Davi]
  entry_points:
    - url: /projects/<id>; /settings/notifications; /settings/notifications/confirm?token=<token>
      origin: direct
  actions:
    - step: 1
      verb: abre uma página privada sem sessão
      expected_observable: tela de login com uma mensagem que explica o motivo
    - step: 2
      verb: entra
      expected_observable: volta à página que tinha aberto
  goal:
    observable: a página pedida abre depois do login
    side_effects: []
  true_end_state: a página pedida abre com a sessão nova e continua aberta depois de recarregar
  exit:
    natural: a página pedida
  abandonment:
    - at_step: 1
      how: fecha a aba de login
      resume: nada mudou; abrir o link de novo leva ao mesmo login
  crosses: [interface web, Better Auth, GitHub OAuth]
```

## Cobertura da taxonomia

- Jornada e funcional: `AUTH-private-page-asks-login-with-reason`.
- Experiencial: a mensagem de cada motivo (sessão expirada × confirmação de e-mail).
- Borda: link de confirmação sem sessão fica em `NOTI-confirm-link-signed-out`.
- Transversal: 375 px no charter. O login real pelo GitHub fica com uma pessoa, porque o ambiente de QA entra por cookie semeado.
