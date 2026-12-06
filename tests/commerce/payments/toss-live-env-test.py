"""Offline key-only cutover checks; no Docker, provider, or production access."""
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[3] / "deployment/ops/one-shot/20261206-toss-live-env.py"
BASE = (
    b"# untouched comment\nTOSS_PAYMENT_MODE=test\n"
    b"TOSS_CLIENT_KEY=test_gck_DocsExample\nTOSS_SECRET_KEY=test_gsk_DocsExample\n"
    b"TOSS_ORIGIN=https://sophomores.co\nMEMBER_AUTH_ORIGIN=https://sophomores.co\n"
    b"SHOP_HOST=shop.sophomores.co\nPREVIEW_AUTH_MODE=public\n"
    b"TOSS_SANDBOX_TEST_CLIENT_KEY=test_gck_DocsExample\nOTHER=a=b\n\n"
)
CLIENT = b"live_gck_FakeOnly_123"
SECRET = b"live_gsk_FakeOnly_456"
OWNER = b"91b6495b-479b-4306-98f1-83b729807aea"
REVIEWER = b"91b6495b-479b-4306-98f1-83b729807aeb"
INPUT = b"\n".join((OWNER, REVIEWER, CLIENT, SECRET)) + b"\n"


class TossLiveEnvTest(unittest.TestCase):
    def invoke(self, action, env, stdin=b""):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "app.env"
            path.write_bytes(env)
            result = subprocess.run(
                [sys.executable, SCRIPT, action, path], input=stdin,
                capture_output=True, check=False, timeout=5,
            )
            self.assertEqual(path.read_bytes(), env)
            return result

    def test_check_is_read_only_and_silent(self):
        result = self.invoke("check", BASE)
        self.assertEqual((result.returncode, result.stdout, result.stderr), (0, b"", b""))

    def test_replace_only_three_lines_and_add_temporary_allowlist(self):
        result = self.invoke("stage", BASE, INPUT)
        expected = (BASE.replace(b"TOSS_PAYMENT_MODE=test", b"TOSS_PAYMENT_MODE=live")
                    .replace(b"\nTOSS_CLIENT_KEY=test_gck_DocsExample", b"\nTOSS_CLIENT_KEY=" + CLIENT)
                    .replace(b"\nTOSS_SECRET_KEY=test_gsk_DocsExample", b"\nTOSS_SECRET_KEY=" + SECRET))
        self.assertEqual((result.returncode, result.stdout, result.stderr),
                         (0, b"TOSS_LIVE_CUTOVER_MEMBER_IDS=" + OWNER + b"," + REVIEWER + b"\n" + expected, b""))
        accepted = self.invoke("accept", result.stdout)
        self.assertEqual((accepted.returncode, accepted.stdout, accepted.stderr), (0, expected, b""))
        self.assertEqual(self.invoke("accept", accepted.stdout).stdout, expected)

    def test_invalid_input_never_echoed(self):
        for env, pair in (
            (BASE, INPUT.replace(CLIENT, SECRET)),
            (BASE, INPUT.replace(SECRET, b"test_gsk_DocsExample")),
            (BASE, INPUT + b"extra"),
            (BASE, INPUT.replace(REVIEWER, OWNER)),
            (BASE, INPUT.replace(OWNER, b"bad")),
            (BASE, CLIENT + b"\n" + SECRET),
            (BASE + b"TOSS_PAYMENT_MODE=test\n", INPUT),
            (BASE + b"PREVIEW_RUNTIME=preview\n", INPUT),
            (BASE + b"TOSS_LIVE_CUTOVER_MEMBER_IDS=bad\n", INPUT),
            (BASE.replace(b"SHOP_HOST=shop.sophomores.co", b"SHOP_HOST=localhost"), INPUT),
        ):
            with self.subTest():
                result = self.invoke("stage", env, pair)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(result.stdout, b"")
                self.assertEqual(result.stderr, b"Toss mode, env, or widget-key input is invalid.\n")

    def test_sudo_stdin_logging_refused_in_files_or_effective_policy(self):
        script = SCRIPT.with_name("20261206-toss-live-cutover.sh").read_text()
        _, marker, rest = script.partition("sudo_io_off() {\n")
        self.assertTrue(marker)
        function, marker, _ = rest.partition("\n}\n")
        self.assertTrue(function and marker)
        bash = "sudo_io_off() {\n" + function + "\n}\n"
        bash += """
SUDO_USER=fixture
visudo() { return 0; }
grep() {
  if [[ "$1" == -Eir ]]; then
    command grep -Ei "$2" <<<"$FILE_POLICY"
  else
    command grep "$@"
  fi
}
FILE_POLICY=$1
sudo() { printf '%s\n' "$EFFECTIVE_POLICY"; }
EFFECTIVE_POLICY=$2
sudo_io_off
"""
        for file_policy, effective_policy, expected in (
            ("Defaults env_reset", "env_reset", 0),
            ("Defaults:fixture log_stdin", "env_reset", 1),
            ("Defaults env_reset", "Options: log_stdin", 1),
        ):
            with self.subTest(file_policy=file_policy, effective_policy=effective_policy):
                run = subprocess.run(["bash", "-c", bash, "test", file_policy, effective_policy],
                                     capture_output=True, check=False, timeout=5)
                self.assertEqual((run.returncode, run.stdout, run.stderr), (expected, b"", b""))


if __name__ == "__main__":
    unittest.main()
