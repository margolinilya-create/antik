#!/usr/bin/env bash
# SessionStart: напомнить прочитать CLAUDE.md и показать состояние ветки.
# Вывод попадает в контекст модели, поэтому держим его коротким.
set -uo pipefail

cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
[ -f CLAUDE.md ] || exit 0

version=$(grep -m1 -oE '\*\*[0-9]+\.[0-9]+\.[0-9]+\*\*' CLAUDE.md | tr -d '*')
branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "—")
head=$(git log -1 --format='%h %s' 2>/dev/null || echo "—")

cat <<EOF
Контекст проекта RELIQUA — в CLAUDE.md в корне репозитория. Прочитайте его
целиком перед выводами о коде: там правила, архитектура, модель данных и
регламент. Текущая версия по документу: ${version:-не указана}.

Ветка: ${branch}
Последний коммит: ${head}

Перед любыми выводами о состоянии кода сделайте git fetch origin && git status —
локальный чекаут может отставать от origin/main.
Если в этой сессии будете менять код, в конце допишите «Историю версий» в
CLAUDE.md и поднимите версию в package.json.
EOF
