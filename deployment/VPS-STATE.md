# VPS state (current only)

Snapshot of the preview side taken 4 Dec 2026, 13:29 KST, read-only, by Hardy (VPS and ops lane). The production lines (5 Dec 2026) are from the installers' receipts and the coordinator's go-live report; Hardy has not re-read them on the host since. It is the state, not history. Change history
is in the write log below and in [VPS-OPS.md](VPS-OPS.md). A line marked *unverified* has not been checked since its install.

## Scripts (root, 0755, `/usr/local/sbin`)

| Script | Installed sha256 (12) | From |
|---|---|---|
| `sophomores-deploy-release` | `4f563082c3f3` | main, deployment/ops/deploy-release.sh |
| `sophomores-deploy-swap` | `3fa199d8a514` | 5 Dec 2026, deployment/ops/deploy-swap.sh (log archive, fail-open), installed by the combined install |

Previous copies, kept by name: `sophomores-deploy-release.bak-20261204-1210`, `sophomores-deploy-swap.bak-20261204-1317`.  The pre-5 Dec swap (sha `68a3445c60ab`) was replaced by the combined install; no backup of it was kept under a name.

## Containers

| Name | State at snapshot | Notes |
|---|---|---|
| `sophomores-review-d4ff8d7d` | up 22 min | live preview app, from the swap at 04:06 UTC |
| `sophomores-review-d4ff8d7d-previous` | exited (143) | the rollback target kept by the swap |
| `nginx` | up 2 h | compose project `theestate`; `headers.conf` bind-mounted, sha `bb137d80…` |
| `sophomores-review-pg` | up 10 h | preview database |
| `sophomores-preview-ar` | up 10 h | AR trial |
| `sphmrs-preview-phone-receiver` | up 10 h | phone receiver |

nginx image `sha256:88227e2b…`.

Production (5 Dec 2026, from the receipts and the coordinator's report, not re-checked since):

| Name | Notes |
|---|---|
| `sophomores-production-pg` | production database (same pinned pg image as preview); app role limit 22, key-job role limit 4 as on preview; data in volume, backup and restore-check timers installed |
| production app (`sophomores-production-<release>`) | first release `b2727a8d7` (deploy-release PASS); restarted after the content copy, ready 200 |

## Networks

- `sophomores-review-ingress`: only nginx, 172.29.13.2 (pinned; range .128/25 reserved).
- `sophomores-preview`: nginx 172.19.0.4; live app alias `sophomores-review-d4ff8d7d`.
- `sophomores-review-db`: live app, pg, phone receiver.
- `sophomores-review-egress`: live app, phone receiver.
- Production: `sophomores-production` (app, nginx), `sophomores-production-db` (internal; app, database) and `sophomores-production-egress` (external), created by installer B.
- nginx is also on `hideaway` (172.18.0.3).

## Live config

- nginx `live.json`: the headers candidate (bind mount added). Captured original: `live.json.orig` in the headers run folder.
- Production vhosts (installer C, `--open` applied by the coordinator 5 Dec 2026): `sophomores.co` and `shop.sophomores.co` serve production; `www` answers 301 to the apex; the apex `/` goes to the shop `/shop` by the public home-entry rule; `/pre-launch` 200. `PREVIEW_AUTH_MODE=public` (preview gate off) and Toss test keys. Key grants on production are OFF (`KEY_GRANT_POLYGON_LIVE=0`): there is no second key-job instance yet. `noindex` stays until the owner lifts it. Preview and hideawayseoul are unchanged.
- Production content: copied from preview by the coordinator with `20261205-content-copy.sh` (media 125, events 1, products 5, variants 5, globals en and ko; home page is the app default). No users, orders or carts were copied.
- Preview conf: installed as sha `c53ce595…` (cache headers, cookie strip, CSP report-only; from `hardening/preview-combined-install-20261205-v2`, commit `25189836c`), live on the host and in the nginx container (same inode). Before it: `9251ae34…` (cache headers, installed by the coordinator 5 Dec); pre-cache `e63c4bf5…`.
- Preview nginx: recreated on pinned image `sha256:88227e2b…` with the njs file and nginx.conf mounts (`/var/lib/sophomores-ops/preview-nginx-20261205/`).
- Live app: `TRUSTED_PROXY_LISTENER_ORIGIN` is set; `TRUSTED_PROXY_PEER_ADDRESS` is not set.
- Preview database (`sophomores-review-pg`, PostgreSQL 16.16, `max_connections=30` set on the container's command line, so `ALTER SYSTEM` cannot change it; raising it means recreating the container): app role `sophomores_preview` limit 22; key-job role `sophomores_key_job` limit 4 (member of the app role, same rights, proven object by object), used by the key job through `KJ/config/key-job.env` (same inode, owner 1000:1000, mode 0400). 22 + 4 = 26 of 27 usable (30 minus 3 reserved). The review role `sophomores_review` keeps limit 20.

## Locks and deploy state

- Preview lock: free. Production deploy lock: `/var/lib/sophomores-deploy/production/lock` (production is live; not re-checked).
- `state.json` for preview: absent. It remains only if a swap is killed mid-run.
- Key-grant tick timer: active.

## Open

- Installer D (`20261205-preview-redirect.sh`: preview and shop.preview to the apex and shop) is merged, not applied. It waits for the owner's call, and 302 first (a 301 is cached by browsers and cannot be taken back).
- Production owner sign-in: the super-admin address comes from `owner.env` (set by the coordinator once the owner confirms); the installer B address check is loose and is tightened after launch.
- No off-box copy of the production database yet (preview's goes to the Mac by a launchd pull). Production backup and restore-check timers run on the host only.
- Production uptime monitor and its mailer are not installed; the mail endpoint rate limit is a separate small change, not built.
- Production `max_connections` is 30 like preview; raising it to 50 waits for the next pg recreate. Pool max 8 per process is the Toss lane's code change.
- Leftover staging: the coordinator's `/home/deploy/courtney-ops-b` stays until D; the content-copy and rehearsal run folders under `/var/lib/sophomores-ops/` are root-only (delete after a clean day).
- Preview `PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL` matches no admin row (checked read-only, 4 Dec 2026): the value is stale. Not changed.
- No env-only procedure exists. An env file change (for example `/etc/sophomores/preview/app.env`) needs a container recreate, and `deploy-swap` refuses the same release. Not solved; any such change waits for a written procedure.
- Step 2c (auth/trust cutover): parked. Needs a writer-freeze procedure, which does not exist yet.
- Leftover staging: `/var/lib/sophomores-ops/headers-20261204/` (root-only). Keep until the headers run is no longer needed for rollback.
- Preview DB backup timers, checked read-only at 13:31 KST: `preview-db-review-backup.timer` and `preview-db-review-restore-check.timer` active. Last runs succeeded (exit 0) at 11:19 KST; newest dump and its `.sha256` present. Next: backup 5 Dec 04:26 KST, restore check 6 Dec 04:55 KST.

## Write log

One line per VPS write, newest first.

- 5 Dec 2026, about 18:5x KST (09:5x UTC; attended run by the coordinator): content copy applied to production with `20261205-content-copy.sh` (PR #32), after a throwaway-Postgres rehearsal (`20261205-content-rehearsal.sh`, PR #37; run folder `20261205T094922Z`) that found the importer fixes; then `20261205-production-vhosts.sh --open` (PASS). Result: sophomores.co and shop.sophomores.co serve production; www 301; preview and hideaway unchanged. Run folders are root-only under `/var/lib/sophomores-ops/`.
- 5 Dec 2026 (time not recorded in this lane; coordinator runs): production stack with `20261205-production-stack.sh` (PR merged; PASS), production vhosts `--stage` with `20261205-production-vhosts.sh` (PASS), first production deploy of release `b2727a8d7` with `sophomores-deploy-release` (PASS; `deploy-swap` flipped `BOOTSTRAP` 1 -> 0 after the readiness check). A read-only check afterwards found the state as expected.
- 5 Dec 2026, 17:42 KST (08:42 UTC; run folder `/var/lib/sophomores-ops/db-roles-20261205/20261205T084245Z`): connection budget for the preview database by the coordinator with `20261205-db-roles.sh` (PR #20, merged as `cd11277b0`). PASS: `sophomores_preview` connection limit 12 -> 22; new role `sophomores_key_job` (limit 4, member of the app role, password set from a host-computed SCRAM verifier); 0 privilege differences; `key-job.env` replaced atomically (full original copy kept in the run folder, root only; delete the folder after a clean day); the first tick after the change ran (invocation `176ec01f…`, success/0, outcome ran) and the new role was seen connected. No restart, no container recreate. Receipt: `…/20261205T084245Z/receipt.txt`. Why: the tick failed with "too many connections for role sophomores_preview" while a swap ran two app containers (default pool 10 each) on a role limited to 12.

- 5 Dec 2026, 02:06 KST (run folder `run-20261204T170626Z`, UTC): combined preview install by the coordinator with `20261205-preview-combined.sh` (commit `25189836c`). PASS: conf `c53ce595` (same inode host and container); nginx recreated on pinned image `88227e2b` with njs; cache smoke ok; cookie class ok; 11 proxy locations, 0 bad; CSP report-only on /shop; cookie probe 6/6 answered, marker count 0; swap `3fa199d8` installed; key-grant timer active. The first attempt refused correctly while a key-grant tick was activating; retried between ticks. Staging cleaned. Receipt: `/var/lib/sophomores-ops/preview-nginx-20261205/run-20261204T170626Z/receipt.txt` (the run folder is kept; it holds pin.json and the staged njs and nginx.conf that are mounted).
- 5 Dec 2026 (earlier, a failed run on 562cab7c1): rolled back cleanly at the cookie smoke. Cause: SIGPIPE from `printf | grep -q` under pipefail; fixed in `25189836c`. Rollback restored conf `9251ae34` in the same inode, compose, image and baseline HTTP.
- 5 Dec 2026 (time not recorded in this lane; coordinator run): cache headers installed with `deployment/ops/one-shot/20261204-preview-assets.sh` (BASE e63c4bf5, NEW 9251ae34), by the coordinator, not by the VPS lane. Result PASS: conf 9251ae34 live (same inode on host and in container), nginx `-t` ok, reloaded, public checks pass, gated 401 is `private, no-store`. Key-grant timer active. Staging folder removed. Hardy's read-only status before it: `e63c4bf5`, swap `68a3445c`.
- 4 Dec 2026 15:44 KST: preview commerce seed run once (`scripts/seed-preview-commerce.ts --apply <admin UUID>`) from the key-grant image, exit 0. Writes: publication global, 5 product updates (preview DB only). Log: `/var/log/sophomores-deploy/preview/20261204T064443Z-seed-preview-commerce.log`.
- 4 Dec 2026 13:17 KST: `sophomores-deploy-swap` installed from main d54e3cbeb, under the preview lock; previous kept as `.bak-20261204-1317`.
- 4 Dec 2026 12:09 KST: `sophomores-deploy-release` installed from main (4f563082), under the preview lock; previous kept as `.bak-20261204-1210`.
- 4 Dec 2026 11:56 KST: shared `headers.conf` installed as a bind mount; nginx recreated pinned to image `sha256:88227e2b…`. Receipt: `/var/lib/sophomores-ops/headers-20261204/run-20261204T025622Z/`.
- 4 Dec 2026 10:28 KST: real-IP trust removed; nginx pinned to `sophomores-review-ingress` (172.29.13.2). Receipts: `/var/lib/sophomores-ops/realip-20261204/20261204T012812Z/`, `/var/lib/sophomores-ops/pin-20261204/20261204T012920Z/`.
