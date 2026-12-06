import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig, type CollectionSlug } from "payload";
import { en } from "payload/i18n/en";
import { ko } from "payload/i18n/ko";
import { postgresAdapter, type PostgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { betterAuthPlugin } from "payload-auth/better-auth";

import { Admins } from "@/payload/collections/admins";
import { Users } from "@/payload/collections/users";
import { MemberWallets } from "@/payload/collections/member-wallets";
import { MemberWalletCatchUp } from "@/payload/collections/member-wallet-catch-up";
import { walletCatchUpCursorIndex } from "@/payload/collections/member-wallet-catch-up/cursor-index";
import { walletCatchUpJobs } from "@/payload/tasks/member-wallet-catch-up";
import { HomePage } from "@/payload/collections/home-page";
import { AccountRecoveryRequests } from "@/payload/collections/account-recovery-requests";
import { nfcCollections } from "@/payload/collections/nfc";
import { nfcDeleteContract, nfcHandoffChecks, nfcHandoffSchema } from "@/payload/collections/nfc/schema";
import { orderRequestDeleteContract } from "@/payload/collections/commerce-order-requests";
import { savedAddressDeleteContract } from "@/payload/collections/saved-address-fields";
import { commerceTransactionChecks } from "@/payload/collections/commerce-transactions-schema";
import { contentCollections } from "@/payload/collections";
import { betterAuthOptions, betterAuthPluginOptions } from "@/lib/auth/options";
import { guardAuthLocalOperations } from "@/payload/auth/guard-auth-local-operations";
import { staffCmsLoginPlugin } from "@/payload/admin/staff-login-plugin";
import { payloadEnvironmentSchema } from "@/payload/configuration";
import { reportTossConfiguration } from "@/lib/commerce/toss/config";
import { commercePlugin } from "@/lib/commerce/ecommerce";
import { commerceDomainPlugin } from "@/lib/commerce/domain";
import { CommercePublication } from "@/lib/commerce/catalogue";
import { BusinessInfo } from "@/payload/globals/business-info";
import { BankTransferSettings } from "@/payload/globals/bank-transfer-settings";
import { HelpContent } from "@/payload/globals/help-content";
import { HomeEntry } from "@/payload/globals/home-entry";
import { SiteEditorial } from "@/payload/globals/site-editorial";
import { UnsplashFeed } from "@/payload/globals/unsplash-feed";
import { PreLaunchForm } from "@/payload/globals/pre-launch-form";
import { PreLaunchSignups } from "@/payload/collections/pre-launch-signups";
import { importExportPlugin } from "@payloadcms/plugin-import-export";
import { isCmsSuperAdmin } from "@/lib/auth/access";
import { editorialEnsurePlugin } from "@/payload/seed/editorial";
import { superAdminEnsurePlugin } from "@/payload/seed/super-admin";
import { homePageEnsurePlugin } from "@/payload/seed/home-page";
import { teamMemberDeleteContract } from "@/payload/collections/team-members";
import { serverChosenIDsPlugin } from "@/payload/server-chosen-ids";
import { restrictDocumentLocks } from "@/payload/admin/document-locks";
import { atomicMagicLink } from "@/payload/auth/atomic-magic-link";
import { staffLabel } from "@/payload/staff-labels";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const environment = payloadEnvironmentSchema.safeParse(process.env);
if (!environment.success) {
  throw new Error(`Missing or invalid Payload configuration: ${environment.error.issues.map((issue) => issue.path.join(".")).join(", ")}`);
}
const { DATABASE_URI, PAYLOAD_SECRET } = environment.data;
reportTossConfiguration();

const superAdmin = ({ req }: { req: { user?: unknown } }) => isCmsSuperAdmin(req.user);

const buildSiteConfig = (mode: "site" | "nfc-read" | "nfc-write", registryWriter = false) => {
  const tapOnly = mode !== "site";
  const readOnly = mode === "nfc-read";
  let authPool: PostgresAdapter["pool"] | undefined;
  const consumeMagicLink = atomicMagicLink(() => {
    if (!authPool) throw new Error("Magic-link storage is unavailable.");
    return authPool;
  });
  return buildConfig({
    telemetry: false,
    onInit: (payload) => {
      guardAuthLocalOperations(payload);
      const pool = payload.db.pool;
      authPool = pool;
      const reportError = () => { console.error("Payload storage is unavailable."); };
      const attached = new WeakSet<object>();
      const attachClient = (client: { on(event: "error", listener: () => void): unknown }) => {
        if (attached.has(client)) return;
        attached.add(client);
        client.on("error", reportError);
      };
      pool.on("error", reportError);
      pool.on("connect", attachClient);
      // pg-pool 3.14.0 has no public client enumeration. Include the adapter's
      // retained startup client and any clients opened before Payload onInit.
      const clients: unknown = Reflect.get(pool, "_clients");
      if (Array.isArray(clients)) {
        for (const client of clients) {
          if (client && typeof client.on === "function") attachClient(client);
        }
      }
    },
    // Keep the canonical CMS route in every profile.
    routes: { admin: "/vault" },
    admin: {
      // Separate admin collection strictly for staff
      user: "admins",
      importMap: {
        baseDir: path.resolve(dirname)
      },
      // Owner, 29 Nov: "stop saying payload there". Our name, mark and icon in the admin.
      meta: {
        titleSuffix: " · Sophomores",
        icons: [{ rel: "icon", type: "image/x-icon", url: "/favicon.ico" }],
        openGraph: { siteName: "Sophomores", title: "Sophomores" }
      },
      components: {
        graphics: {
          Logo: "@/payload/admin/graphics#AdminLogo",
          Icon: "@/payload/admin/graphics#AdminIcon"
        }
      }
    },
    collections: tapOnly ? [Admins, Users, ...nfcCollections] :
      [Admins, Users, MemberWallets, MemberWalletCatchUp, HomePage, AccountRecoveryRequests, PreLaunchSignups, ...contentCollections, ...nfcCollections],
    ...(tapOnly ? {} : { jobs: walletCatchUpJobs, globals: [CommercePublication, BusinessInfo, BankTransferSettings, HelpContent, SiteEditorial, HomeEntry, PreLaunchForm, UnsplashFeed] }),
    plugins: [
      betterAuthPlugin({
        ...betterAuthPluginOptions,
        betterAuthOptions: {
          ...betterAuthOptions,
          plugins: [...betterAuthOptions.plugins, consumeMagicLink]
        }
      }),
      ...(tapOnly ? [] : [staffCmsLoginPlugin, commercePlugin, commerceDomainPlugin, editorialEnsurePlugin, superAdminEnsurePlugin, homePageEnsurePlugin,
        // Owner, 29 Nov: easy export of the pre-launch sign-ups; super admins only, export only.
        importExportPlugin({ collections: [{ slug: "pre-launch-signups" as CollectionSlug, import: false, export: { disableJobsQueue: true,
          overrideCollection: ({ collection }) => ({ ...collection, access: { read: superAdmin, create: superAdmin, update: superAdmin, delete: superAdmin } }) } }] })]),
      serverChosenIDsPlugin,
    ],
    // Korean is the default (owner, 29 Nov: "Koreans are usually the target, so we need to be default Korean"). A field
    // left empty in one language shows the other's text until it's translated. The locales keep their order (en, ko)
    // so the stored _locales enum doesn't change; defaultLocale decides what admin opens on.
    localization: {
      locales: [
        { label: staffLabel.englishEN, code: "en", fallbackLocale: "ko" },
        { label: staffLabel.koreanKO, code: "ko", fallbackLocale: "en" }
      ],
      defaultLocale: "ko",
      fallback: true
    },
    // Admin opens in Korean; each staff member can switch to English in their account settings.
    i18n: { supportedLanguages: { ko, en }, fallbackLanguage: "ko" },
    editor: lexicalEditor(),
    secret: PAYLOAD_SECRET,
    typescript: {
      outputFile: path.resolve(dirname, "payload-types.ts"),
      ...(tapOnly ? { autoGenerate: false } : {})
    },
    db: postgresAdapter({
      migrationDir: path.resolve(dirname, "./payload/migrations"),
      pool: {
        connectionString: DATABASE_URI,
        // The registry's writer role has CONNECTION LIMIT 1; the registry process's pool matches it. The app's tap path keeps its own pool.
        ...(readOnly ? { max: 3, options: "-c default_transaction_read_only=on" } : registryWriter ? { max: 1 } : tapOnly ? { max: 4 } : {})
      },
      disableCreateDatabase: tapOnly,
      idType: "uuid",
      // The payment adapter stores a transaction under the id its payment ID was
      // derived from. serverChosenIDsPlugin keeps client creates from choosing ids.
      allowIDOnCreate: true,
      // Delete contracts Payload's field config can't express (see each hook).
      beforeSchemaInit: tapOnly ? [nfcDeleteContract, nfcHandoffSchema] : [teamMemberDeleteContract, walletCatchUpCursorIndex, nfcDeleteContract, nfcHandoffSchema, savedAddressDeleteContract, orderRequestDeleteContract],
      afterSchemaInit: tapOnly ? [nfcHandoffChecks] : [nfcHandoffChecks, commerceTransactionChecks],
      push: false
    })
  }).then(restrictDocumentLocks);
};

export default buildSiteConfig("site");

/** NFC uses the canonical Auth schema without the site jobs, commerce or startup seeding. */
export function buildNfcPayloadConfig(readOnly: boolean, registryWriter = false) {
  // node-postgres gives connection-string options precedence over pool options.
  if (process.env.PAYLOAD_DROP_DATABASE === "true" ||
    new URL(DATABASE_URI).searchParams.has("options")) {
    throw new Error("NFC inspection is unavailable");
  }
  return buildSiteConfig(readOnly ? "nfc-read" : "nfc-write", !readOnly && registryWriter);
}
