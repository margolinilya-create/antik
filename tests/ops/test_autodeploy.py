import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("poll", Path(__file__).resolve().parents[2] /
                                               "scripts/ops/autodeploy/poll.py")
poll = importlib.util.module_from_spec(spec)
spec.loader.exec_module(poll)


class ReleaseTest(unittest.TestCase):
    def test_exact_jobs(self):
        commit = "1" * 40
        row = dict(head_sha=commit, head_branch="main", event="push", status="completed",
                   conclusion="success", repository=dict(full_name=poll.REPO), id=2,
                   run_attempt=1, path=".github/workflows/ci.yml")
        jobs = [dict(name=name, conclusion="success", head_sha=commit) for name in ("test", "e2e")]
        def ok():
            with patch.object(poll, "api", side_effect=[dict(workflow_runs=[row]), dict(jobs=jobs)]):
                return poll.passed(commit)
        self.assertTrue(ok())
        jobs[1]["conclusion"] = "skipped"
        self.assertFalse(ok())
        jobs[1]["conclusion"] = "success"
        jobs[0]["head_sha"] = "2" * 40
        self.assertFalse(ok())
        jobs[0]["head_sha"] = commit
        row["event"] = "pull_request"
        self.assertFalse(ok())

    def test_history(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(poll, "HOME", Path(tmp)):
            def git(*args):
                return subprocess.check_output(["git", "-C", tmp, "-c", "user.name=Test",
                    "-c", "user.email=test@example.org", "-c", "commit.gpgsign=false",
                    "-c", "core.hooksPath=/dev/null", *args], text=True).strip()
            git("init", "-q")
            def add(name, value):
                path = Path(tmp) / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(value)
                git("add", name)
                git("commit", "-qm", value)
                return git("rev-parse", "HEAD")
            old = add("app/test.ts", "old")
            code = add("app/test.ts", "new")
            docs = add("README.md", "docs")
            db = add("supabase/migrations/test.sql", "db")
            git("clone", "--bare", "-q", tmp, "repo.git")
            with patch.object(poll, "START", old), patch.object(poll, "passed") as check:
                check.return_value = False
                self.assertIsNone(poll.candidate(old, code, old))
                check.return_value = True
                self.assertEqual(poll.candidate(old, docs, old), code)
                check.assert_called_with(code)
                self.assertIsNone(poll.candidate(code, docs, old))
                with self.assertRaises(RuntimeError):
                    poll.candidate(old, db, old)
