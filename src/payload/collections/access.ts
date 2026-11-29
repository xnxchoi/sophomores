import { isCmsStaff, isCmsTeam } from "@/lib/auth/access";

export type MemberPrincipal = { id?: string | number; collection?: string } | null | undefined;

export const staffWrite = ({ req }: { req: { user?: unknown } }) => isCmsStaff(req.user);

export const staffField = ({ req }: { req: { user?: unknown } }) => isCmsStaff(req.user);

/** Reads for the whole team, Team (view only) included: content only, never customer or payment data. */
export const teamRead = ({ req }: { req: { user?: unknown } }) => isCmsTeam(req.user);

export const publishedOrStaff = ({ req }: { req: { user?: unknown } }) => {
  if (isCmsTeam(req.user)) return true;
  return { status: { equals: "published" } };
};
