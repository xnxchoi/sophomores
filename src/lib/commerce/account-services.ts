import { APIError, type Endpoint, type PayloadRequest } from "payload";
import { z } from "zod";
import { denyReviewCustomerOperation } from "@/lib/auth/review-editor-policy";
import { getPayloadMemberRuntime } from "@/lib/member-auth/payload-runtime";
import { assertCommerceBrowserAuthority, assertCommerceCartMutation, signedInCommerceAccount } from "./access";
import { NO_ADDRESS_BOOK_PATH } from "./contracts";
import { readCommerceJSON } from "./_shared/request-body";
import { orderRequestInput, readOrderAfterSale, submitOrderRequest } from "./order-requests";
import { addressChange, changeSavedAddress, readSavedAddresses, savedAddressPath } from "./saved-addresses";

const privateHeaders = {
  "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
};
const orderRequestPath = "/commerce/order-requests";
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: privateHeaders });

function accountService(path: string, method: "get" | "post", run: (req: PayloadRequest, customer: string) => Promise<unknown>): Endpoint {
  return { path, method, handler: async (req) => {
    try {
      if (!req.url) return reply({ error: "Request unavailable" }, 400);
      const url = new URL(req.url);
      const denied = denyReviewCustomerOperation(new Request(url, { headers: req.headers }));
      if (denied) return denied;
      const runtime = getPayloadMemberRuntime();
      if (!runtime) throw new APIError("Account unavailable", 503);
      let customer: string | null;
      if (method === "post") {
        customer = await assertCommerceCartMutation(req, runtime);
      } else {
        assertCommerceBrowserAuthority(req, runtime.config.origin, "read");
        customer = await signedInCommerceAccount(req, runtime);
      }
      if (!customer || req.user?.collection !== "users" || String(req.user.id) !== customer)
        return reply({ error: "Authentication required" }, 401);
      const expected = req.headers.get("x-receipt-principal");
      if (expected !== `users:${customer}`)
        return reply({ error: "Account changed" }, 403);
      return reply(await run(req, customer));
    } catch (error) {
      const status = error instanceof APIError ? error.status : error instanceof z.ZodError ||
        error instanceof SyntaxError ? 400 : 503;
      if (status >= 500) req.payload.logger.error({ msg: "Commerce account operation unavailable", operation: path });
      return reply({ error: "Request could not be completed" }, status);
    }
  } };
}

export const accountServiceEndpoints = [
  { path: `/${NO_ADDRESS_BOOK_PATH}`, method: "get", handler: () => reply({ docs: [], totalDocs: 0 }) } satisfies Endpoint,
  accountService(`${orderRequestPath}/read`, "post", async (req, customer) => {
    const { orderID } = z.strictObject({ orderID: z.uuid() }).parse(await readCommerceJSON(req));
    return { afterSale: await readOrderAfterSale(req, customer, orderID) };
  }),
  accountService(orderRequestPath, "post", async (req, customer) => ({
    afterSale: await submitOrderRequest(req, customer, orderRequestInput.parse(await readCommerceJSON(req))),
  })),
  accountService(savedAddressPath, "get", readSavedAddresses),
  accountService(savedAddressPath, "post", async (req, customer) =>
    changeSavedAddress(req, customer, addressChange.parse(await readCommerceJSON(req)))),
];
