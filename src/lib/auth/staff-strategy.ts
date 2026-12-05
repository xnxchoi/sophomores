import type { AuthStrategy, AuthStrategyResult, Payload } from "payload";
import { z } from "zod";
import { ensureStaffAdminProvisioned, isVerifiedStaff } from "./staff";
import { isReviewCopyRequest } from "./review-editor-policy";

type StaffAdminDoc = { id: number | string } & Record<string, unknown>;

type StaffSessionPayload = {
  betterAuth?: {
    api: {
      getSession: (args: {
        headers: Headers;
        query?: { disableRefresh: boolean };
      }) => Promise<{
        user?: {
          email?: string | null;
          id?: string | null;
          name?: string | null;
          emailVerified?: boolean | null;
        } | null;
      } | null>;
    };
  };
  logger?: { error: (value: unknown, message?: string) => unknown };
  find: (args: {
    collection: "admins";
    depth: number;
    overrideAccess: boolean;
    limit: number;
    where: { email: { equals: string } };
  }) => Promise<{ docs: StaffAdminDoc[] }>;
};

export type StaffSessionUser = StaffAdminDoc & {
  _strategy: "staff-better-auth";
  collection: "admins";
};

/** Maps a verified Better Auth staff session onto the separate admins collection. */
export async function authenticateStaffSession(args: {
  headers: Headers;
  payload: StaffSessionPayload;
}): Promise<{ user: StaffSessionUser | null }> {
  try {
    const session = await args.payload.betterAuth?.api.getSession({
      headers: args.headers,
      query: { disableRefresh: true }
    });
    const email = session?.user?.email;
    if (!email || !isVerifiedStaff(session!.user!)) return { user: null };
    const normalized = email.trim().toLowerCase();
    const lookup = {
      collection: "admins" as const,
      depth: 0,
      overrideAccess: true,
      limit: 1,
      where: { email: { equals: normalized } }
    };
    let existing = await args.payload.find(lookup);
    if (!existing.docs[0]) {
      await ensureStaffAdminProvisioned(
        {
          email: normalized,
          emailVerified: true,
          name: session?.user?.name,
          id: session?.user?.id
        },
        args.payload as unknown as Payload
      );
      existing = await args.payload.find(lookup);
    }
    const admin = existing.docs[0];
    if (!admin) return { user: null };
    return {
      user: {
        ...admin,
        collection: "admins",
        _strategy: "staff-better-auth"
      }
    };
  } catch (error) {
    args.payload.logger?.error(
      {
        category: "staff-session-unavailable",
        errorType: error instanceof Error ? error.name : "UnknownError"
      },
      "Staff authentication failed closed"
    );
    return { user: null };
  }
}

export const staffBetterAuthStrategy: AuthStrategy = {
  name: "staff-better-auth",
  authenticate: async ({ headers, payload, req, isGraphQL }): Promise<AuthStrategyResult> => {
    // These browser routes need a users principal, even for a staff account.
    // Payload stops at the first successful strategy. Let its existing Better
    // Auth customer strategy read the same session; do not mint another one.
    if (!isGraphQL && req?.payloadAPI === "REST" && req.url) {
      const request = new Request(req.url);
      const path = new URL(request.url).pathname.replace(/\/$/, "");
      const api = payload.config.routes.api;
      const cartPrefix = `${api}/carts/`;
      const parts = path.startsWith(cartPrefix) ? path.slice(cartPrefix.length).split("/") : [];
      // Payload dispatches reserved collection paths (e.g. /count) ahead of /:id.
      const cartID = z.uuid().safeParse(parts[0]).success;
      const cartDocument = parts.length === 1 && cartID;
      const cartAction = parts.length === 2 && cartID &&
        ["add-item", "remove-item", "update-item", "clear"].includes(parts[1]!);
      const toss = `${api}/payments/toss`;
      const paymentRead = req.method === "GET" && [toss + "/pending", toss + "/result"].includes(path);
      const paymentWrite = req.method === "POST" &&
        [toss + "/initiate", toss + "/confirm-order", toss + "/resume", toss + "/retire"].includes(path);
      // The member list opts out of staff authentication on the shared collection route.
      // The header grants nothing: the users strategy and collection owner filter still apply.
      const memberOrderList = req.method === "GET" && path === `${api}/orders` && headers.get("x-sphmrs-member-orders") === "1";
      const orderAdmission = path.slice(`${api}/commerce/orders/`.length).split("/");
      const memberAdmissions = req.method === "GET" && path.startsWith(`${api}/commerce/orders/`) &&
        orderAdmission.length === 2 && z.uuid().safeParse(orderAdmission[0]).success && orderAdmission[1] === "admissions";
      const accountService = (req.method === "GET" || req.method === "POST") &&
        [`${api}/commerce/order-requests`, `${api}/commerce/order-requests/read`, `${api}/commerce/saved-addresses`].includes(path);
      const shopperRequest =
        (req.method === "GET" && (path === `${api}/users/me` || cartDocument)) ||
        (req.method === "PATCH" && cartDocument) ||
        (req.method === "POST" && (path === `${api}/carts` || cartAction)) || paymentRead || paymentWrite || memberOrderList || memberAdmissions || accountService;
      if (shopperRequest && !isReviewCopyRequest(request)) {
        return { user: null };
      }
    }
    const result = await authenticateStaffSession({
      headers,
      payload: payload as unknown as StaffSessionPayload
    });
    return result as AuthStrategyResult;
  }
};
