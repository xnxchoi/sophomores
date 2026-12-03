import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeFunctionData, keccak256, stringToHex, zeroAddress, type Hex } from "viem";
import { EDITION_I_EVENT_ID, POLYGON_EDITION_I_LOCK, POLYGON_MEMBER_SAFE_OWNER, POLYGON_SIGNET_LOCK } from "@/lib/commerce/keys/unlock/edition-i";
import { editionIPreflight, editionIRunnerConfigured } from "@/lib/commerce/keys/unlock/edition-i-preflight";
import { POLYGON_KEY_GRANTER } from "@/lib/commerce/keys/unlock/polygon";
import { address, lockAbi, lockCalls, mockChain, uint } from "./support/mock-chain";

test("the Member launch profile requires the exact two locks and wallet settings, but no Guest product", () => {
  const env = {
    KEY_GRANT_POLYGON_EVENT_LOCKS: POLYGON_EDITION_I_LOCK, MEMBER_WALLET_CHAIN_ID: "137",
    MEMBER_WALLET_LOCK_ADDRESS: POLYGON_SIGNET_LOCK, MEMBER_WALLET_OWNER_ADDRESS: POLYGON_MEMBER_SAFE_OWNER,
    UNLOCK_SHARED_TICKET_EVENT_ID: EDITION_I_EVENT_ID,
  };
  assert.equal(editionIRunnerConfigured(env), true);
  for (const name of Object.keys(env)) assert.equal(editionIRunnerConfigured({ ...env, [name]: "" }), false, name);
  assert.equal(editionIRunnerConfigured({ ...env, KEY_GRANT_POLYGON_EVENT_LOCKS: `${POLYGON_EDITION_I_LOCK},${POLYGON_SIGNET_LOCK}` }), false);
});

test("each scheduled tick needs POL and grant-only authority on both locks; preflight sends nothing", async () => {
  const signer = POLYGON_KEY_GRANTER.toLowerCase();
  const granterRole = keccak256(stringToHex("KEY_GRANTER"));
  for (const [fault, expected] of [
    ["none", null], ["no_event_grant", "signer_authority_refused"], ["signet_manager", "signer_authority_refused"],
    ["event_admin", "signer_authority_refused"], ["event_owner", "signer_authority_refused"],
    ["hook", "role_hook_set"], ["version", "lock_version_mismatch"], ["pending_spend", "insufficient_pol"],
    ["chain", "chain_mismatch"], ["rpc", "preflight_rpc_unavailable"],
  ] as const) {
    const toEvent = (params: unknown[]) => (params[0] as { to: string }).to.toLowerCase() === POLYGON_EDITION_I_LOCK.toLowerCase();
    const chain = mockChain({
      eth_chainId: () => fault === "chain" ? "0x1" : "0x89",
      eth_blockNumber: () => "0x64",
      eth_getBalance: ([who, at]) => {
        assert.equal(String(who).toLowerCase(), signer);
        return fault === "pending_spend" && at === "pending" ? "0x1" : "0x2";
      },
      eth_feeHistory: (params) => {
        assert.deepEqual(params, ["0x14", "latest", [90]]);
        return { oldestBlock: "0x64", baseFeePerGas: ["0x1", "0x1"], gasUsedRatio: [0.5], reward: [["0x1"]] };
      },
      eth_call: lockCalls({
        publicLockVersion: (p) => {
          if (fault === "rpc") throw new Error("sensitive provider error must not escape");
          return uint(toEvent(p) && fault !== "version" ? 14n : 15n);
        },
        onHasRoleHook: () => address(fault === "hook" ? POLYGON_KEY_GRANTER : zeroAddress),
        hasRole: (p) => {
          assert.equal(p[1], "0x64");
          const { args } = decodeFunctionData({ abi: lockAbi, data: (p[0] as { data: Hex }).data });
          assert.equal(String(args?.[1]).toLowerCase(), signer);
          const enabled = args?.[0] === granterRole ? !(fault === "no_event_grant" && toEvent(p)) : fault === "event_admin" && toEvent(p);
          return uint(enabled ? 1n : 0n);
        },
        isLockManager: (p) => uint(fault === "signet_manager" && !toEvent(p) ? 1n : 0n),
        owner: (p) => address(fault === "event_owner" && toEvent(p) ? POLYGON_KEY_GRANTER : POLYGON_MEMBER_SAFE_OWNER),
      }),
    });
    assert.equal(await editionIPreflight(chain.transport, 2n), expected, fault);
    assert.equal(chain.methods().every((method) => ["eth_chainId", "eth_blockNumber", "eth_getBalance", "eth_feeHistory", "eth_call"].includes(method)), true);
  }
});
