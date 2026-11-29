import { getAddress } from "viem";

// Public launch pins only. Neither the app nor the catalogue should import the signer's file loader.
export const EDITION_I_EVENT_ID = "c3a51e07-5d2b-4f6e-9a41-7e0b2d6f0003";
export const POLYGON_SIGNET_LOCK = getAddress("0xcc95180d590365d88f8aad870c264d127b221506");
export const POLYGON_EDITION_I_LOCK = getAddress("0xef6414927acb08f4d5a35cc9e5de07b9f3255060");
export const POLYGON_MEMBER_SAFE_OWNER = getAddress("0xe2f6f26929a4f27cd39aa24a850dbf285ab81fc7");
