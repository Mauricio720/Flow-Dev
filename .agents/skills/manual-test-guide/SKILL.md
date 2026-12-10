---
name: manual-test-guide
description: Create the concise Portuguese manual test and production guide for a completed Flow Dev task. Use after an implementation or correction when asked to write the report to the `.flow-spec/teste-manual/<id>.md` path supplied by the session prompt.
---

# Manual test guide

Write a short, actionable guide for the operator who will test the completed change. Read the issue context, approved spec or acceptance criteria, task plan, and relevant implementation and diff. Use the repository state as evidence; do not claim an integration or behavior exists just because a document describes it.

Save the report only to the exact `.flow-spec/teste-manual/<id>.md` path supplied in the prompt. Keep the report in Portuguese and use this structure:

```markdown
# Teste manual — Issue #<n>

## Preparar

```flow-dev-teste-manual
url: http://localhost:3000/caminho
- comando de preparo
- comando para iniciar o app
```

## O que testar

Describe the user-visible behaviors and important boundaries.

## Como testar

1. Give an action and its expected result.

## Produção

### Variáveis de ambiente

List variable names, where each is used, and its purpose. Never include values.

### Migrations

List migrations needed for production, or write “Nada”.

### Pacotes

List packages that need deployment, or write “Nada”.

### Outros

List other release actions, or write “Nada”.
```

## Prepare block

- Include at most 10 `- ` steps. Put each command on one line and keep it at 300 characters or fewer.
- Add `url:` only when the app has a local URL to open. Use only `http://` or `https://` with `localhost`, `127.0.0.1`, or `[::1]` as the host. Check the project scripts and existing development setup; choose a free port and make the URL match the start command.
- Keep commands limited to installing needed dependencies, applying the required local migration, and starting the app. Never include commands that delete, reset, overwrite, or clean user data, including database reset or worktree cleanup commands.
- If safe preparation cannot be stated confidently, omit the entire fenced block. Keep the rest of the report useful.

## Test content and privacy

- Make each manual step concrete and give its expected visible result. Cover the main path and the most relevant edge or error path without turning the guide into a full QA plan.
- Distinguish behavior confirmed in the implementation from assumptions. Do not claim automated proof or successful real-world preparation commands.
- Inspect environment variable names only. Do not open or copy values from `.env` files into the report, prompt, or examples.
- Keep “Produção” specific to actual migrations, packages, environment variable names, and other release actions required by this change. Use “Nada” for empty subsections.
