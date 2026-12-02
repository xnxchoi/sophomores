import type { CollectionConfig } from "payload";
import { originCheckMiddleware } from "better-auth/api";
import type { getPayload } from "@/payload";
import { administratorAccess, isCmsSuperAdmin } from "@/lib/auth/access";
import { staffBetterAuthStrategy } from "@/lib/auth/staff-strategy";
import { staffLabel } from "@/payload/staff-labels";

export const Admins: CollectionConfig = {
  slug: "admins",
  auth: {
    disableLocalStrategy: true,
    strategies: [staffBetterAuthStrategy]
  },
  access: administratorAccess,
  hooks: {
    afterLogout: [async ({ req }) => {
      // The plugin hooks `users`, but CMS requests authenticate as `admins`.
      // Reuse canonical sign-out and its nextCookies plugin, not token parsing
      // or a second session/cookie deletion implementation.
      const payload = req.payload as Awaited<ReturnType<typeof getPayload>>;
      // Direct server APIs do not run Better Auth's HTTP-router CSRF middleware.
      const logoutContext = {
        context: await payload.betterAuth.$context,
        headers: req.headers,
        // Payload augments the incoming Web Request; its type makes cache optional.
        request: req as Request,
        path: "/sign-out",
      };
      await originCheckMiddleware(logoutContext);
      const result = await payload.betterAuth.api.signOut({ headers: req.headers });
      if (result.success !== true) throw new Error("Unable to end the staff session.");
    }],
  },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role"],
    group: staffLabel.staffAdministration,
    description:
      staffLabel.internalStaffAccountsAuthorizedToEditWebsiteCopy
  },
  fields: [
    {
      name: "email",
      type: "email",
      unique: true,
      required: true,
      index: true
    },
    {
      name: "name",
      type: "text",
      required: true
    },
    {
      name: "role",
      type: "select",
      // New team members can look at everything and change nothing until a super admin promotes them.
      defaultValue: "viewer",
      options: [
        { label: staffLabel.superAdmin, value: "admin" },
        { label: staffLabel.editorialCopywriter, value: "editor" },
        { label: staffLabel.eventHostDoorStaff, value: "staff" },
        { label: staffLabel.teamViewOnly, value: "viewer" }
      ],
      required: true,
      admin: { description: staffLabel.adminRoleDescription }
    },
    {
      // Setlist curator authority is granted, never derived: provisioning from a
      // verified staff-domain email creates role "viewer" and leaves this false.
      name: "setlistCurator",
      type: "checkbox",
      defaultValue: false,
      label: staffLabel.setlistCurator,
      access: {
        create: ({ req }) => isCmsSuperAdmin(req.user),
        update: ({ req }) => isCmsSuperAdmin(req.user)
      },
      admin: { description: staffLabel.setlistCuratorDescription }
    }
  ]
};
