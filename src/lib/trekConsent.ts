import { TREK_ACKNOWLEDGEMENTS, TREK_CONSENT_CHECKBOX_LABEL, TREK_TERMS_AND_CONDITIONS, TREK_TERMS_VERSION } from "@/constants/trekConsent";
import type { TrekConsent } from "@/types/order";

export function validTrekConsent(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const consent = value as Record<string, unknown>;
  return consent.accepted === true && consent.termsVersion === TREK_TERMS_VERSION
    && TREK_ACKNOWLEDGEMENTS.every(({ key }) => consent[key] === true);
}

// Called only after validation. Do not trust client timestamps or policy text.
export function recordTrekConsent(acceptedBy: unknown, now: string): TrekConsent {
  return {
    accepted: true, acceptedAt: now,
    acceptedBy: typeof acceptedBy === "string" ? acceptedBy : "",
    termsVersion: TREK_TERMS_VERSION, checkboxLabel: TREK_CONSENT_CHECKBOX_LABEL,
    clauses: TREK_TERMS_AND_CONDITIONS.map(({ num, title, badge, body }) => ({ num, title, badge, body })),
    acknowledgementLabels: TREK_ACKNOWLEDGEMENTS.map(({ label }) => label),
    cancellationPolicy: true, medicalFitness: true, riskWaiver: true, safetyGuidelines: true,
  };
}
