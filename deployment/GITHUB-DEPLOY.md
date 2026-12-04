# GitHub deploy

Two workflows, both started by hand from the Actions tab until the first live cutover.

- **build-image**: builds the linux/amd64 image from the allowlisted snapshot and pushes it to
  `ghcr.io/xnxchoi/sophomores:<commit SHA>`. The run summary shows the image digest.
- **deploy**: puts an image on the VPS.
  - **preview** → preview.sophomores.co (internal). Leave *image* empty and it builds this commit and deploys it. No
    approval.
  - **production** → sophomores.co (public). Runs from `main` only. Give the *image* digest that preview ran; the same
    image is promoted. A passing preview deploy leaves a receipt named after that exact digest. Production accepts a
    receipt only from a successful, hand-started run of this repository's deploy workflow on `main`, at a commit in
    `main`'s history, then waits for your approval. A preview deployed from any other branch can't be promoted.
  - On the VPS, `sophomores-deploy-release` runs first: it backs up the target database, migrates it from the key-grant
    image given as *migrate_image* (its own stop-on-failure steps), then calls `sophomores-deploy-swap`. The two images
    must carry the same release label (the commit SHA), checked before the backup. The lock is held from the start
    to the end of the swap. A failed migration never swaps.
  - `sophomores-deploy-swap` starts the new container next to the old one, checks that `GET /api/health`
    answers 2xx with the new release and `GET /api/health/ready` answers 200 (the database answers and has at least the image's
    newest migration), and moves the app alias over. It passes only when the name and alias read back on
    the new container alone and the public path (nginx) reaches the new release. Any failure or interruption restores
    the old container and alias, then runs the same checks before it reports the rollback. It never runs migrations:
    the release step does, first ([VPS-OPS.md](VPS-OPS.md), "Deploy: migrate, then swap").
    Actions shows only step names and PASS/FAIL; logs stay on the VPS in `/var/log/sophomores-deploy/<target>/`.
  - Before each step the swap writes `/var/lib/sophomores-deploy/<target>/state.json` (root 0600: step, previous and
    candidate container ids, alias, image, releases). If the swap is killed outright (SIGKILL, lost connection to a
    hung host, reboot), that file stays. The next deploy refuses until `sudo sophomores-deploy-recover <target>` has
    run. Recovery restores the previous container, or finishes a swap that had already passed every check. It is safe
    to run more than once.

After the first live cutover, push-triggered preview deploys can be switched on by adding `push: branches: [main]`.

## What the owner adds on GitHub (Settings of xnxchoi/sophomores)

Each environment holds its own deploy key, so a workflow on another branch can't reach production. Repository-wide
secrets would be readable by any branch's workflow file, which skips the receipt check and the approval.

Repository variable: `DEPLOY_ENABLED` = `false` until both targets' VPS side below is installed; then `true`.

Environments (Settings → Environments), each with its own secrets and variables:

| Environment | Deployment branches | Secrets | Variables |
|---|---|---|---|
| `preview` | any | `DEPLOY_SSH_KEY` (key A), `DEPLOY_KNOWN_HOSTS` | `DEPLOY_HOST`, `DEPLOY_USER` = `deploy-preview` |
| `production` | `main` only; required reviewers: yourself | `DEPLOY_SSH_KEY` (key B), `DEPLOY_KNOWN_HOSTS` | `DEPLOY_HOST`, `DEPLOY_USER` = `deploy-production` |

- `DEPLOY_SSH_KEY`: the private half of an ed25519 key made only for that environment
  (`ssh-keygen -t ed25519 -f sophomores-deploy-<env> -N ""`). Use two different keys.
- `DEPLOY_KNOWN_HOSTS`: the VPS host key line (`ssh-keyscan -t ed25519 <vps-host>`), checked against the VPS's own
  fingerprint.
- `GHCR_READ_TOKEN` is optional. Leave it unset for a public package; for a private package, use a token
  with `read:packages` only so the VPS can pull the image.

## Provenance on the privileged path (cosign keyless, 4 Dec 2026)

Both build workflows attest each pushed digest with cosign keyless (GitHub OIDC). `sophomores-deploy-release` verifies the app and migrate digests on the VPS before any backup or migration: the attestation must be signed by this repository's build workflows through GitHub's OIDC issuer. Production accepts only a build of `main`. Preview accepts a build of the branch whose deploy run dispatched the release: the workflow passes its `github.ref` (a branch, never a tag or PR ref), and the certificate's ref claim must equal it exactly. A digest built on another branch is refused for preview. The signed commit must be the image's release label, and the certificate's own commit claim must match it too. Details, and the test evidence, are in [VPS-OPS.md](VPS-OPS.md), "Deploy: migrate, then swap".

## What goes on the VPS (Maintenance, on Courtney's GO)

1. Make two users, `deploy-preview` and `deploy-production`. Put key A's public half in `deploy-preview`'s
   `authorized_keys` and key B's in `deploy-production`'s. In sudoers, pin each user to its own target only:
   `deploy-preview ALL=(root) NOPASSWD: /usr/local/sbin/sophomores-deploy-release preview *` and
   `deploy-production ALL=(root) NOPASSWD: /usr/local/sbin/sophomores-deploy-release production *`. The deploy users call
   the release step only; the swap is run by it, as root. Remove any former direct grant for
   `/usr/local/sbin/sophomores-deploy-swap` from the deploy users' sudoers entries (`sudo -l -U deploy-preview` and
   `sudo -l -U deploy-production` must show only the release line), so the release is the only path.
2. Install `deployment/ops/deploy-swap.sh` as `/usr/local/sbin/sophomores-deploy-swap` and
   `deployment/ops/deploy-release.sh` as `/usr/local/sbin/sophomores-deploy-release` (both root, 0755). Install both
   before the sudoers line above takes effect.
3. For each target, write `/etc/sophomores/<target>/deploy.conf` (root, 0600) from the sealed launch spec:
   `APP_NAME`, `APP_NETWORK`, `APP_ALIAS` (the name the ingress proxies to), `ENV_FILE` (that target's root-0600 env
   file, for production `/etc/sophomores/production/app.env`), and `RUN_ARGS_FILE` (one extra `docker run` argument per
   line: media volume, the read-only CA mount, memory/cpu/pids limits, user and security options),
   `IMAGE_REPO` (`ghcr.io/xnxchoi/sophomores`; the swap refuses any image that is not exactly
   `IMAGE_REPO@sha256:<64 hex>`), plus the release step's keys: `MIGRATE_IMAGE_REPO` (`ghcr.io/xnxchoi/sophomores-key-grant`;
   only `MIGRATE_IMAGE_REPO@sha256:<64 hex>` is accepted), `MIGRATE_NETWORK` (the DB network: `sophomores-review-db` for
   preview), `BACKUP_UNIT` (`preview-db-backup.service`), `BACKUP_DIR` (`/var/backups/sophomores-preview`) and
   `BACKUP_GLOB` (`sophomores_preview-*.dump`). These are the preview values. Every one of these keys is required per
   target, with no default: production's values come from its own sealed spec and never reuse the preview ones. A
   missing key refuses the release before anything runs; and
   `INGRESS_HEALTH_URL` (that target's `https://<host>/api/health` through nginx; `INGRESS_CURL_OPTS` may add for example
   `--resolve <host>:443:127.0.0.1` to keep the check on this host).
4. Link `/usr/local/sbin/sophomores-deploy-recover` to the same file (`ln -s sophomores-deploy-swap ...`). It is for an
   operator after an interrupted deploy, not for the deploy user's sudoers entry.
5. First deploy of each target: put `BOOTSTRAP=1` on its own line in that target's `deploy.conf`. The swap then runs
   without a pipeline-built live container. If a container named `APP_NAME` exists, it is kept stopped as
   `APP_NAME-previous`, and a failure restores it (checked by running state, name and alias; it has no release to
   check). After a PASS the swap sets the line to `BOOTSTRAP=0`. Without `BOOTSTRAP=1` a missing or unlabelled live
   container is refused.
