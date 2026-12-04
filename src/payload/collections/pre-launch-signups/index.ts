import type { CollectionConfig } from "payload";
import { isCmsSuperAdmin, isCmsStaff, isCmsTeam } from "@/lib/auth/access";
import { staffLabel } from "@/payload/staff-labels";

const label = staffLabel;

/**
 * Pre-launch sign-ups from the Teaser (owner, 29 Nov: "Lead them sign up email and phone number, and just ask few
 * questions"). Written only by the sign-up route on the server (src/lib/pre-launch/signup.server.ts); nobody creates
 * rows through the API or admin. The team sees the list; only staff see the email and phone.
 */
export const PreLaunchSignups: CollectionConfig = {
  slug: "pre-launch-signups",
  labels: { singular: label.preLaunchSignup, plural: label.preLaunchSignups },
  admin: {
    useAsTitle: "createdAt",
    defaultColumns: ["createdAt", "locale", "phoneVerifiedAt", "messageConsent", "consentVersion"],
    group: label.websiteCopy,
    description: label.preLaunchSignupsDescription
  },
  access: {
    admin: ({ req }) => isCmsTeam(req.user),
    read: ({ req }) => isCmsTeam(req.user),
    create: () => false,
    update: ({ req }) => isCmsSuperAdmin(req.user),
    delete: ({ req }) => isCmsSuperAdmin(req.user)
  },
  fields: [
    { name: "email", type: "text", label: label.preLaunchEmail, required: true, unique: true, index: true,
      access: { read: ({ req }) => isCmsStaff(req.user) } },
    { name: "phone", type: "text", label: label.preLaunchPhone, unique: true, index: true,
      admin: { description: label.preLaunchPhoneDescription },
      access: { read: ({ req }) => isCmsStaff(req.user) } },
    { name: "phoneVerifiedAt", type: "date", label: label.preLaunchPhoneVerifiedAt, admin: { readOnly: true } },
    {
      name: "answers",
      type: "array",
      label: label.preLaunchAnswers,
      admin: { readOnly: true, description: label.preLaunchAnswersDescription },
      fields: [
        { name: "key", type: "text", required: true },
        { name: "question", type: "text", required: true },
        { name: "answer", type: "textarea" }
      ]
    },
    { name: "locale", type: "select", options: ["ko", "en"], required: true, defaultValue: "ko", admin: { readOnly: true } },
    { name: "consentAt", type: "date", label: label.preLaunchConsentAt, required: true, admin: { readOnly: true } },
    { name: "consentVersion", type: "text", label: label.preLaunchConsentVersion, required: true, admin: { readOnly: true } },
    // Promotional messages need their own opt-in, apart from the privacy consent (정보통신망법 §50). Unticked unless the
    // visitor checks the box and confirms from their inbox. Exports must require both consent and confirmation.
    { name: "messageConsent", type: "checkbox", label: label.preLaunchMessageConsent, defaultValue: false, admin: { readOnly: true }, access: { update: () => false } },
    { name: "messageConsentAt", type: "date", label: label.preLaunchMessageConsentAt, admin: { readOnly: true } },
    { name: "messageConsentVersion", type: "text", label: label.preLaunchMessageConsentVersion, admin: { readOnly: true } },
    { name: "messageConfirmedAt", type: "date", label: label.preLaunchMessageConfirmedAt,
      admin: { readOnly: true }, access: { update: () => false } },
    { name: "messageConfirmationHash", type: "text", unique: true, hidden: true,
      access: { read: () => false, update: () => false }, custom: { "plugin-import-export": { disabled: true } } },
    { name: "messageConfirmationEmail", type: "text", hidden: true,
      access: { read: () => false, update: () => false }, custom: { "plugin-import-export": { disabled: true } } },
    { name: "messageConfirmationExpiresAt", type: "date", hidden: true,
      access: { read: () => false, update: () => false }, custom: { "plugin-import-export": { disabled: true } } },
    { name: "source", type: "text", defaultValue: "pre-launch-modal", admin: { readOnly: true } }
  ],
  timestamps: true
};
