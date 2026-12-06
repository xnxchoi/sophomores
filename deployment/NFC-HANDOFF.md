# NFC handoff: deployment boundary and retention

Do not enable NFC until these checks pass against the actual edge, origin and
backup systems. Environment names, the key file contract and the VPS
order are in [NFC-ENABLEMENT.md](NFC-ENABLEMENT.md). The checked-in preview Nginx configuration is not the public
ingress and must not be used as evidence for these checks.

## Payload runtime profiles

`buildSiteConfig` keeps one definition of the canonical Auth plugin, the NFC
schema contracts and the sanitized PostgreSQL error hook. Reusing the full
site instance for NFC reads would also run CMS startup seeding. Copying the
Auth and schema registrations into a second config would allow them to drift.

- `site` is the default export: the full `/vault` CMS, with content and
  commerce collections and globals, wallet catch-up jobs and the existing
  editorial, super-admin and home-page startup seed plugins.
- `nfc-read` registers admins, users and the NFC collections, with canonical
  Better Auth and server-chosen IDs. Its separate pool (maximum three
  connections) defaults every database transaction to read-only.
- `nfc-write` registers the same reduced collections and plugins on a separate
  pool (maximum four connections). The tap handler uses it for the short-lived
  handoff; only the confirmation POST uses it to advance the card counter or
  record Welcome.

Neither NFC profile loads the site jobs, commerce plugins or startup seeds.
Both disable database creation, schema push and type generation. All three
profiles install the same pool and client error handlers without logging
driver evidence or swallowing query rejections.

## Public ingress contract

- Classify NFC requests using the original request target **before** URI
  decoding, path cleanup, redirects or routing. Treat variants that normalize
  to the NFC namespace as sensitive too (including repeated slashes,
  backslashes, case variants, encoded separators and dot segments).
- Admit the exact canonical HTTPS tap path and query without decoding,
  rebuilding or reordering it. Preserve the configured host/TLS authority
  from the trusted edge, not client-supplied forwarding headers. Keep the app
  origin private. Do not accept a plaintext tap and redirect it with its
  query. Reject noncanonical NFC requests with an empty, non-cacheable error
  before forwarding, without reflecting the target in the response or
  Location. For clean confirmation documents and form POSTs, never add a query.
- Next's global trailing-slash redirect is disabled so it cannot reflect a
  malformed NFC tap. The replacement is a public redirect for normal site
  URLs, not a copy of Next's internal priority rule: it skips requests with
  `x-nextjs-data`, and Next's public-route handling of reserved `/_next`
  paths can differ. Do not depend on slash redirects for framework data or
  asset URLs; internal callers should use their canonical URLs.
- Disable or redact the original target, query, referrer, cookies, form body
  and redirect diagnostics at every hop, including errors and security events,
  access logs, trace spans, RUM and replay. Use an NFC route label, status and
  timing only. Do not try to redact just after a normalized location match.
- Before enabling, run a synthetic uppercase-hex sentinel through canonical
  success and rejection cases, malformed path variants, HTTP, wrong host,
  speculative/HEAD, and a forwarded-error case. Inspect response bytes,
  headers, redirects and every applicable log sink; require no sentinel and
  no forwarded noncanonical target. Separately prove raw order/case is
  preserved on the authenticated canonical path. Do not use a real card to
  test redaction.

## Enforcement point (identified 28 Nov; not deployed)

- **Where.** The pre-Next enforcement point is whatever terminates TLS for
  `sophomores.co`. On the VPS, the shared `nginx` container is the only
  process publishing 80/443 (VPS-PREFLIGHT.md). Its production site files
  live on the VPS, not in this repo. The deploy owner must confirm which edge
  serves the apex before NFC is enabled. A CDN or tunnel in front of it
  becomes the first hop and needs the same rules.
- **Why Next can't be the only line.** Node and Next normalize some spellings
  before Proxy runs: dot segments (`/./nfc`, `/x/../nfc`, `/%2e/nfc`) resolve
  to `/nfc/<ref>`, and backslash spellings get a 308 back to the tap URL with
  the query. Proxy also classifies the raw target
  (`src/lib/nfc/ingress-classifier.ts`) and stops encoded and case variants.
  But only the edge sees the original target.
- **Known defect in the checked-in preview config.** `ops/sophomores-preview.conf`
  answers plain HTTP with `return 301 https://…$request_uri`, which would
  reflect a tap query. The public config must not copy that for NFC targets.
- **Edge rules (example for the deploy owner; verify with `nginx -t` and the
  synthetic sentinel corpus on a non-production edge first).** The
  `noncanonical` pattern is `nfcSensitiveTarget` verbatim. A unit test keeps
  the two equal.

```nginx
map $request_uri $sophomores_nfc_class {
    default other;
    "~^/nfc/[A-Za-z0-9_-]{21}[AQgw]\?picc=[0-9A-F]{32}&cmac=[0-9A-F]{16}$" tap;
    "~^/nfc/[A-Za-z0-9_-]{21}[AQgw]$" confirm-post;
    "~^/nfc/confirm/(?:[A-Za-z0-9_-]{21}[AQgw]|signed-out|stale|unavailable)(?:\?_rsc(?:=(?:[a-z0-9]{5}|[A-Za-z0-9_-]{16})?)?)?$" document;
    "~*^(?:(?:\\/|\\\\|%2f|%5c|%252f|%255c)(?:(?:\\/|\\\\|%2f|%5c|%252f|%255c)|(?:\\.|%2e|%252e){1,2}(?:\\/|\\\\|%2f|%5c|%252f|%255c))*(?:n|%(?:25)?(?:6e|4e))(?:f|%(?:25)?(?:66|46))(?:c|%(?:25)?(?:63|43))(?:$|[/\\\\?#;.]|%)|(?=[^?#]*?(?:\\/|\\\\|%2f|%5c|%252f|%255c)(?:\\.|%2e|%252e)(?:\\.|%2e|%252e)(?:(?:\\/|\\\\|%2f|%5c|%252f|%255c)|$))[^?#]*?(?:\\/|\\\\|%2f|%5c|%252f|%255c)(?:n|%(?:25)?(?:6e|4e))(?:f|%(?:25)?(?:66|46))(?:c|%(?:25)?(?:63|43))(?:$|[/\\\\?#;.]|%))" noncanonical;
}
# Port 80: refuse every NFC class before the HTTPS redirect, so no tap query is reflected.
# Do not use `return 400;` for these: nginx then sends its own HTML error page (about 157 bytes).
# Send the status to an empty location instead (per Hardy's nginx 1.27 test):
#   error_page 400 =400 @sophomores_nfc_empty;
#   location @sophomores_nfc_empty { return 204; }
# Port 443: refuse noncanonical spellings with an empty, non-cacheable 400; pass taps unchanged
#   (proxy_pass without a URI part keeps the raw target). Log NFC requests by class, status and
#   timing only, and keep $request/$request_uri/$args/$http_referer out of every NFC log line:
#   log_format nfc '$time_iso8601 nfc $sophomores_nfc_class $status $request_time';
#   access_log <nfc log> nfc if=$sophomores_nfc_is_nfc;  access_log <site log> main if=$sophomores_nfc_is_other;
# Nginx error-log entries include the request line: keep the NFC server's error_log at a level
# that never records client requests, or route it to a redacted sink.
```

- **Before enabling.** Run `NFC_PRIVACY_CHECK=1 NFC_PRIVACY_SERVER=start node tests/nfc/http-privacy-check.mjs`
  under the 8 GiB guard, in a checkout with no `.env*` files. It builds and starts Next with an
  allowlisted environment, `NFC_TAP_ENABLED=0` and synthetic values, and prints counters only. Then repeat the same synthetic corpus,
  including its "edge must reject" list, through the real edge, and inspect
  every edge, origin and backup log sink. Never tap a real card against
  `next dev`: its local trace (`.next/dev/trace`) records request URLs.

## Expiry and backups

- Handoffs expire after two minutes by the database clock. A valid new tap
  replaces the member's prior row. Deploy `ops/nfc-handoff-cleanup.sql` as a
  single non-overlapping job each minute with psql stop-on-error enabled and
  a narrowly scoped role: SELECT and DELETE on the handoff table, and UPDATE on its
  `id` column only (`FOR UPDATE SKIP LOCKED` needs the UPDATE privilege). No other write
  grants; `deployment/ops/one-shot/20261206-nfc-prep.sh` grants exactly these. Each invocation removes at most 500 expired rows, skips locked
  rows, and has bounded lock and statement timeouts. Do not run it on a GET.
- Monitor job success and oldest expired-row age, not IDs, cookie hashes or
  card data. Alert if oldest expired age exceeds five minutes or batches
  routinely hit the limit. Fix scheduling/capacity before enabling or
  increasing traffic.
- Exclude table **data** (not schema) from logical backups and exports using
  `--exclude-table-data=public.nfc_tap_handoffs`. Physical/PITR storage cannot
  selectively exclude table data: document its actual retention and access
  controls and keep restores private until this table has been emptied.
  Validate a restore has the schema but no handoff rows before opening it.
  Existing backup artifacts are not changed by this packet.
