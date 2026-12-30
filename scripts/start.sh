#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

PORT="${PORT:-3000}"
STAMP=apps/web/.next/flow-dev-build
BUILD_INPUTS=(apps/web packages/api package.json pnpm-lock.yaml tsconfig.base.json)

build_fingerprint() {
  {
    git rev-parse HEAD
    git diff HEAD -- "${BUILD_INPUTS[@]}"
    git ls-files -z --others --exclude-standard -- "${BUILD_INPUTS[@]}" | xargs -0 -r sha256sum
    cat apps/web/.env.local
  } | sha256sum | cut -d' ' -f1
}

if (exec 3<> "/dev/tcp/127.0.0.1/$PORT") 2> /dev/null; then
  echo "[start] a porta $PORT já está em uso; encerre o pnpm dev ou o pnpm start aberto" >&2
  exit 1
fi

fingerprint=$(build_fingerprint)
if [ ! -f apps/web/.next/BUILD_ID ] || [ "$(cat "$STAMP" 2> /dev/null || true)" != "$fingerprint" ]; then
  echo "[start] o código mudou; gerando o build"
  rm -f "$STAMP"
  pnpm --filter web build
  echo "$fingerprint" > "$STAMP"
fi
exec pnpm --parallel --filter web --filter @flow-dev/api start
