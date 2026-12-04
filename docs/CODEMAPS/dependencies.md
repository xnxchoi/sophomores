<!-- Generated: 2026-11-04 | Files scanned: 81 port files plus the app route listing; 332 app/components/lib TS files counted | Token estimate: ~250 -->

# Dependencies

Package manager: `pnpm@12.16.1`. Payload `3.92.1`. No root `engines` field. Installed Payload packages require Node `^22.23.4 || >=24.22.1`.

## Added for the port

| Package | Version | Used by |
|---|---|---|
| `gsap` | 3.15.0 | MorphSVG play/pause, starliner, header scrub, parallax |
| `@gsap/react` | 2.1.2 | React binding for those timelines |

Howler was already installed and drives `TrackPlayer`. drei `View`, `Environment`, `RenderTexture`, and `Text` drive the shared canvas, the badge, and the cassette display.

`package.json` has no `pnpm.onlyBuiltDependencies` key. The port added no script.

## Assets copied for components that reference them

```
public/assets/fonts/SUIT-Variable.woff2
public/assets/fonts/Narcissian-Nectare/NarcissianNectare-Regular.woff2
public/assets/fonts/Workbench.ttf
public/assets/badge/badge_compressed.glb
public/assets/starliner-backdrop.svg
public/assets/credits/fixture-author.svg
public/assets/three/tape/player.gltf
public/assets/three/tape/player.bin
public/assets/three/tape/urban_alley_01_1k.hdr
```

Not copied: cassette `Display.mp4`, unused Hideaway faces, plaque and ticket models.

## External services already in the app

PostgreSQL via `DATABASE_URI`. Better Auth via `BETTER_AUTH_SECRET` and `/api/auth/[...all]`. Brevo SMTP keys in `.env.template`. Mapbox key. Member auth and phone verification stay opt-in and default to `disabled`. The port does not read those variables.

No new environment variable was added.

<!-- AUTO-GENERATED: ui-composition-dependencies BEGIN -->
## UI composition dependency boundary

**Last updated:** 2026-11-05. Generated from `package.json`, installed package
metadata, and imports in `../../src/components`.
The existing port/deployment notes above are preserved, not a new readiness audit.

| Dependency | Installed version | Current role |
| --- | --- | --- |
| `@base-ui/react` | 1.9.0 | Direct `useRender` composition, plus existing Button, Separator and Tooltip APIs; modern Badge also uses `mergeProps`. Already installed, not added by this batch. |
| `react` | 19.3.1 | `Children.toArray` resolves nullable/Flight content before local single-host validation; pending content follows React suspension. |
| `@radix-ui/react-slot` | 1.3.3 | Still declared/installed, but no direct production imports remain. Retention in the manifest is not a new dependency-removal authorization. |
| `@radix-ui/react-label` | 2.1.17 | Still declared/installed, but no direct production imports remain; the maintained Label implementation is native/Base UI. |
| `vaul` | 1.1.2 | Intentionally retained authentication surface owner. Not part of, or a follow-up task for, this composition migration. |

Zero direct Slot/Label imports does **not** mean the repository or dependency tree
is Radix-free: other Radix wrappers and transitive dependencies remain. Do not
remove their packages or migrate Vaul under this scope. Base UI owns cloning,
prop/event composition and refs; no replacement Slot facade was introduced.

The composition batch changes no package scripts, dependencies, environment
variables, routes or infrastructure. Existing unrelated package/lockfile work
must be reviewed separately; clean-checkout/frozen-install readiness is not
established by the installed-dependency checks. In particular, Form already
imported `react-hook-form`, but its manifest/lockfile restoration is separate
uncommitted work and is not made canonical by this migration.

See the [frontend ownership map](frontend.md#ui-composition) and
[focused test/fixture instructions](../../README.md#ui-composition-current-scope-and-focused-checks).
<!-- AUTO-GENERATED: ui-composition-dependencies END -->

## Toss payment dependencies

New card payments use the Toss browser widget and the direct server transport in `src/lib/commerce/toss/`. No PortOne SDK is needed to read historical records. See [ADR-0047](../adr/0047-payments-through-toss-directly.md).
