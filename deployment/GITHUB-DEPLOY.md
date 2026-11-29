# GitHub deploy

Two workflows, both started by hand from the Actions tab until the first live cutover.

- **build-image**: builds the linux/amd64 image from the allowlisted snapshot and pushes it to
  `ghcr.io/xnxchoi/sophomores:<commit SHA>`. The run summary shows the image digest.
- **deploy**: puts an image on the VPS.
  - **preview** → preview.sophomores.co (internal). Leave *image* empty and it builds this commit and deploys it. No
    approval.
  - **production** → sophomores.co (public). Give the *image* digest that preview ran; the same image is promoted. A
    passing preview deploy leaves a receipt named after that exact digest; production refuses a digest without one,
    then waits for your approval.
  - On the VPS, `sophomores-deploy-swap` starts the new container next to the old one, checks `GET /api/health` for a
    2xx, moves the app alias over, then passes only when the name and alias read back on the new container alone and
    the public path (nginx) answers 2xx. Any failure or interruption restores the old container and alias, and the
    same read-back and ingress check run before it reports the rollback. It never runs migrations. Actions shows only step names and PASS/FAIL; logs stay on the VPS in
    `/var/log/sophomores-deploy/<target>/`.

After the first live cutover, push-triggered preview deploys can be switched on by adding `push: branches: [main]`.

## What the owner adds on GitHub (Settings of xnxchoi/sophomores)

Repository secrets (Settings → Secrets and variables → Actions):

| Name | What |
|---|---|
| `DEPLOY_SSH_KEY` | Private key of a new ed25519 key made only for this (`ssh-keygen -t ed25519 -f sophomores-deploy -N ""`). |
| `DEPLOY_KNOWN_HOSTS` | The VPS host key line: `ssh-keyscan -t ed25519 <vps-host>`, checked against the VPS's own fingerprint. |
| `GHCR_READ_TOKEN` | A token with `read:packages` only, so the VPS can pull the image. |

Repository variables:

| Name | Value |
|---|---|
| `DEPLOY_USER` | `deploy` |
| `DEPLOY_ENABLED` | `false` until both targets' VPS side below is installed; then `true`. |

Environments (Settings → Environments):

| Environment | Settings |
|---|---|
| `preview` | No reviewers. Variable `DEPLOY_HOST` = the VPS host. |
| `production` | Required reviewers: yourself. Variable `DEPLOY_HOST` = the VPS host. |

## What goes on the VPS (Maintenance, on Courtney's GO)

1. Add the public key `sophomores-deploy.pub` to the deploy user's `authorized_keys`, and allow only
   `/usr/local/sbin/sophomores-deploy-swap` for that user in sudoers.
2. Install `deployment/ops/deploy-swap.sh` as `/usr/local/sbin/sophomores-deploy-swap` (root, 0755).
3. For each target, write `/etc/sophomores/<target>/deploy.conf` (root, 0600) from the sealed launch spec:
   `APP_NAME`, `APP_NETWORK`, `APP_ALIAS` (the name the ingress proxies to), `ENV_FILE` (that target's root-0600 env
   file, for production `/etc/sophomores/production/app.env`), and `RUN_ARGS_FILE` (one extra `docker run` argument per
   line: media volume, the read-only CA mount, memory/cpu/pids limits, user and security options), and
   `INGRESS_HEALTH_URL` (that target's `https://<host>/api/health` through nginx; `INGRESS_CURL_OPTS` may add for example
   `--resolve <host>:443:127.0.0.1` to keep the check on this host).
4. The first cutover of each target stays manual; the script refuses when no live container of that name exists.
