import configPromise, { buildNfcPayloadConfig } from "@payload-config";
import { getPayload as getLocalPayload } from "payload";
import { getPayloadAuth } from "payload-auth/better-auth";
import type { ConstructedBetterAuthPluginOptions } from "@/lib/auth/options";

export const getPayload = async () =>
  getPayloadAuth<ConstructedBetterAuthPluginOptions>(configPromise);

let inspectionConfig: ReturnType<typeof buildNfcPayloadConfig> | undefined;
let writerConfig: ReturnType<typeof buildNfcPayloadConfig> | undefined;
let registryConfig: ReturnType<typeof buildNfcPayloadConfig> | undefined;
/** The registry process (scripts/nfc-registry.ts) passes registryWriter: its pool is one connection, the app's tap path keeps its own. */
export async function getNfcPayload(readOnly: boolean, options: { registryWriter?: boolean } = {}) {
  const registry = !readOnly && options.registryWriter === true;
  const payload = await getLocalPayload({
    key: readOnly ? "nfc-inspection" : registry ? "nfc-registry" : "nfc-handoff",
    config: readOnly
      ? (inspectionConfig ??= buildNfcPayloadConfig(true))
      : registry
        ? (registryConfig ??= buildNfcPayloadConfig(false, true))
        : (writerConfig ??= buildNfcPayloadConfig(false)),
  });
  const auth = (payload as Awaited<ReturnType<typeof getPayload>>).betterAuth;
  if (!auth) throw new Error("NFC session reader is unavailable");
  return { payload, auth };
}
