import { createPublicClient, isAddressEqual, keccak256, parseAbi, stringToHex, zeroAddress, zeroHash, type Transport } from "viem";
import { polygon } from "viem/chains";
import { EDITION_I_EVENT_ID, POLYGON_EDITION_I_LOCK, POLYGON_MEMBER_SAFE_OWNER, POLYGON_SIGNET_LOCK } from "./edition-i";
import { POLYGON_CHAIN_ID, POLYGON_KEY_GRANTER } from "./polygon";

const abi = parseAbi([
  "function publicLockVersion() view returns (uint16)",
  "function onHasRoleHook() view returns (address)",
  "function hasRole(bytes32, address) view returns (bool)",
  "function isLockManager(address) view returns (bool)",
  "function owner() view returns (address)",
]);
const keyGranter = keccak256(stringToHex("KEY_GRANTER"));

/** No product (in particular no Guest SKU) is required to deliver the included Member ticket. */
export function editionIRunnerConfigured(env: Readonly<Record<string, string | undefined>>) {
  return env.MEMBER_WALLET_CHAIN_ID === String(POLYGON_CHAIN_ID) &&
    env.MEMBER_WALLET_OWNER_ADDRESS?.toLowerCase() === POLYGON_MEMBER_SAFE_OWNER.toLowerCase() &&
    env.MEMBER_WALLET_LOCK_ADDRESS?.toLowerCase() === POLYGON_SIGNET_LOCK.toLowerCase() &&
    env.UNLOCK_SHARED_TICKET_EVENT_ID === EDITION_I_EVENT_ID &&
    env.KEY_GRANT_POLYGON_EVENT_LOCKS?.toLowerCase() === POLYGON_EDITION_I_LOCK.toLowerCase();
}

/** Read only. Check the pinned signer's roles, ownership and available POL before opening the grant queue. */
export async function editionIPreflight(transport: Transport, budget: bigint) {
  const client = createPublicClient({ chain: polygon, transport });
  try {
    if (await client.getChainId() !== POLYGON_CHAIN_ID) return "chain_mismatch";
    const blockNumber = await client.getBlockNumber();
    // Require funds for at least one transaction at the approved cap; count pending expenditure too.
    const [current, pending] = await Promise.all([
      client.getBalance({ address: POLYGON_KEY_GRANTER, blockNumber }),
      client.getBalance({ address: POLYGON_KEY_GRANTER, blockTag: "pending" }),
    ]);
    if (current < budget || pending < budget) return "insufficient_pol";
    for (const [address, expectedVersion] of [[POLYGON_SIGNET_LOCK, 15], [POLYGON_EDITION_I_LOCK, 14]] as const) {
      const at = { address, abi, blockNumber } as const;
      if (await client.readContract({ ...at, functionName: "publicLockVersion" }) !== expectedVersion) return "lock_version_mismatch";
      if (expectedVersion === 15 && !isAddressEqual(await client.readContract({ ...at, functionName: "onHasRoleHook" }), zeroAddress)) return "role_hook_set";
      const [grants, manages, administers, owner] = await Promise.all([
        client.readContract({ ...at, functionName: "hasRole", args: [keyGranter, POLYGON_KEY_GRANTER] }),
        client.readContract({ ...at, functionName: "isLockManager", args: [POLYGON_KEY_GRANTER] }),
        client.readContract({ ...at, functionName: "hasRole", args: [zeroHash, POLYGON_KEY_GRANTER] }),
        client.readContract({ ...at, functionName: "owner" }),
      ]);
      if (!grants || manages || administers || isAddressEqual(owner, POLYGON_KEY_GRANTER)) return "signer_authority_refused";
    }
    return null;
  } catch {
    return "preflight_rpc_unavailable"; // An RPC exception can contain the provider key.
  }
}
