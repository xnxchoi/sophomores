import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";
import createNextIntlPlugin from "next-intl/plugin";
import { essaysEnabled } from "./src/lib/content/essays";
import { nfcSensitiveTarget } from "./src/lib/nfc/ingress-classifier";
import { homeEntryGatePath } from "./src/lib/content/home";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// The site's 404, rendered on the server by src/app/global-not-found.tsx: a path no route matches.
const siteNotFound = "/not-found";
// An order id the order pages accept (z.uuid(), versions 1-8). Nil and max UUIDs, which z.uuid() also
// accepts, are left out: they are never order ids, and leaving them out keeps this exact under Next's
// case-insensitive route matching (z.uuid() takes the max UUID in lowercase only).
const orderId =
  "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The optimizer does not forward auth headers. Serve existing WebP assets
  // directly so the browser supplies its session cookie without public bypasses.
  images: { unoptimized: true },
  // The auth gate must see raw data/Flight requests, not normalized HTML URLs.
  skipProxyUrlNormalize: true,
  // Default redirects run before Proxy and retain the query. NFC must reject
  // noncanonical paths itself, and the dev server must not log tap URLs.
  skipTrailingSlashRedirect: true,
  // Entry links (/w/<code>) carry a secret code, so they are left out of the request log too.
  // Dev request log: every spelling of /nfc (raw-target classifier), so a SUN query never reaches it.
  // A mailed verification link still carries a credential on its initial request.
  logging: { incomingRequests: { ignore: [nfcSensitiveTarget, /^\/+w(?:[/?\\]|$)/i, /^\/+api\/auth\/magic-link\/verify(?:[/?]|$)/i] } },
  // Three route groups each own a root layout and none is the app root, so a thrown notFound() has no
  // root not-found to render and is served as Next's bare error shell. Unmatched URLs get
  // src/app/global-not-found.tsx instead, a whole document that holds dark from its first frame.
  experimental: { globalNotFound: true },
  // Order ids the order pages would reject go to the unmatched-route 404 before any page renders. A
  // missing essay or setlist calls notFound(), which renders (site)/not-found.tsx.
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: `/:section(shop|me)/orders/:id((?!(?:${orderId})$)[^/]+)`,
          destination: siteNotFound
        },
        // "/" is always decided by the home-entry gate before any page renders (owner, 29 Nov: the Teaser lives at
        // /pre-launch and is not the home): /pre-launch inside the owner's window or with an entry pass, otherwise the
        // default home (src/lib/content/home.ts).
        { source: "/", destination: homeEntryGatePath },
        // Essays are switched off (src/lib/content/essays.ts): every /essays URL is the site's 404.
        ...(essaysEnabled
          ? []
          : [
              { source: "/essays", destination: siteNotFound },
              { source: "/essays/:path*", destination: siteNotFound }
            ])
      ],
      afterFiles: [],
      fallback: []
    };
  },
  async redirects() {
    return [
      {
        // An edition's old reading address (owner, 4 Dec: under editions "you see the stripe press"): permanent, query kept.
        source: "/shop/products/:id/page/:folio",
        destination: "/shop/editions/:id/page/:folio",
        permanent: true
      },
      {
        // Preserve Next's normal slash redirect (before site redirects), except NFC.
        source: "/:path((?![Nn][Ff][Cc](?:/|$))[^/]+(?:/[^/]+)*)/",
        destination: "/:path",
        permanent: true,
        missing: [{ type: "header", key: "x-nextjs-data" }]
      },
      {
        destination: "/ie-incompatible.html",
        has: [
          {
            type: "header",
            key: "user-agent",
            value: "(.*Trident.*)" // all ie browsers
          }
        ],
        permanent: false,
        source: "/:path((?!ie-incompatible.html$|[Nn][Ff][Cc](?:/|$)).*)" // all pages except the incompatibility page
      },
      {
        // Owner 29 Nov: "Sign in", never "login", addresses included. Redirects run before Proxy, so the old
        // addresses reach their new pages without the preview gate catching them first.
        source: "/login",
        destination: "/enter",
        permanent: false
      },
      {
        // Owner 30 Nov: the team page lives at The Hideaway's address, /the-team.
        source: "/team",
        destination: "/the-team",
        permanent: false
      },
      {
        source: "/preview-sign-in",
        destination: "/enter",
        permanent: false
      },
      {
        source: "/vault/login",
        destination: "/vault/sign-in",
        permanent: false
      },
      {
        source: "/read/:path*",
        destination: "/essays/:path*",
        permanent: true
      },
      {
        source: "/reading/:path*",
        destination: "/essays/:path*",
        permanent: true
      }
    ];
  },
  output: "standalone",
  turbopack: {
    rules: {
      "*.glsl": { type: "text" },
      "*.frag": { type: "text" },
      "*.vert": { type: "text" }
    }
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.glsl$|\.frag$|\.vert$/i,
      type: "asset/source"
    });
    return config;
  }
};

export default withPayload(withNextIntl(nextConfig));
