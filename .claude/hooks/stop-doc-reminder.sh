#!/usr/bin/env bash
# Stop: если в сессии менялся код, а CLAUDE.md — нет, один раз напомнить
# дописать «Историю версий». Срабатывает не чаще одного раза за сессию.
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
[ -f CLAUDE.md ] || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

input=$(cat 2>/dev/null || echo '{}')
sid=$(printf '%s' "$input" | jq -r '.session_id // "unknown"' 2>/dev/null || echo unknown)

marker_dir=".claude/tmp"
marker="$marker_dir/doc-reminded-$sid"
[ -f "$marker" ] && exit 0

CODE_PATHS=(app components lib types supabase proxy.ts next.config.ts package.json)

# База для сравнения коммитов: origin/main, если он есть.
base=""
git rev-parse --verify --quiet origin/main >/dev/null 2>&1 && base="origin/main"

changed_code=$(git status --porcelain -- "${CODE_PATHS[@]}" 2>/dev/null)
changed_doc=$(git status --porcelain -- CLAUDE.md 2>/dev/null)

if [ -n "$base" ]; then
  committed_code=$(git diff --name-only "$base"...HEAD -- "${CODE_PATHS[@]}" 2>/dev/null)
  committed_doc=$(git diff --name-only "$base"...HEAD -- CLAUDE.md 2>/dev/null)
else
  committed_code=""
  committed_doc=""
fi

# Код тронут, а документ — нет: напомнить.
if { [ -n "$changed_code" ] || [ -n "$committed_code" ]; } &&
   [ -z "$changed_doc" ] && [ -z "$committed_doc" ]; then
  mkdir -p "$marker_dir" && touch "$marker"
  jq -n '{
    decision: "block",
    reason: "В этой сессии менялся код проекта, а CLAUDE.md не тронут. По регламенту (раздел «Регламент работы с этим файлом») допишите запись в «Историю версий»: новый заголовок сверху списка, что изменилось по смыслу, поднимите «Текущая версия» в шапке и version в package.json. Если менялись правила, структура, схема БД, миграции, env или команды — обновите и соответствующий раздел. Это напоминание срабатывает один раз за сессию: если правка документации не нужна (например, изменения черновые), просто скажите об этом и завершайте."
  }'
  exit 0
fi

exit 0
