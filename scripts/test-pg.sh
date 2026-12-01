#!/usr/bin/env bash
set -euo pipefail

COMPOSE="docker compose -f docker-compose.test.yml -p zephyr-test"
export TEST_DATABASE_URL="postgres://zephyr:zephyr@localhost:5438/zephyr_test"

# invariant: o banco de teste e descartavel; o trap remove container e tmpfs mesmo em falha.
trap '$COMPOSE down -v >/dev/null 2>&1' EXIT

$COMPOSE up -d --wait
npx vitest run --config apps/api/vitest.pg.config.ts
