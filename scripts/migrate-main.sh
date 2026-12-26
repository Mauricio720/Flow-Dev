#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

BACKUP_SERVICE=flow-dev-db-backup.service
RETRY="corrija e rode: pnpm db:migrate-main"

notify() {
  echo "[migrations] $1"
  if command -v notify-send > /dev/null; then notify-send "Flow Dev: migrations" "$1" || true; fi
}

fail() {
  notify "FALHOU: $1; $RETRY" >&2
  exit 1
}

pending_migrations() {
  pnpm --silent --dir packages/api db:pending
}

[ "$(git branch --show-current)" = main ] || fail "a branch atual não é a main"
[ -z "$(git status --porcelain -- packages/api/drizzle)" ] || fail "há migrations sem commit em packages/api/drizzle"
tags=$(pending_migrations) || fail "não foi possível consultar o banco (túnel ativo?)"
if [ -z "$tags" ]; then
  echo "[migrations] banco em dia"
  exit 0
fi

echo "[migrations] pendentes:" $tags
systemctl --user start "$BACKUP_SERVICE" || fail "o backup não terminou e nada foi aplicado"
pnpm --silent --dir packages/api db:migrate || fail "erro ao aplicar"
remaining=$(pending_migrations) || fail "não foi possível conferir o resultado"
[ -z "$remaining" ] || fail "continuam pendentes: ${remaining//$'\n'/, }"
notify "aplicadas: ${tags//$'\n'/, }"
