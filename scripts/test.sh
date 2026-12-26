#!/bin/bash
# Unit tests: compiles the content and pure logic in lib/ to CommonJS, then runs tests/unit/*.test.cjs with node:test.
#   npm test
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
npx tsc lib/lessons.ts lib/catalog/index.ts lib/parts.ts lib/course.ts lib/slug.ts lib/expected.ts lib/conceptIndex.ts lib/typeIndex.ts lib/convert.ts lib/progressModel.ts lib/search.ts lib/searchIndex.ts lib/bitwise.ts lib/cexpr.ts lib/stdinSim.ts lib/heapSim.ts lib/playgroundTemplates.ts lib/loopLab.ts lib/flowLab.ts lib/callTree.ts lib/layout.ts lib/arrayLab.ts lib/stringLab.ts lib/exerciseCheck.ts lib/famLab.ts lib/storageLab.ts lib/declLab.ts lib/implLab.ts lib/fnPtrLab.ts lib/varargLab.ts lib/formatLab.ts lib/searchLab.ts lib/listLab.ts lib/hashLab.ts lib/treeLab.ts lib/sortLab.ts lib/graphLab.ts lib/routeLab.ts lib/initLab.ts lib/lvalueLab.ts lib/syntaxExplorer.ts lib/buildLab.ts lib/intInspect.ts \
  --outDir "$OUT" --module commonjs --target es2020 --skipLibCheck --esModuleInterop
LIB="$OUT" node --test tests/unit/
node scripts/coverage.mjs --check
