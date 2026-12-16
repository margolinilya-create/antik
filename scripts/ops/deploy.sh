#!/bin/bash
# Из корня checkout. Назначение, ключ и known_hosts остаются за пределами Git.
set -euo pipefail
: "${RELIQUA_TARGET:?SSH destination}" "${RELIQUA_IDENTITY:?SSH key}" "${RELIQUA_HOSTS:?known_hosts}"
git fetch origin main
sha=$(git rev-parse HEAD)
test "$(git branch --show-current)" = main
test "$sha" = "$(git rev-parse origin/main)"
test -z "$(git status --porcelain)"
run_id=$(gh run list --repo margolinilya-create/antik --commit "$sha" --event push --workflow ci.yml --limit 1 --json databaseId,conclusion --jq '.[0] | select(.conclusion == "success") | .databaseId')
[[ $run_id =~ ^[0-9]+$ ]]
jobs=$(gh run view "$run_id" --repo margolinilya-create/antik --json jobs --jq '.jobs[] | select(.conclusion == "success") | .name')
grep -qx test <<< "$jobs"
grep -qx e2e <<< "$jobs"
remote=(ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o "UserKnownHostsFile=$RELIQUA_HOSTS" -i "$RELIQUA_IDENTITY" "$RELIQUA_TARGET")
git show "$sha:scripts/ops/release.sh" | "${remote[@]}" "umask 077 && cat > /opt/reliqua/release-$sha.sh"
git archive "$sha" app components lib public types scripts/launch-markers.mjs instrumentation.ts proxy.ts next.config.ts \
  postcss.config.mjs tsconfig.json package.json pnpm-lock.yaml pnpm-workspace.yaml |
  "${remote[@]}" "bash /opt/reliqua/release-$sha.sh $sha"
