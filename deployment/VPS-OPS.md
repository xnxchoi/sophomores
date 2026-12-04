# Preview VPS operations

Current state of the VPS (containers, scripts, locks, networks) is in [VPS-STATE.md](VPS-STATE.md); the write log is there too.

**Host:** `hideawayseoul.com` (Ubuntu 24.04, 3.9 GiB). It serves preview.sophomores.co, the retired Hideaway holder page and the key-grant job.

**Access:** as `deploy`, with its SSH key, then `sudo`.

**Last verified:** 4 Dec 2026 by Hardy (Hardening). Every command below was run on the box that day unless it says otherwise.

## SSH and recovery

**Owner, 4 Dec 2026:** keys only, no root. Password login is off for every user, `PermitRootLogin no`, and the ITEASY password web console no longer works. Recovery goes through the provider's rescue console.

- **`/etc/ssh/sshd_config.d/00-sophomores-keys-only.conf`** (from `deployment/ops/sshd-00-sophomores-keys-only.conf`) sets `PermitRootLogin no`, `PasswordAuthentication no`, `KbdInteractiveAuthentication no` and `AuthenticationMethods publickey`.
  - sshd keeps the first value it reads for each keyword, and this file loads first.
  - So `50-cloud-init.conf` cannot turn passwords back on, even if cloud-init rewrites it. It said `PasswordAuthentication yes`, and that had silently overridden the old hardening file for every user.
- **`99-hideaway-hardening.conf`** keeps its limits: `MaxAuthTries 3`, no forwarding, idle timeout. Its `Match User root` password block is removed. The originals are kept as `*.bak-20261204`, next to the edited files.
- **fail2ban** still guards ssh.
- **Check the effective config:**

  ```sh
  sudo sshd -T -C user=root,host=x,addr=203.0.113.9 | grep -E '^(permitrootlogin|passwordauthentication|authenticationmethods) '
  ```

  It must show `no`, `no`, `publickey`. Run it for `user=deploy` too.
- **Keys:** `deploy` has one authorized key, shared by the agent sessions. If the owner sends a second, personal key, it goes into `/home/deploy/.ssh/authorized_keys`, one line, kept 0600.
- **Changing sshd safely:**
  1. Keep one session open.
  2. Run `sudo sshd -t`.
  3. Run `sudo systemctl reload ssh`.
  4. Prove a **new** key login as `deploy` from another terminal before closing the old session.
- **Locked out (no working key):** use the ITEASY control panel's rescue or recovery console, from the owner's account. Mount the disk and put a key into `/home/deploy/.ssh/authorized_keys`, or revert the drop-in. This path is the provider's and has not been exercised.

## Preview database backup

**Database:** `sophomores_preview` (owner role `sophomores_preview`), in container `sophomores-review-pg` (PostgreSQL 16).

**Script:** `deployment/ops/preview-db-backup.sh`, installed as `/usr/local/sbin/sophomores-preview-db-backup` (root 0700).

| Unit | When | What |
| --- | --- | --- |
| `preview-db-backup.timer` / `.service` | nightly, 04:15 KST (± 5 min), `Persistent=true` | `pg_dump -Fc` inside the container, streamed to `/var/backups/sophomores-preview/sophomores_preview-<UTC>.dump` with a `.sha256`. It is kept only after `pg_restore --list` reads it whole. |
| `preview-db-restore-check.timer` / `.service` | Sundays, 04:45 KST | Restores the newest dump into the scratch database `sophomores_preview_restore_check`. It checks that the table count equals the dump's list and that the latest migration equals live, then drops the scratch database. |
| `preview-db-review-backup.timer` / `.service` | nightly, 04:25 KST (± 5 min), `Persistent=true` | `pg_dump -Fc` of `sophomores_review` (126 tables, incl. the `canonical_member` and `phone_verification` schemas) with the same checks, into the same folder as `sophomores_review-<UTC>.dump`, and the same encrypted off-host copy. |
| `preview-db-review-restore-check.timer` / `.service` | Sundays, 04:55 KST | Restores the newest review dump into `sophomores_review_restore_check` and compares tables and the latest migration with the live database, then drops it. |

- **Files:** root 0600, in a root 0700 folder.
- **Retention:** 14 days. Older dumps are removed only after a successful backup, and the newest 14 are always kept.
- **Run either check now:**

  ```sh
  sudo systemctl start preview-db-backup.service      # or preview-db-restore-check.service
  sudo journalctl -u preview-db-backup.service -n 5 --no-pager
  ```

- **First run, 4 Dec 2026:**
  - the backup PASSed: `sophomores_preview-20261203T171816Z.dump`, 738 KB;
  - the restore check PASSed: 169 tables, latest migration `20261203_165502_interface_copy`, the same as live;
  - the scratch database was dropped.
- **Failure mail:** both units have `OnFailure=preview-db-backup-alert@%n.service` (`deployment/ops/preview-db-backup-alert.sh`, installed as `/usr/local/sbin/sophomores-preview-db-backup-alert`).
  - It mails the owner through the key-grant alert mailbox (Zoho SMTP, same settings file), at most once an hour per unit.
  - The SMTP password goes to curl through a 0600 netrc in the unit's runtime folder, never on a command line.
  - Test it: `sudo systemd-run --wait --collect -p RuntimeDirectory=preview-db-backup-alert-test -E ALERT_TEST=1 /usr/local/sbin/sophomores-preview-db-backup-alert preview-db-backup.service`. A test mail went out on 4 Dec, and SMTP accepted it.
- **Off-host copy:**
  - After each kept dump, the backup also encrypts it with age, with the same retention.
    - It encrypts in a root-only staging folder (`/var/backups/sophomores-preview/.stage`, via `mktemp`).
    - It moves the finished file into `/var/backups/sophomores-preview-outbox` (root:deploy 0750, files root:deploy 0640). deploy can read and pull from there but cannot write, so no part of the path is deploy-controlled.
  - The recipient is in `/etc/sophomores/preview-backup-recipients.txt`, public key only: the owner's `hideaway-20261011.agekey` identity on his Mac.
  - A failed encryption fails the run, so the alert fires.
  - **The Mac pulls the outbox** with `deployment/ops/pull-preview-backups.sh`, and fetches each new file into `.incoming/`.
    - It promotes a file only after the **whole** file decrypts. age authenticates every chunk and the end of the stream, so a truncated or altered file fails.
    - The plaintext must also read as a complete pg_dump: `pg_restore -f /dev/null` reads the whole archive, data blocks included, and anything left is drained, so age always reaches the end of the stream. Both exit statuses must be 0. pg_restore is required (Homebrew `libpq`).
    - The plaintext only passes through a pipe. A file that fails to fetch, verify or be promoted is dropped and fetched again on the next run, and the run exits non-zero.
    - It keeps 60 days in `~/Backups/Sophomores-preview` (0700) and logs to `pull.log` there.
  - **Run 4 Dec:** the fixed backup script is installed; one backup PASSed into the new outbox, and one pull ended `pulled 1 new, failed 0`.
    - The first version's outbox, `/home/deploy/backup-outbox`, is removed. Its one file had already been pulled and verified on the Mac.
  - **To run it daily** (10:00, at login, and after a missed sleep), install the LaunchAgent once on the Mac:

    ```sh
    install -m 700 deployment/ops/pull-preview-backups.sh ~/.local/bin/sophomores-pull-preview-backups
    install -m 644 deployment/ops/co.sophomores.preview-backup-pull.plist ~/Library/LaunchAgents/
    launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/co.sophomores.preview-backup-pull.plist
    ```

  - Keep a second copy of the age identity: it is the only key that opens these copies and the Hideaway backups.
- **Review database (added 4 Dec 2026, branch `hardening/preview-db-review-backup-20261204`):** `sophomores_review` is dumped by the review units above. It holds personal data (the member and phone-verification schemas). Its off-host copy is age-encrypted to the owner's key, like the preview dumps, and kept 60 days on the Mac. **Owner approval, 4 Dec 2026: "Yes, 60 days on the Mac".** The copy is personal data and is encrypted to the owner's key; it is kept 60 days on the Mac, as the preview dumps are.
- **Install (VPS, needs Courtney's go):** install `preview-db-backup.sh` and the updated `preview-db-backup-alert.sh` to `/usr/local/sbin`, the four review units to `/etc/systemd/system` (`preview-db-review-backup.{service,timer}`, `preview-db-review-restore-check.{service,timer}`), `systemctl daemon-reload`, enable both review timers, then run the review backup once: `sudo systemctl start preview-db-review-backup.service`, check `Result=success`, and `sudo systemctl start preview-db-review-restore-check.service`. The Mac pull picks up `sophomores_review_*.dump.age` with the same script.

### Install the fixed backup script

From the repository root on the Mac, at this branch's head:

```sh
scp deployment/ops/preview-db-backup.sh hideawayseoul.com:/home/deploy/hardy-vps-20261204/
ssh hideawayseoul.com 'sudo install -m 700 -o root -g root /home/deploy/hardy-vps-20261204/preview-db-backup.sh /usr/local/sbin/sophomores-preview-db-backup \
  && sudo systemctl start preview-db-backup.service; systemctl show -p Result --value preview-db-backup.service; \
  sudo journalctl -u preview-db-backup.service -n 6 --no-pager -o cat; ls -la /var/backups/sophomores-preview-outbox/'
bash deployment/ops/pull-preview-backups.sh; tail -4 ~/Backups/Sophomores-preview/pull.log
```

It passes when:
- `Result` is `success`;
- the journal shows both PASS lines (the dump, and the encrypted copy in `/var/backups/sophomores-preview-outbox`);
- `pull.log` ends `pulled 1 new, failed 0`.

### Restoring the live preview database

**Drilled 4 Dec 2026** into a scratch database with these exact commands:
- 169 tables, all owned by `sophomores_preview`;
- the user and order counts equal live;
- the drill database was dropped.

Run as `deploy`:

```sh
F=sophomores_preview-<UTC>.dump                       # pick one: sudo ls /var/backups/sophomores-preview/
sudo sh -c "cd /var/backups/sophomores-preview && sha256sum -c $F.sha256"
sudo systemctl start preview-db-backup.service        # 1. keep a dump of the state you are replacing
sudo docker stop sophomores-review-<live>              # 2. stop the app (the name in /etc/sophomores/preview/deploy.conf)
P() { sudo docker exec -i sophomores-review-pg sh -c 'exec psql -U "$POSTGRES_USER" -X -v ON_ERROR_STOP=1 -d "$0" "$@"' "$@"; }
P postgres -c "DROP DATABASE sophomores_preview WITH (FORCE)"
P postgres -c "CREATE DATABASE sophomores_preview OWNER sophomores_preview"
sudo cat /var/backups/sophomores-preview/$F | sudo docker exec -i sophomores-review-pg \
  sh -c 'exec pg_restore -U "$POSTGRES_USER" -d sophomores_preview --exit-on-error --single-transaction'
sudo docker start sophomores-review-<live>             # 3. start the app again; check /api/health/ready
```

- If the dump is older than the running image's newest migration, migrate the restored database before step 3: `payload migrate:status` and `payload migrate` in the key-grant image, on the DB network with the app env, as in "Deploy: migrate, then swap". Do not use `sophomores-deploy-release` for this: it also swaps the app.
- To look at old data without replacing live, restore into another name, as the restore check does, and drop it afterwards.

## Deploy: migrate, then swap

- `sophomores-deploy-swap` never migrates. Migrations run from the key-grant image, which carries `src/` (with `src/payload/migrations`) and `node_modules`. The app image (standalone `server.js`) cannot migrate.
- **One ordered command does both:** `sophomores-deploy-release <target> <app digest> <migrate digest>` (`deployment/ops/deploy-release.sh`, installed as `/usr/local/sbin/sophomores-deploy-release`, root 0755). It stops at the first failure, and the swap never runs after a failed migration:
  1. takes the target lock (the same lock file the swap uses) and holds it until the run ends; refuses while a state file is unresolved;
  2. pulls both images and refuses unless both carry the same release label (`org.opencontainers.image.version`, the commit SHA). The key-grant image gets its label from `build-key-grant-image.yml`, so an image built before that change has none and is refused: rebuild it from the release commit;
  3. backs up the target database: it starts `BACKUP_UNIT`, requires `Result=success`, then requires a dump newer than the one before the run that verifies against its `.sha256`;
  4. runs `payload migrate:status`, `migrate`, then `migrate:status` in the migrate image (exactly `MIGRATE_IMAGE_REPO@sha256:<64 hex>`) on `MIGRATE_NETWORK` with the target's app env and no stdin; each container is removed afterwards, also on timeout;
  5. runs `sophomores-deploy-swap <target> <app digest> --lock-held` with the lock still held. The swap does not take the lock again; it refuses if nothing holds it. Its readiness gate still rolls back an app whose migrations are missing.
- **The order is always migrate first, then the app.** New code expects the new columns, and additive migrations are safe for the old app.
- **Migrations must stay additive and compatible with the serving image.** When the swap rolls back, the previous app keeps serving on the migrated database; a destructive or renaming migration breaks it. Review every migration on that basis before it ships.
- No deploy, swap or recovery can overlap the run: the one lock covers backup, migrate and swap.
- **Manual release (operator, on the VPS):** the fourth argument is the caller's branch, the ref of the deploy run that built the images. For a release of a `main` build, use `refs/heads/main`. cosign pins the certificate's ref claim to it, so a digest built on another branch is refused.
  ```
  # public GHCR packages: no token. For a private package, pipe the read token on stdin (never as an argument):
  sudo /usr/local/sbin/sophomores-deploy-release preview \
    ghcr.io/xnxchoi/sophomores@sha256:<app digest> \
    ghcr.io/xnxchoi/sophomores-key-grant@sha256:<migrate digest> \
    refs/heads/main
  ```
  The release refuses production from any ref but `refs/heads/main`. The previous script is kept as `/usr/local/sbin/sophomores-deploy-release.bak-20261204-1210`.
- **Provenance on the privileged path (cosign keyless, 4 Dec 2026):** both build workflows attest each pushed digest (`build-image.yml`, `build-key-grant-image.yml`) with a release predicate (commit, workflow ref, run). `deploy-release` checks the app and migrate digests before the backup in two cosign calls. One `verify-attestation` call per digest, with this repository, GitHub's OIDC issuer, the identity regexp, and the certificate's ref claim pinned to the caller: the deploy run's branch (`refs/heads/<branch>`, passed by `deploy.yml` as the fourth argument; production must be `refs/heads/main`). cosign matches the ref claim exactly, so a branch is pinned by value, not by pattern (a regex is refused, tested). The same call is pinned to the release label with `--certificate-github-workflow-sha`, and its own output must carry every statement for the digest with that commit; a statement without a commit, or with another one, is a refusal. The label is the trust anchor only through cosign's certificate check, never by itself. cosign v3.1.6 is installed at `/usr/local/bin/cosign` (sha256 `318a99ade4156a0c4113aa983b46c0a0830fa7896a096c63121ee47b610a94c6`, checked against the release's checksum file). Tested on real builds from branch `hardening/provenance-cosign-20261204` (head `bb0a84ea4`): app image `sha256:9de45bfe…` and key-grant image `sha256:d0759c6b…` both verify for the commit; a pre-provenance key-grant image (`7ffd5861…`) is refused. Open after landing: rerun the same on a build of `main`, and the reusable app-build path through `deploy.yml` (its identity is accepted by the regexp, not yet exercised).
- Re-running after a failure is safe: every step checks again, and `migrate` on a migrated database changes nothing.

Run it as `deploy` on the VPS. The registry token is optional (a public package needs none); for a private package, pipe a `read:packages` token on stdin:

```sh
# 1. The key-grant image for this release (take the digest from the run summary).
gh workflow run build-key-grant-image.yml --ref <branch or main>
# 2. Back up, migrate, then swap, in that order.
sudo sophomores-deploy-release preview <app image digest> <key-grant image digest>
```

- The key-grant image should be built from the same commit as the app image. If it is older, the readiness gate rolls the app back, and the database stays where the migration left it: safe, because migrations are additive.
- Before the first use, the release script, its sudoers line and the `MIGRATE_*`/`BACKUP_*` conf keys must be installed (GITHUB-DEPLOY.md, "What goes on the VPS"). Until then the call fails before anything runs.

**Readiness is checked by the swap.**
- Besides liveness (`/api/health`, which touches nothing), the swap requires the candidate's `/api/health/ready` to answer 200 before it moves the alias.
- 200 means `SELECT 1` works and every migration the image ships is applied. Extra applied migrations are fine: migrations are additive, so a database migrated ahead still serves an older image.
- A 503 means not ready, and the swap rolls back to the previous container.
- **Rollback target readiness (before the switch):** the swap checks that the previous container still answers `/api/health/ready` for its own release, so a failed switch restores a container that can take traffic. If the previous release predates that route (404), the check falls back to liveness and the swap log says so. If the previous container is not ready, the swap logs a WARNING and switches anyway: the candidate has already passed its own checks, and blocking would stop a fix when the current release is the broken one.
- The response is only `{ok, release}`. The reason goes to the app's log only: the event is `readiness_failed`, and its reason is `database_unreachable` or `migrations_missing` with the missing names.
- When it rolls back, the swap writes the candidate's last 80 log lines into the root-only swap log (`/var/log/sophomores-deploy/<target>/`).
- `src/proxy.ts` lets exactly a GET or HEAD of `/api/health` and of `/api/health/ready` (no query) through the preview gate, so the swap can reach the candidate.
- The previous container is restored on liveness alone (follow-up: readiness for it too).
- **Install order:** the readiness swap goes onto the VPS (`/usr/local/sbin/sophomores-deploy-swap`) only once an image that has `/api/health/ready` is the one being deployed. An image without the route would answer 404 and be rolled back.
- **Installed 4 Dec 2026 (09:27 KST)** from main `251a7e23a` (sha256 `2cee40a4…`), after preview was running `251a7e23a`. The previous copy is kept as `/var/lib/sophomores-deploy/sophomores-deploy-swap.prev-20261204`; `sophomores-deploy-recover` still points to the installed script.
  - No-op check, with no swap run: the swap's own `healthy()` and `ready()` probe commands, run against the live container with its release, both exit 0. The ingress URL names the same release.

## Preview response headers (audit, 4 Dec 2026)

Checked against the **live effective config** (`nginx -T` on the VPS, read-only). The preview subset is committed as evidence: `docs/qa/preview-headers/nginx-effective-preview-20261204.txt`. The full dump also holds the public and Hideaway sites, so it stays on the owner's side.

- nginx rule: an `add_header` in a location replaces every server-level `add_header` for that location. A location with no `add_header` inherits all of them.
- The shared server set (`/etc/nginx/headers.conf`, included by every server through `ssl.conf`) carries `Content-Security-Policy: default-src * 'unsafe-inline' 'unsafe-eval' data: blob:`, a site-wide starter policy. It must not reach preview responses.
- **CSP owner: the app.** Next sets CSP per route: `src/proxy.ts` (auth pages), `src/lib/preview-auth/auth.ts`, `src/lib/nfc/page-request.ts`, `src/lib/nfc/tap-entry.ts`. nginx sets no CSP on any client-facing preview location. nginx cannot issue per-request nonces, so route policies come from the app. An app-wide CSP for the other pages is open, an owner policy choice.

Inventory (live `sophomores-preview.conf`, every location that answers a client):

| Location | Before | Result |
| --- | --- | --- |
| 80 `^~ /.well-known/acme-challenge/` | no `add_header`: inherited the site-wide CSP (a 404 showed it live) | fixed: preview set, no CSP |
| 80 `/` (`return 301 https://$host`; covers `preview.` and `shop.preview.`) | no `add_header`: inherited the site-wide CSP | fixed: preview set, no CSP |
| 443 `~ ^/ar(?:/|$)` (AR trial) | no `add_header`: inherited the site-wide CSP and `Referrer-Policy: no-referrer-when-downgrade` | fixed: preview set, no CSP |
| 443 `= /api/session`, `= /api/session/logout`, `~ ^/api/media`, `^~ /__sophomores_cms_small/`, `/api/`, `= /vault`, `/vault/`, `/` | declared the preview set without CSP | already OK |
| 443 `= /api/session/verify` (internal `auth_request`; an external request gets its 404) | inherited the site-wide CSP on that denial | fixed: preview set, no CSP (`sophomores-preview.conf:80`) |

Verification (nginx 1.27, live file with stub shared includes, before and after): `nginx -t` passes on both. The ACME 404 and both port-80 redirects carried the site-wide CSP and `no-referrer-when-downgrade` before the fix, and carry the preview set with no CSP after. The `/ar` change is checked by `nginx -t` only; it needs the live upstream.

- **Repo and live file:** the repo copy `deployment/ops/sophomores-preview.conf` is now the live REVIEW CANDIDATE v3 (committed read-only from the container after a secret scan), plus these fixes. Until these fixes are on the VPS, the live file differs from the repo. Install by hand with the nginx locks (realip runbook), after the review.
- **Shared headers.conf (proposal, not applied):** it serves other sites on the host, which the owner has retired to a 503 holder. A strict static-page policy is the proposed value: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'`. It changes a VPS-shared file: apply it only after review, with Courtney's go.
- **Open, not here:** an app-wide CSP for the preview's other pages (owner baseline; routed to a mechanism lane, Report-Only first).

## Shared headers.conf (tightened CSP, 4 Dec 2026, not yet installed)

- The shared `headers.conf` is part of the nginx image (`/etc/nginx/headers.conf` inside the `nginx` container, project `theestate`); it is not a bind mount, and it is not in git until this change. Baseline: 41 lines, sha256 `c9b88fa5c3621cbfec1a0c3d4d21d1aff33d60554208c5ab5b6fbc98a379abbf` (kept as `deployment/ops/nginx/headers.conf.baseline-c9b88fa5`).
- The change is one line: `Content-Security-Policy` goes from `default-src * 'unsafe-inline' 'unsafe-eval' data: blob:` to `default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'`. Inheritors: the retired 503 holders (Hideaway, LOST: plain text, no scripts, no inline styles) and the public host's 404s. Preview is not affected: every client-facing preview location declares its own headers (see "Preview response headers"). Tested with nginx 1.27: the 503 carried the wide policy before, the restricted one after.
- **Reviewed file:** `deployment/ops/nginx/headers.conf`, 43 lines, sha256 `bb137d8077028e828fdf351ba09a64c176e34a562017af0f04fbe29cfa965241` (the baseline is 41 lines; the diff adds two comment lines and the one CSP change).
- **Where the shared set reaches responses (`nginx -T` on the VPS, read 4 Dec; the full dump stays on the VPS, the committed evidence is the preview subset only):** the http block includes it (every server that declares no `add_header` inherits it). Each TLS server also includes `ssl.conf`, which includes it again at server scope. A location that declares any `add_header` drops the whole inherited set, so it sends none of it.
  - Retired sites, after the change: 80 redirects for `hideawayseoul.com`, `www.hideawayseoul.com`, `lostinseoul.com`, `www.lostinseoul.com` (inherit the restricted policy); 443 `www.*` 301s (ssl.conf); the 503 holder (`hideawayseoul.com lostinseoul.com`, ssl.conf): `/` and the catch-all inherit it; `/media|users|assets|track_media` (`add_header` Cache-Control and X-Cache-Status), `/_next/image` and `/api/notifications/stream` (X-Accel-Buffering) declare their own headers and send no shared set, before or after.
  - Public host, after the change: 80 `308` redirect (http scope) and the two 443 `return 404` servers `sophomores.co www.sophomores.co` and `shop.sophomores.co` (ssl.conf) inherit the restricted policy. They carried the wide one before.
  - Preview: every client-facing location declares its own set without CSP (the table above). Unchanged.
- **Install (only after two PASS reviews, a window, and Courtney's go):** `deployment/ops/one-shot/20261204-headers-csp.sh` (fail-closed, same shape as the preview one-shot). It takes the staged file as its argument and checks its sha first. Order:
  1. refuses in the certbot window (02:30–03:30 KST) and the backup window (04:10–05:00 KST); refuses while a `key-grant*` unit is `activating`; takes locks 8 (`sophomores-preview.lock`) and 9 (`hideaway-nginx-tls.lock`);
  2. captures the active `live.json`, the image id and `docker inspect`, and records the status and CSP inventory of every retired and public URL above in `$RUN/inventory.before.txt`;
  3. **prevalidates** the candidate compose (the same file plus the `:/etc/nginx/headers.conf:ro` mount) with `docker compose config -q` and `nginx -t` in a one-off nginx container. The one-off copy drops nginx's pinned `ipv4_address` (`172.29.13.2`), so it cannot collide with the running container. `--project-directory` keeps relative paths on the live directory. Nothing running has changed yet;
  4. installs the candidate as the live file, recreates nginx with `up -d --no-deps --pull never nginx`, pinned to the captured image id (`$RUN/pin.json`, an override; a moved tag cannot be started), and checks the container's `headers.conf` sha, `nginx -t`, the status smoke (both 503 holders, preview 401/303/200/200, public 404s, `key-grant-tick.timer` active) and the CSP smoke (the two 503 holders carry exactly the restricted policy; every retired and public response is absent or restricted, never wide; preview carries none). It writes `$RUN/inventory.after.txt`;
  5. any failure after the recreate starts restores the captured `live.json.orig` byte for byte. It first checks the restored file's sha against the recorded pre-change sha and refuses to recreate on a mismatch (loud FAILED line, no recreate). Otherwise it recreates nginx pinned to the image id, then checks the image id, the baseline `headers.conf` sha in the container, `nginx -t` and the status smoke.
- **Rollback by hand**, if the script's own restore cannot finish: write `$RUN/live.json.orig` back into `live.json` with `cat` (never `mv`), run `docker compose --project-directory /var/lib/sophomores-ops/shop-https-20261202 -p theestate -f live.json up -d --no-deps nginx`, then check the image id, `nginx -t`, and the 503 and preview statuses.
- **Installed:** 4 Dec 2026, 11:56 KST, by Hardy under Courtney's go. Run folder `/var/lib/sophomores-ops/headers-20261204/run-20261204T025622Z/` (`receipt.txt`, `inventory.before.txt`, `inventory.after.txt`, `prevalidate.txt`, `live.json.orig`). Image pinned to the captured id `sha256:88227e2b…`; `headers.conf` sha `bb137d80…` inside the container.

## Client address and nginx's app-side address

**Applied 4 Dec 2026, 10:28–10:29 KST**, after two reviewers passed round 4 (ctx_6e07f08117c9, ctx_40657bdd529b) and the owner said "One last round, then apply". The scripts that ran are kept as-is in `deployment/ops/one-shot/`. Their reasoning, evidence and tests are in the hardening packet `realip-pin-20261204`.

**Real-IP trust removed** (`20261204-realip-drop.sh`, PASS):
- `production.conf:25` (`include /etc/nginx/cloudflare.conf;`, http scope) is commented out.
  - It made every vhost, preview included, take `$remote_addr` from `CF-Connecting-IP` when the TCP peer was in a Cloudflare range.
  - No vhost is behind Cloudflare: all names resolve to the origin, and the name servers are Spaceship, ksdom.kr and kscloud.kr.
  - The owner set up a free Cloudflare service in The Hideaway days. Nothing uses it now.
  - Cloudflare-range peers do reach the origin directly: 139 of 300,000 log lines between 28 Oct and 3 Dec.
- `production.conf:136` (the Hideaway upstream): `X-Forwarded-For` is now `$remote_addr`, not the appended chain. That upstream is only the 503 holder.
- **The file must keep its inode.** `/home/deploy/thehideaway/nginx/sites-enabled/production.conf` is a single-file bind mount. Edit it only by writing into the open file (the script uses one descriptor), never `sed -i` or `mv`. `/home/deploy/thehideaway` is a git checkout and this file has local changes: a `git checkout` or `git pull` there would bring the Cloudflare include back.
- Effective config: no `real_ip_header` or `set_real_ip_from` is active.
- Spoofed probes (`CF-Connecting-IP: 203.0.113.77`, `X-Forwarded-For: 198.51.100.9`) log the real peer before and after:
  - from the Mac: `14.39.22.40 … "hardy-realip-mac-before-…"` and `14.39.22.40 … "hardy-realip-mac-after-…"`;
  - from the VPS: `58.229.253.225` both times.
- Baseline and receipt: `/var/lib/sophomores-ops/realip-20261204/20261204T012812Z/`.
- **Rollback** under both locks (`/run/lock/sophomores-preview.lock`, `/run/lock/hideaway-nginx-tls.lock`): write `production.conf.orig` back into the same inode, then `docker exec nginx nginx -t` and reload.

**nginx pinned on the nginx-to-app network** (`20261204-pin-nginx-ingress.sh`, PASS):
- `sophomores-review-ingress` (internal, `br-sph-ing13`, 172.29.13.0/24, gw .1) was recreated with `--ip-range 172.29.13.128/25`. nginx is attached with a fixed `172.29.13.2`, outside that range, so no other container can be given it.
- nginx's Compose file `/var/lib/sophomores-ops/shop-https-20261202/live.json` now lists the network with `ipv4_address: 172.29.13.2`. The next `compose up` for project `theestate` will recreate nginx because the config changed. Run it in a window.
- **Staging only, not authentication.** The app is not on this network yet, and `TRUSTED_PROXY_PEER_ADDRESS` is unset.
- The later step 2c belongs to the Auth Module Worker and gets its own review:
  - `APP_NETWORK=sophomores-review-ingress` and the trust setting are applied with their deploy;
  - this happens only after they verify, on the server, the TCP peer the app observes, the app's membership of this bridge, and that no other path (the DB, egress or host networks) can reach the app with that source.
- What the pin relies on: nginx and the app share exactly one network. A second shared network would make the peer ambiguous.
- Baselines and receipt: `/var/lib/sophomores-ops/pin-20261204/20261204T012920Z/`.
- **Rollback:** under both locks, recreate the network from `network.before.json` with no range, reconnect nginx dynamically, and write `live.json.orig` back (checking its sha256).

**After both:** preview `/` 401, `/ar/` 303, `/api/health` 200, `/api/health/ready` 200; hideawayseoul.com and lostinseoul.com/lostinseoul 503; sophomores.co 404; `key-grant-tick.timer` active with the 10:29 tick clean; `systemctl --failed` empty.

## Containers

**Removed 4 Dec 2026:** seven October preview containers that nginx no longer routed to:
- `sophomores-preview-app`
- `sophomores-preview-auth`
- `sophomores-preview-field-20261022`
- `sophomores-preview-next-20261017`
- `sophomores-preview-refresh-20261019-r2`
- `sophomores-preview-ui-20261018`
- `sophomores-review-d7409895`

Their `docker inspect` JSON is in `/var/lib/sophomores-ops/stale-previews-20261204/`. Their images and volumes are kept: `sophomores-review-media`, `review-d7409895-phone-health`.

**Kept:** `sophomores-preview-ar`. nginx still routes `/ar/` to it (the "isolated AR trial" block in `sophomores-preview.conf`).

## Updates and reboot

- **4 Dec 2026:**
  - The 19 pending security updates were installed with `NEEDRESTART_MODE=l`, so no service or container restarted.
  - The kernel is installed but not running: `6.8.0-137` runs, `6.8.0-151` waits. So does the new libc, and needrestart lists ssh, journald, fail2ban and dbus.
  - A reboot completes the update, and it needs the owner's go.
- **Reboot procedure.** It keeps the key-grant tick whole and its gap short (KEY-GRANTS.md: a stop of more than about 8.5 minutes can leave a receipt past the 256-block cap).
  1. Choose a time outside 02:30–03:30 KST (certbot) and 04:10–04:50 KST (backups), with no deploy running. `/var/lib/sophomores-deploy/preview/state.json` must not exist.
  2. `sudo systemctl start preview-db-backup.service` and check its PASS line.
  3. `sudo systemctl stop key-grant-tick.timer`. This stops future ticks without touching a running one. Wait until `systemctl is-active key-grant-tick.service` is not `active` and `sudo docker ps -q -f name=key-grant-tick` is empty.
  4. `sudo systemctl reboot`.
  5. **After boot,** as `deploy`:
     - `uname -r` is `6.8.0-151-generic`;
     - `systemctl is-active key-grant-tick.timer` is active (the timer is enabled; the fence restore runs before Docker), and the next tick's journal line is clean;
     - the containers are back (`unless-stopped`);
     - preview answers 401 on `/`, 303 on `/ar/` and 200 on `/api/health`;
     - the Hideaway names answer 503;
     - `sudo sshd -T` is still keys-only;
     - `systemctl --failed` is empty.
- **Cleared before the reboot (4 Dec):**
  - three failed October one-shot preview units (`reset-failed`);
  - `systemd-networkd-wait-online`, which had failed on every boot since August. netplan waits for eth1–eth3, which have no carrier, so boot stalled 120 s. A drop-in, `/etc/systemd/system/systemd-networkd-wait-online.service.d/99-eth0-only.conf`, waits for eth0 only, and the unit now passes.
