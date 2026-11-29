import english from "../../../messages/en.json";
import type { GlobalConfig } from "payload";
import { staffWrite, teamRead } from "../collections/access";

const label = english.Staff.schema;

/** Today's questions, the defaults and the placeholders staff see (owner can change all of them here). */
export const preLaunchDefaultQuestions = [
  { key: "working-on", en: "What are you working on right now?", ko: "요즘 어떤 일을 하고 계세요?" },
  { key: "heard-from", en: "How did you hear about Sophomores?", ko: "Sophomores는 어떻게 알게 되셨어요?" },
  { key: "worth-it", en: "What would make the evening worth it for you?", ko: "어떤 저녁이라면 시간을 내고 싶으세요?" }
] as const;

/** The privacy consent text's version (PreLaunch.privacyConsent/privacyDetails); bump it whenever that wording changes. */
export const preLaunchConsentVersion = "2026-11-30";

/** The message consent text's version (PreLaunch.messagesConsent/messagesDetails); bump it whenever that wording changes. */
export const preLaunchMessageConsentVersion = "2026-11-30";

/**
 * The questions in the Teaser's sign-up (owner rule, 29 Nov: admin-editable). Each shows as one step after the phone,
 * in this order; the key stays fixed so answers keep their meaning when a label is reworded.
 */
export const PreLaunchForm: GlobalConfig = {
  slug: "pre-launch-form",
  label: label.preLaunchForm,
  admin: { description: label.preLaunchFormDescription },
  access: { read: teamRead, update: staffWrite },
  fields: [
    {
      name: "questions",
      type: "array",
      label: label.preLaunchQuestions,
      admin: { description: label.preLaunchQuestionsDescription },
      maxRows: 6,
      defaultValue: preLaunchDefaultQuestions.map(({ key, en }) => ({ key, label: en, required: false })),
      fields: [
        { name: "key", type: "text", required: true, label: label.preLaunchQuestionKey,
          admin: { description: label.preLaunchQuestionKeyDescription } },
        { name: "label", type: "text", required: true, localized: true, label: label.preLaunchQuestionLabel,
          admin: { description: label.preLaunchQuestionLabelDescription, placeholder: preLaunchDefaultQuestions[0].en } },
        { name: "placeholder", type: "text", localized: true, label: label.preLaunchQuestionPlaceholder },
        { name: "required", type: "checkbox", defaultValue: false, label: label.preLaunchQuestionRequired }
      ]
    }
  ]
};
