"""One fixed repository. No writable GitHub credentials or inbound listener."""
import fcntl
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from urllib.request import Request, urlopen

REPO = "margolinilya-create/antik"
ROOT = Path("/opt/reliqua")
HOME = ROOT / "autodeploy"
BRANCH = "refs/remotes/origin/main"
APP = ("app", "components", "lib", "public", "types", "scripts/launch-markers.mjs",
       "instrumentation.ts", "proxy.ts", "next.config.ts", "postcss.config.mjs",
       "tsconfig.json", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml")
GUARDS = ("supabase/migrations", ".github/workflows", "scripts/ops", ".gitattributes",
          ":(glob)**/.gitattributes", ".gitmodules", ".npmrc", ".nvmrc")
START = "d03ceb75ea0e61086a94d5a4b985cbd86015db46"
PREVIOUS = "0b44b27f84030182847d68c9f67cdfe938cabc5f"


def require(condition, reason):
    if not condition:
        raise RuntimeError(reason)


def sha(value):
    require(re.fullmatch("[0-9a-f]{40}", value), "invalid commit")
    return value


def git(*args):
    return subprocess.check_output(["git", "-c", "core.hooksPath=/dev/null",
        "--git-dir", str(HOME / "repo.git"), *args], timeout=180, text=True).strip()


def head():
    git("fetch", "--quiet", "--no-tags", "--no-recurse-submodules",
        "https://github.com/" + REPO + ".git", "refs/heads/main:" + BRANCH)
    return sha(git("rev-parse", BRANCH))


def api(path):
    url = "https://api.github.com/repos/" + REPO + "/actions/" + path
    req = Request(url, headers={"Accept": "application/vnd.github+json",
                               "User-Agent": "RELIQUA-release"})
    with urlopen(req, timeout=20) as res:
        require(res.url == url, "unexpected API redirect")
        return json.load(res)


def passed(commit):
    runs = api("workflows/ci.yml/runs?branch=main&event=push&head_sha=" + sha(commit)
               + "&per_page=1")["workflow_runs"]
    if not runs:
        return False
    r = runs[0]
    if not (r["head_sha"] == commit and r["head_branch"] == "main" and
            r["event"] == "push" and r["status"] == "completed" and
            r["conclusion"] == "success" and r["repository"]["full_name"] == REPO
            and r["path"] == ".github/workflows/ci.yml"):
        return False
    jobs = api("runs/%d/attempts/%d/jobs?per_page=100" % (r["id"], r["run_attempt"]))["jobs"]
    return all(sum(j["name"] == name and j["conclusion"] == "success"
                   and j["head_sha"] == commit for j in jobs) == 1
               for name in ("test", "e2e"))


def changed(a, b, paths):
    return bool(git("diff", "--name-only", a, b, "--", *paths))


def candidate(old, tip, baseline):
    git("merge-base", "--is-ancestor", baseline, tip)
    git("merge-base", "--is-ancestor", old, tip)
    require(not changed(baseline, tip, GUARDS), "manual review of operations or schema required")
    if not changed(old, tip, APP):
        return None
    if old == PREVIOUS:
        require(not changed(old, START, ("supabase/migrations", "scripts/ops/release.sh")),
                "baseline mismatch")
    else:
        git("merge-base", "--is-ancestor", START, old)
    # A docs-only push skips CI jobs. Only use a tested ancestor with identical app files.
    target = sha(git("log", "-1", "--first-parent", "--format=%H", tip,
                     "--", ".", ":(exclude,icase)*.md"))
    if not passed(target):
        return None
    require(not changed(target, tip, APP + GUARDS), "unchecked changes")
    return target


def run(check):
    baseline = sha((HOME / "baseline").read_text().strip())
    old = sha((ROOT / "release").read_text().strip())
    tip = head()
    if check:
        require(passed(baseline), "installation commit has no successful CI")
    target = candidate(old, tip, baseline)
    if not target:
        print("No eligible update", tip)
        return
    print("Verified", target, flush=True)
    if check:
        return
    failed = HOME / "attempt"
    if failed.exists() and failed.read_text().strip() == target:
        raise RuntimeError("previous attempt failed, inspect logs before retry")
    entries = git("ls-tree", "-r", target, "--", *APP).splitlines()
    require(bool(entries), "empty application")
    for entry in entries:
        mode, path = entry.split("\t", 1)
        require(mode.startswith(("100644 blob ", "100755 blob ")) and
                not re.search(r"(^|/)\.env|\.(pem|key|dump|sql)$", path, re.I),
                "unsafe file in application")
    subprocess.run([str(ROOT / "health")], check=True, timeout=180)
    with tempfile.TemporaryFile(dir=HOME) as stream:
        subprocess.run(["git", "--git-dir", str(HOME / "repo.git"), "archive", target,
                        "--", *APP], check=True, stdout=stream, timeout=120)
        stream.seek(0)
        require(head() == tip and passed(target), "main or checks changed")
        failed.write_text(target + "\n")
        subprocess.run(["/bin/bash", str(HOME / "release.sh"), target, old, tip],
                       stdin=stream, check=True)
        require((ROOT / "release").read_text().strip() == target, "version mismatch")
        failed.unlink()


if __name__ == "__main__":
    os.umask(0o077)
    os.environ.update(GIT_TERMINAL_PROMPT="0", GIT_CONFIG_NOSYSTEM="1",
                      GIT_CONFIG_GLOBAL="/dev/null")
    if sys.argv[1:2] == ["--confirm"]:
        require(head() == sha(sys.argv[2]) and passed(sha(sys.argv[3])), "stale release")
        sys.exit(0)
    require(sys.argv[1:] in ([], ["--check"]), "unexpected arguments")
    with (HOME / "poll.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        run(sys.argv[1:] == ["--check"])
