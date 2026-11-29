export type MemberErrorCode =
  | "INVALID_INPUT" | "UNAUTHENTICATED" | "EMAIL_REQUIRED"
  | "FRESH_AUTH_REQUIRED" | "INVALID_PHONE_PROOF" | "PHONE_CONFLICT"
  | "RATE_LIMITED" | "UNAVAILABLE";

export class MemberError extends Error {
  constructor(readonly code: MemberErrorCode) {
    super(code);
    this.name = "MemberError";
  }
}

export type MemberPrincipal = {
  userId: string;
  sessionId?: string;
  emailVerified: boolean;
  sessionCreatedAt: Date;
  email?: string;
  name?: string;
};
export const memberSocialProviders = ["apple", "google", "kakao"] as const;
export type MemberSocialProvider = (typeof memberSocialProviders)[number];
export type MemberCapabilities = {
  emailOtp: boolean;
  magicLink: boolean;
  google: boolean;
  // Older capability producers omit these providers; absence means switched off.
  apple?: boolean;
  kakao?: boolean;
  passkey: boolean;
};
export type MemberBinding = {
  userId: string;
  challengeId: string;
  policyVersion: string;
  verifiedAt: Date;
};
export type BindRecord = {
  userId: string;
  sessionId?: string;
  challengeId: string;
  phoneHash: string;
  sessionHash: string;
  sessionCreatedAt: Date;
  now: Date;
};
export type BoundMember = { userId: string; email: string; name: string };
export interface MemberBindingRepository {
  enforceBindRate(input: { keyHash: string; now: Date }): Promise<void>;
  bind(input: BindRecord): Promise<MemberBinding>;
  getBinding(userId: string): Promise<MemberBinding | null>;
  isActiveMember(userId: string): Promise<boolean>;
  findBoundUserByPhoneHash(phoneHash: string): Promise<BoundMember | null>;
}

/** An email lookup's answer: whether an account exists and which social providers it is linked to (types only). */
export type MemberEmailEntry = { account: "existing" | "new"; providers: MemberSocialProvider[] };
