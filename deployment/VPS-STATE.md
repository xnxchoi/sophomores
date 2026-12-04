# VPS state (current only)

Snapshot taken 4 Dec 2026, 13:29 KST, read-only, by Hardy (VPS and ops lane). It is the state, not history. Change history
is in the write log below and in [VPS-OPS.md](VPS-OPS.md). A line marked *unverified* has not been checked since its install.

## Scripts (root, 0755, `/usr/local/sbin`)

| Script | Installed sha256 (12) | From |
|---|---|---|
| `sophomores-deploy-release` | `4f563082c3f3` | main, deployment/ops/deploy-release.sh |
| `sophomores-deploy-swap` | `68a3445c60ab` | main d54e3cbeb |

Previous copies, kept by name: `sophomores-deploy-release.bak-20261204-1210`, `sophomores-deploy-swap.bak-20261204-1317`.

## Containers

| Name | State at snapshot | Notes |
|---|---|---|
| `sophomores-review-d4ff8d7d` | up 22 min | live preview app, from the swap at 04:06 UTC |
| `sophomores-review-d4ff8d7d-previous` | exited (143) | the rollback target kept by the swap |
| `nginx` | up 2 h | compose project `theestate`; `headers.conf` bind-mounted, sha `bb137d80…` |
| `sophomores-review-pg` | up 10 h | preview database |
| `sophomores-preview-ar` | up 10 h | AR trial |
| `sphmrs-preview-phone-receiver` | up 10 h | phone receiver |

nginx image `sha256:88227e2b…`. The production app container does not exist yet.

## Networks

- `sophomores-review-ingress`: only nginx, 172.29.13.2 (pinned; range .128/25 reserved).
- `sophomores-preview`: nginx 172.19.0.4; live app alias `sophomores-review-d4ff8d7d`.
- `sophomores-review-db`: live app, pg, phone receiver.
- `sophomores-review-egress`: live app, phone receiver.
- nginx is also on `hideaway` (172.18.0.3).

## Live config

- nginx `live.json`: the headers candidate (bind mount added). Captured original: `live.json.orig` in the headers run folder.
- Preview conf: installed as sha `9251ae34…` (cache headers, from main), live on the host and in the nginx container (same inode). Installed by the coordinator with `20261204-preview-assets.sh` on 5 Dec 2026; nginx `-t` ok, reloaded, public checks pass. Pre-cache sha was `e63c4bf5…`. The combined installer (`20261205-preview-combined.sh`, branch `hardening/preview-combined-install-20261205-v2`, commit `726bd64ed`) expects `9251ae34…` as its base; it is not installed.
- Live app: `TRUSTED_PROXY_LISTENER_ORIGIN` is set; `TRUSTED_PROXY_PEER_ADDRESS` is not set.

## Locks and deploy state

- Preview lock: free. Production lock file: absent (production not live).
- `state.json` for preview: absent. It remains only if a swap is killed mid-run.
- Key-grant tick timer: active.

## Open

- Preview `PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL` matches no admin row (checked read-only, 4 Dec 2026): the value is stale. Not changed.
- No env-only procedure exists. An env file change (for example `/etc/sophomores/preview/app.env`) needs a container recreate, and `deploy-swap` refuses the same release. Not solved; any such change waits for a written procedure.
- Step 2c (auth/trust cutover): parked. Needs a writer-freeze procedure, which does not exist yet.
- Leftover staging: `/var/lib/sophomores-ops/headers-20261204/` (root-only). Keep until the headers run is no longer needed for rollback.
- Preview DB backup timers, checked read-only at 13:31 KST: `preview-db-review-backup.timer` and `preview-db-review-restore-check.timer` active. Last runs succeeded (exit 0) at 11:19 KST; newest dump and its `.sha256` present. Next: backup 5 Dec 04:26 KST, restore check 6 Dec 04:55 KST.

## Write log

One line per VPS write, newest first.

- 5 Dec 2026 (time not recorded in this lane; coordinator run): cache headers installed with `deployment/ops/one-shot/20261204-preview-assets.sh` (BASE e63c4bf5, NEW 9251ae34), by the coordinator, not by the VPS lane. Result PASS: conf 9251ae34 live (same inode on host and in container), nginx `-t` ok, reloaded, public checks pass, gated 401 is `private, no-store`. Key-grant timer active. Staging folder removed. Hardy's read-only status before it: `e63c4bf5`, swap `68a3445c`.
- 4 Dec 2026 15:44 KST: preview commerce seed run once (`scripts/seed-preview-commerce.ts --apply <admin UUID>`) from the key-grant image, exit 0. Writes: publication global, 5 product updates (preview DB only). Log: `/var/log/sophomores-deploy/preview/20261204T064443Z-seed-preview-commerce.log`.
- 4 Dec 2026 13:17 KST: `sophomores-deploy-swap` installed from main d54e3cbeb, under the preview lock; previous kept as `.bak-20261204-1317`.
- 4 Dec 2026 12:09 KST: `sophomores-deploy-release` installed from main (4f563082), under the preview lock; previous kept as `.bak-20261204-1210`.
- 4 Dec 2026 11:56 KST: shared `headers.conf` installed as a bind mount; nginx recreated pinned to image `sha256:88227e2b…`. Receipt: `/var/lib/sophomores-ops/headers-20261204/run-20261204T025622Z/`.
- 4 Dec 2026 10:28 KST: real-IP trust removed; nginx pinned to `sophomores-review-ingress` (172.29.13.2). Receipts: `/var/lib/sophomores-ops/realip-20261204/20261204T012812Z/`, `/var/lib/sophomores-ops/pin-20261204/20261204T012920Z/`.
