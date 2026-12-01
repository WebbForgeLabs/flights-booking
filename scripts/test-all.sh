#!/usr/bin/env bash
set -euo pipefail

npm run lint
npm run typecheck
npm run test:domain
npm run test:api
npm run test:web
