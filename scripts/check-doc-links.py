"""Check repository-relative Markdown links in the supplied documents."""
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

errors = []
for name in sys.argv[1:]:
    document = Path(name)
    fenced = False
    for number, line in enumerate(document.read_text().splitlines(), 1):
        if line.lstrip().startswith(("```", "~~~")):
            fenced = not fenced
            continue
        if fenced:
            continue
        for match in re.finditer(r"\]\((<[^>]+>|(?:[^()\s]|\([^()]*\))+)(?:\s+\"[^\"]*\")?\)", line):
            url = urlsplit(match[1].strip("<>"))
            if url.scheme or url.netloc or not url.path or url.path.startswith("/"):
                continue
            if not (document.parent / unquote(url.path)).exists():
                errors.append(f"{name}:{number}: {url.path}")
if errors:
    sys.exit("\n".join(errors))
