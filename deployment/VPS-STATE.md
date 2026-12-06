# VPS state (current only)

Snapshot of the preview side taken 4 Dec 2026, 13:29 KST, read-only, by Hardy (VPS and ops lane). The production lines (5-6 Dec 2026) are from the installers' receipts and the coordinator's reports; Hardy has not re-read them on the host since. It is the state, not history. Change history
is in the write log below and in [VPS-OPS.md](VPS-OPS.md). A line marked *unverified* has not been checked since its install.

## Scripts (root, 0755, `/usr/local/sbin`)

| Script | Installed sha256 (12) | From |
|---|---|---|
| `sophomores-deploy-release` | `4f563082c3f3` | main, deployment/ops/deploy-release.sh |
| `sophomores-deploy-swap` | `e27e510a41e3` | 6 Dec 2026 03:22 KST, deployment/ops/deploy-swap.sh from PR #51 (candidate must answer a signed-out GET `/api/member/status` 200 on public targets), installed by the coordinator |

Previous copies, kept by name: `sophomores-deploy-release.bak-20261204-1210`, `sophomores-deploy-swap.bak-20261204-1317`.  The pre-5 Dec swap (sha `68a3445c60ab`) was replaced by the combined install; no backup of it was kept under a name. The 5 Dec swap (`3fa199d8a514`) is kept at `/var/lib/sophomores-ops/production-20261206-phonemode/sophomores-deploy-swap.3fa199d8.bak`.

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
| `sophomores-production-pg` | production database (same pinned pg image as preview); app role limit 22, key-job role `sophomores_production_key_job` limit 4 (used by the key job since 6 Dec); read role `sophomores_key_grant_read` (6 Dec, installer F); data in volume, backup and restore-check timers installed |
| production app (`sophomores-production-<release>`) | release `95201a183` (6 Dec 03:40 KST, member-status check 200); earlier `e1d05f022` (6 Dec, after the env fix below) and the first release `b2727a8d7` |

## Networks

- `sophomores-review-ingress`: only nginx, 172.29.13.2 (pinned; range .128/25 reserved).
- `sophomores-preview`: nginx 172.19.0.4; live app alias `sophomores-review-d4ff8d7d`.
- `sophomores-review-db`: live app, pg, phone receiver.
- `sophomores-review-egress`: live app, phone receiver.
- Production: `sophomores-production` (app, nginx), `sophomores-production-db` (internal; app, database) and `sophomores-production-egress` (external), created by installer B.
- nginx is also on `hideaway` (172.18.0.3).

## Live config

- nginx `live.json`: the headers candidate (bind mount added). Captured original: `live.json.orig` in the headers run folder.
- Production vhosts (installer C, `--open` applied by the coordinator 5 Dec 2026): `sophomores.co` and `shop.sophomores.co` serve production; `www` answers 301 to the apex; the apex `/` goes to the shop `/shop` by the public home-entry rule; `/pre-launch` 200. `PREVIEW_AUTH_MODE=public` (preview gate off) and Toss test keys. Key grants run on production since 6 Dec 2026 (installer F, below): the one key job serves production only. A Toss TEST payment never funds itself, so a production order gets its key only after staff record the funds as received. `noindex` stays until the owner lifts it. Preview and hideawayseoul are unchanged.
- Key job (6 Dec 2026, installer F `20261206-key-job-production.sh`, PR #41): repointed from preview to production. `KJ/config/guard.conf` `DBNET=sophomores-production-db`; `key-job.env` uses `sophomores_production_key_job` on `sophomores-production-pg` with production's secrets, the Edition I pins and the same fee cap; `queue-read.env` uses the read role on production (preview never had one). kj-guard, units, fence, signer and RPC files and the mailer are unchanged. Preview no longer grants: its owed preview intents stay unsent. There is one signer, so preview and production never both run a tick (KEY-GRANTS.md, "Production takes the key job").
- Releases (read from the host's deploy logs, 6 Dec 2026 15:35 KST): production `1d94bb819` (app `091ab5e4…`), preview `1d9330c8f` (app `78bf3c2f…`).
- Production `app.env`: `PHONE_VERIFICATION_MODE=disabled` appended by the coordinator on 6 Dec (backup `/var/lib/sophomores-ops/production-20261206-phonemode/app.env.bak`); installer B now writes it itself (PR #51). Without it member sign-in answered 503 from go-live.
- NFC: `NFC_TAP_ENABLED` is not set on production (off). Edge: installer G2 live since 6 Dec 2026 16:32 KST (below): vhost file `17989dd4…` (G's `5827dc0d…` kept as `conf.orig` in the G2 run folder) and preview file `c8a5e591…` (the combined install `c53ce595…` kept as `preview.conf.orig`), both same inode. Servers without their own access_log (the retired Hideaway sites, preview) log NFC-class targets class-only to the NFC log; the preview hosts refuse every NFC class with an empty no-store 400. The sentinel passed (60/60, 0 hits). Accepted residuals: the Hideaway servers' error_log records a request line if their upstream fails, and their port-80 default server redirects with the target (production.conf is not in the repo).
- Production content: copied from preview by the coordinator with `20261205-content-copy.sh` (media 125, events 1, products 5, variants 5, globals en and ko; home page is the app default). No users, orders or carts were copied.
- Preview conf: installed as sha `c53ce595…` (cache headers, cookie strip, CSP report-only; from `hardening/preview-combined-install-20261205-v2`, commit `25189836c`), live on the host and in the nginx container (same inode). Before it: `9251ae34…` (cache headers, installed by the coordinator 5 Dec); pre-cache `e63c4bf5…`.
- Preview nginx: recreated on pinned image `sha256:88227e2b…` with the njs file and nginx.conf mounts (`/var/lib/sophomores-ops/preview-nginx-20261205/`).
- Live app: `TRUSTED_PROXY_LISTENER_ORIGIN` is set; `TRUSTED_PROXY_PEER_ADDRESS` is not set.
- Preview database (`sophomores-review-pg`, PostgreSQL 16.16, `max_connections=30` set on the container's command line, so `ALTER SYSTEM` cannot change it; raising it means recreating the container): app role `sophomores_preview` limit 22; key-job role `sophomores_key_job` limit 4 (member of the app role, same rights, proven object by object). Since 6 Dec the key job no longer uses it (it points at production); the role stays, harmless. 22 + 4 = 26 of 27 usable (30 minus 3 reserved). The review role `sophomores_review` keeps limit 20.

## Locks and deploy state

- Preview lock: free. Production deploy lock: `/var/lib/sophomores-deploy/production/lock` (production is live; not re-checked).
- `state.json` for preview: absent. It remains only if a swap is killed mid-run.
- Key-grant tick timer: active, against the production database since 6 Dec 2026 (4 ticks `outcome ran` after go-live, per the coordinator).

## Open

- Installer D (`20261205-preview-redirect.sh`: preview and shop.preview to the apex and shop) is merged, not applied. It waits for the owner's call, and 302 first (a 301 is cached by browsers and cannot be taken back).
- Production owner sign-in: the super-admin address comes from `owner.env` (set by the coordinator once the owner confirms); the installer B address check is loose and is tightened after launch.
- No off-box copy of the production database yet (preview's goes to the Mac by a launchd pull). Production backup and restore-check timers run on the host only.
- Production uptime monitor and its mailer are not installed; the mail endpoint rate limit is a separate small change, not built.
- Production `max_connections` is 60 per installer B's source (`MAXCONN=60`), not re-read on the host. Pool max 8 per process is the Toss lane's code change.
- Logrotate (G2, 6 Dec): `/etc/logrotate.d/sophomores-nginx-default` (`ce76927f…`) rotates `/var/log/nginx/access.log` (daily, 30, copytruncate); `/etc/logrotate.d/sophomores-production-nginx` repaired (`b7eea220…`, was installer C's `5eff6eba…`). Both carry `su root root`: logrotate skips a group-writable folder (deploy:deploy 0775) without su, so the production logs had never rotated since 5 Dec, and the logs are root:root 0644 (deploy cannot truncate them). First real rotation at the next daily logrotate run: about a 380 MB copy of access.log.
- NFC item (a) without the key directory: PR #79 (round 2). The key directory waits for Nico's #42 (layout root:<app gid> 0750, file app-owned 0600, mounted read-only). Tracked before enablement: an alert when cleanup batches routinely hit the 500-row limit (NFC-HANDOFF.md, "Expiry and backups").
- deploy-swap member checks: PR #57's file is installed (`a23fe1c7…`): member status must answer 200 and a signed-out DELETE `/api/member/identify` must not answer 5xx (404 is logged). The swap log does not record these checks; they print to the run's output only.
- Production sign-in: DELETE `/api/member/identify` answers 503 on every `/sign-in` load with phone verification disabled (Shelly, 6 Dec); the app fix is with the Auth Module Worker.
- Leftover staging: the coordinator's `/home/deploy/courtney-ops-b` stays until D; `/home/deploy/courtney-ops-f2` and `-f4` (installer F) can go after a clean day; the content-copy and rehearsal run folders under `/var/lib/sophomores-ops/` are root-only (delete after a clean day).
- Preview `PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL` matches no admin row (checked read-only, 4 Dec 2026): the value is stale. Not changed.
- No env-only procedure exists. An env file change (for example `/etc/sophomores/preview/app.env`) needs a container recreate, and `deploy-swap` refuses the same release. Not solved; any such change waits for a written procedure.
- Step 2c (auth/trust cutover): parked. Needs a writer-freeze procedure, which does not exist yet.
- Leftover staging: `/var/lib/sophomores-ops/headers-20261204/` (root-only). Keep until the headers run is no longer needed for rollback.
- Preview DB backup timers, checked read-only at 13:31 KST: `preview-db-review-backup.timer` and `preview-db-review-restore-check.timer` active. Last runs succeeded (exit 0) at 11:19 KST; newest dump and its `.sha256` present. Next: backup 5 Dec 04:26 KST, restore check 6 Dec 04:55 KST.

## Write log

One line per VPS write, newest first. Deploy times below come from the deploy log names on the host (`/var/log/sophomores-deploy/<target>/`, UTC), checked read-only on 6 Dec 2026.

- 6 Dec 2026, 16:32 KST (coordinator; staged at `/home/deploy/courtney-ops-g2c` from main `c6ebe8227`; installer `ac3cca99e5dc…`, sentinel `7cbcc566e3e0…`, confs `17989dd4…`/`c8a5e591…`): installer G2 `--check` PASS (`run-20261206T073217Z`), `--apply` PASS rc 0 (`run-20261206T073218Z` under `/var/lib/sophomores-ops/nfc-edge-g2-20261206/`; receipt notes `nolog:sophomores-review-pg`). Then `nfc-sentinel-check.sh`: PASS, 60/60 cases, 0 hits in the nginx files, nginx and app docker logs and the journal. Health 200 on apex, shop and preview. Earlier the same afternoon, with nothing left changed: `run-20261206T071933Z` `--check` FAIL (logrotate skipped the group-writable folder; fixed in #80), and `run-20261206T072534Z` `--apply` FAIL at the sink scan (`sophomores-review-pg` has log driver none; fixed in #81), which restored both baselines and took the new drop-in back out.
- 6 Dec 2026, 15:36 KST (coordinator; staged at `/home/deploy/courtney-ops-g` from `1d9330c8f`, G `2e613826ce5d…`, sentinel `ef9029057b84…`, conf `5827dc0dc54e…`; started after an idle key-job tick): installer G `--check` CHECK PASS (run `run-20261206T063619Z`), `--apply` PASS rc 0 (run `run-20261206T063624Z` under `/var/lib/sophomores-ops/nfc-edge-20261206/`: receipt, `conf.orig`, manual recovery in the receipt). Health 200 on apex, shop and preview after. Then `nfc-sentinel-check.sh`: FAIL rc 1 (56 cases, 54 passed; 1 hit in nginx files, 0 in docker logs and the journal; 7 forwarded). G left live; the sentinel was not re-run (each run writes its marker again).
- 6 Dec 2026, 14:32 KST (coordinator): release `1d9330c8f` deployed to preview (app image `78bf3c2f…`, key-grant image `841a476c…`). Production stays `1d94bb819`.
- 6 Dec 2026, 14:20 KST (coordinator): release `c7f73e1c3` deployed to preview (app image `d7d5399c…`, key-grant image `0e3c00bf…`).
- 6 Dec 2026, 14:11 KST preview, 14:13 KST production (coordinator): release `1d94bb819` deployed (app image `091ab5e4…`, key-grant image `bb2d901e…`).
- 6 Dec 2026, 13:44 KST (coordinator): release `3121f705d` deployed to production (app image `d5389149…`, key-grant image `b5fb0f75…`); rollback target `4376ecc4d`.
- 6 Dec 2026, about 04:04 KST (coordinator): release `4376ecc4d` deployed to preview and production (app image `ba51213c…`, key-grant image `3537fa95…`); member status answered 200.
- 6 Dec 2026, before 04:04 KST (coordinator): `sophomores-deploy-swap` replaced by PR #57's file (`a23fe1c7…`) after the live file was verified as `e27e510a…`; the previous file is kept at `/var/lib/sophomores-ops/production-20261206-phonemode/sophomores-deploy-swap.e27e510a.bak`.
- 6 Dec 2026, 03:40 KST (coordinator): release `95201a183` deployed to preview and production (app image `55e4400e…`, key-grant image `d3fa2ace…`); the new member-status check answered 200.
- 6 Dec 2026, 03:22 KST (coordinator): `sophomores-deploy-swap` replaced by PR #51's file (`e27e510a41e3`); the previous file (`3fa199d8a514`) is kept at `/var/lib/sophomores-ops/production-20261206-phonemode/sophomores-deploy-swap.3fa199d8.bak`.
- 6 Dec 2026, after 03:32 KST (times not recorded in this lane; attended runs by the coordinator, staged at `/home/deploy/courtney-ops-f4`, run folders under `/var/lib/sophomores-ops/key-job-production-20261206/`): installer F from `aa9546db4`. `--check` clean: production 0 intents; preview and production nonce fences 0; chain 137, signer nonces 2/2; POL 1.8637; the tick's preflight passes. `--apply` PASS: DBNET `sophomores-production-db`, production read role created, production receipt complete (0 intents), timer left disabled. `--go-live`: timer enabled and active; 4 ticks `outcome ran` since. The recovery recipe is `RECOVERY.txt` in the apply run folder; `apply-backup.ref` (in the folder above the run folders) names the verified apply backup.
- 6 Dec 2026, 03:32 KST: installer F `--check` from `df62cf882` stopped (`queue-read.env` absent on preview). Nothing changed; fixed in `aa9546db4`.
- 6 Dec 2026 (time not recorded in this lane; coordinator): `PHONE_VERIFICATION_MODE=disabled` appended to `/etc/sophomores/production/app.env` (backup `/var/lib/sophomores-ops/production-20261206-phonemode/app.env.bak`), then release `e1d05f022` deployed; member status 200.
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
