export interface TrekConsentClause {
  num: string;
  icon: string;
  title: string;
  badge: string;
  badgeColor: string;
  body: string;
}

export const TREK_CONSENT_CHECKBOX_LABEL =
  "I agree to the Terms & Cancellation Policy";

export const TREK_TERMS_VERSION = "2026-12";

export const TREK_TERMS_AND_CONDITIONS: TrekConsentClause[] = [
  {
    num: "1",
    icon: "💰",
    title: "Cancellation Policy",
    badge: "Cancellation Policy",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
    body: "Cancellations more than 30 days before the trek receive a 50% credit. Cancellations within 30 days, no-shows, or voluntary withdrawal are non-refundable.",
  },
  {
    num: "2",
    icon: "🥾",
    title: "Fitness & Medical Responsibility",
    badge: "Fitness & Health",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200",
    body: "You are responsible for ensuring you are physically and medically fit to participate. Any relevant medical condition, injury, or medication must be disclosed before the trek.",
  },
  {
    num: "3",
    icon: "🛡️",
    title: "Personal Safety",
    badge: "Safety",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
    body: "You are responsible for your own safety and conduct. Follow trek leader instructions, stay with the group, and avoid reckless or unsafe behaviour.",
  },
  {
    num: "4",
    icon: "⚠️",
    title: "Risk Acknowledgement",
    badge: "Risk Waiver",
    badgeColor: "bg-orange-100 text-orange-800 border-orange-200",
    body: "Trekking involves serious risks, including falls, injury, illness, extreme weather, permanent disability, and, in rare cases, death. By participating, you knowingly and voluntarily accept these risks.",
  },
  {
    num: "5",
    icon: "🗺️",
    title: "Route & Safety Decisions",
    badge: "Route Decisions",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
    body: "Routes, schedules, or activities may be changed or cancelled due to weather, safety concerns, government restrictions, or circumstances beyond our control.",
  },
  {
    num: "6",
    icon: "📋",
    title: "Liability & Emergency Costs",
    badge: "Liability",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200",
    body: "To the extent permitted by law, organizers are not liable for losses caused by inherent trekking risks, participant actions, or events beyond reasonable control. Rescue, evacuation, and medical expenses are the participant's responsibility.",
  },
  {
    num: "7",
    icon: "✍️",
    title: "Participant Agreement",
    badge: "Agreement",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
    body: "By booking and participating, you confirm that you understand the risks, accept personal responsibility, agree to follow safety instructions, and accept these terms.",
  },
];
