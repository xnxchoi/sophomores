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
OPERATOR = "91b6495b-479b-4306-98f1-83b729807aea"


class TossLiveEnvTest(unittest.TestCase):
    def invoke(self, action, env, stdin=b"", operator=OPERATOR):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "app.env"
            path.write_bytes(env)
            result = subprocess.run(
                [sys.executable, SCRIPT, action, path, *([operator] if action == "stage" else [])], input=stdin,
                capture_output=True, check=False, timeout=5,
            )
            self.assertEqual(path.read_bytes(), env)
            return result

    def test_check_is_read_only_and_silent(self):
        result = self.invoke("check", BASE)
        self.assertEqual((result.returncode, result.stdout, result.stderr), (0, b"", b""))

    def test_replace_only_three_lines_and_add_temporary_allowlist(self):
        result = self.invoke("stage", BASE, CLIENT + b"\n" + SECRET + b"\n")
        expected = (BASE.replace(b"TOSS_PAYMENT_MODE=test", b"TOSS_PAYMENT_MODE=live")
                    .replace(b"\nTOSS_CLIENT_KEY=test_gck_DocsExample", b"\nTOSS_CLIENT_KEY=" + CLIENT)
                    .replace(b"\nTOSS_SECRET_KEY=test_gsk_DocsExample", b"\nTOSS_SECRET_KEY=" + SECRET))
        self.assertEqual((result.returncode, result.stdout, result.stderr),
                         (0, f"TOSS_LIVE_CUTOVER_OPERATOR_ID={OPERATOR}\n".encode() + expected, b""))
        accepted = self.invoke("accept", result.stdout)
        self.assertEqual((accepted.returncode, accepted.stdout, accepted.stderr), (0, expected, b""))
        self.assertEqual(self.invoke("accept", accepted.stdout).stdout, expected)

    def test_invalid_input_never_echoed(self):
        for env, pair in (
            (BASE, SECRET + b"\n" + CLIENT),
            (BASE, CLIENT + b"\ntest_gsk_DocsExample"),
            (BASE, CLIENT + b"\n" + SECRET + b"\nextra"),
            (BASE + b"TOSS_PAYMENT_MODE=test\n", CLIENT + b"\n" + SECRET),
            (BASE + b"PREVIEW_RUNTIME=preview\n", CLIENT + b"\n" + SECRET),
            (BASE + b"TOSS_LIVE_CUTOVER_OPERATOR_ID=bad\n", CLIENT + b"\n" + SECRET),
            (BASE.replace(b"SHOP_HOST=shop.sophomores.co", b"SHOP_HOST=localhost"), CLIENT + b"\n" + SECRET),
        ):
            with self.subTest():
                result = self.invoke("stage", env, pair)
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual(result.stdout, b"")
                self.assertEqual(result.stderr, b"Toss mode, env, or widget-key input is invalid.\n")
        result = self.invoke("stage", BASE, CLIENT + b"\n" + SECRET, operator="bad")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, b"")


if __name__ == "__main__":
    unittest.main()
