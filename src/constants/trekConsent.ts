export interface TrekConsentClause {
  num: string;
  icon: string;
  title: string;
  badge: string;
  badgeColor: string;
  body: string;
}

export const TREK_CONSENT_CHECKBOX_LABEL =
  "I have reviewed the booking details and full terms above and agree to them.";

export const TREK_TERMS_VERSION = "2026-12-20-mh-v2";

export const TREK_ORGANIZER_CANCELLATION =
  "If Visit Konkan cancels a trek batch due to extreme weather, safety concerns, or operational reasons, you may choose a full refund or a free transfer to an upcoming batch. Approved refunds are processed via the original payment method (where supported) within 5\u20137 business days.";

export const TREK_TERMS_AND_CONDITIONS: TrekConsentClause[] = [
  {
    num: "1",
    icon: "💰",
    title: "Cancellation and Refund Policy",
    badge: "Cancellation",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
    body: "Cancellations made more than 30 calendar days before the trek date receive 50% of the paid amount as booking credit for a future Visit Konkan event (subject to communicated validity/conditions). Cancellations within 30 days, no-shows, and voluntary withdrawals after the trek starts are non-refundable.",
  },
  {
    num: "2",
    icon: "🥾",
    title: "Fitness and Medical Responsibility",
    badge: "Fitness & Health",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
    body: "Participants are solely responsible for verifying they are physically and medically fit and must accurately disclose all medical conditions, injuries, allergies, and medications before the trek. Visit Konkan may restrict participation for safety and is not liable for incidents arising from undisclosed pre-existing conditions or missing personal medication.",
  },
  {
    num: "3",
    icon: "🛡️",
    title: "Personal Safety, Conduct & Rule Violations",
    badge: "Safety & Conduct",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
    body: "Participants must follow all trek leader instructions, stay with the group, carry required gear, and strictly avoid alcohol, intoxicants, or reckless behaviour. Leaving the designated route or ignoring safety instructions is at the participant's sole risk and responsibility, and may result in immediate removal without refund.",
  },
  {
    num: "4",
    icon: "⚠️",
    title: "Risk Acknowledgement (Inherent Risks)",
    badge: "Inherent Risks",
    badgeColor: "bg-orange-100 text-orange-800 border-orange-200",
    body: "Trekking and outdoor adventure activities involve inherent natural risks, including falls, slips, physical injuries, wildlife/insect encounters, illness, dehydration, exhaustion, unpredictable extreme weather, permanent disability, and, in rare circumstances, death. By participating, you knowingly and voluntarily accept these inherent risks.",
  },
  {
    num: "5",
    icon: "🗺️",
    title: "Route and Safety Decisions",
    badge: "Route Decisions",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
    body: "Routes, schedules, destinations, and activities may be modified, postponed, or cancelled due to weather, safety concerns, government restrictions, or unforeseen circumstances. Final safety decisions rest with authorized trek leaders and organizers, and participants must cooperate.",
  },
  {
    num: "6",
    icon: "🏥",
    title: "Insurance and Medical Coverage",
    badge: "Insurance",
    badgeColor: "bg-sky-100 text-sky-800 border-sky-200",
    body: "Standard budget trek fees do not include personal accident or medical insurance unless explicitly listed in the package inclusions. Participants are strongly advised to hold their own personal health/accident insurance covering outdoor trekking. Where batch-specific insurance is provided or required, details are shared before booking.",
  },
  {
    num: "7",
    icon: "🚑",
    title: "Emergency, Rescue and Evacuation",
    badge: "Emergency",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200",
    body: "In a medical emergency or accident, Visit Konkan will coordinate prompt first-aid and local rescue assistance. Hospitalisation, medical treatment, and specialized evacuation costs are covered through your personal insurance or borne directly, unless covered under batch-specific insurance or applicable statutory obligations.",
  },
  {
    num: "8",
    icon: "⚖️",
    title: "Liability, Personal Property & Jurisdiction",
    badge: "Legal",
    badgeColor: "bg-slate-100 text-slate-800 border-slate-200",
    body: "Participants are solely responsible for their personal belongings, valuables, and any loss or injury resulting from their own negligence, rule violations, route deviation, or undisclosed medical conditions. To the maximum extent permitted by law, Visit Konkan is not liable for inherent adventure risks, third-party services, or force majeure events beyond reasonable control. Nothing herein excludes statutory safety obligations or liability that cannot legally be excluded under Indian law. Disputes are governed by Indian law (jurisdiction: Maharashtra).",
  },
  {
    num: "9",
    icon: "🎒",
    title: "Package Inclusions and Exclusions",
    badge: "Package",
    badgeColor: "bg-teal-100 text-teal-800 border-teal-200",
    body: "Transport, meals, accommodation, permits, entry fees, insurance, and other facilities are provided only where specifically stated in the published trek package. Please review inclusions/exclusions before paying; any additional charges must be communicated before booking.",
  },
  {
    num: "10",
    icon: "🔄",
    title: "Organizer Cancellation and Refund Timing",
    badge: "Refund Timing",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
    body: TREK_ORGANIZER_CANCELLATION,
  },
  {
    num: "11",
    icon: "🪪",
    title: "Minor Participant Consent",
    badge: "Minors (<18)",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200",
    body: "Participants under 18 years of age must have written permission / No Objection Certificate (NOC) from a parent or legal guardian and participate under applicable supervision and safety arrangements.",
  },
  {
    num: "12",
    icon: "✍️",
    title: "Participant Agreement",
    badge: "Agreement",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
    body: "By booking and participating, you confirm that you have read and understood these Terms & Conditions (consistent with the Maharashtra Adventure Tourism Activities Policy, GR No. TDS2020/09/प्र.क्र.490/पर्यटन dated 24 Aug 2021), acknowledge the inherent risks, provided accurate medical and personal details, understand the cancellation/refund policy, and agree to follow all trek leader safety guidelines.",
  },
];

export const TREK_ACKNOWLEDGEMENTS = [
  {
    key: "cancellationPolicy",
    label:
      "I understand the cancellation, booking credit, and 5\u20137 business day organizer refund rules.",
  },
  {
    key: "medicalFitness",
    label:
      "I confirm all participants are medically fit, relevant conditions are disclosed, and any minor (<18) has parent/guardian NOC.",
  },
  {
    key: "riskWaiver",
    label:
      "I acknowledge the inherent trekking risks, that budget trek fees exclude personal insurance unless stated, and that medical/evacuation costs rely on my personal insurance or applicable law.",
  },
  {
    key: "safetyGuidelines",
    label:
      "I agree to follow trek leader safety instructions, stay with the group, and have shared these terms with everyone in this booking.",
  },
] as const;

export type TrekAcknowledgements = Record<
  (typeof TREK_ACKNOWLEDGEMENTS)[number]["key"],
  boolean
>;

export const EMPTY_TREK_ACKNOWLEDGEMENTS: TrekAcknowledgements = {
  cancellationPolicy: false,
  medicalFitness: false,
  riskWaiver: false,
  safetyGuidelines: false,
};
