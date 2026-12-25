"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Info,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import {
  TREK_ACKNOWLEDGEMENTS,
  TREK_CONSENT_CHECKBOX_LABEL,
  TREK_TERMS_AND_CONDITIONS,
  TREK_TERMS_VERSION,
  type TrekAcknowledgements,
} from "@/constants/trekConsent";
import TrekTerms from "./TrekTerms";

const ALL_TRUE_ACKNOWLEDGEMENTS: TrekAcknowledgements = {
  cancellationPolicy: true,
  medicalFitness: true,
  riskWaiver: true,
  safetyGuidelines: true,
};

export default function TrekBookingReview({
  trekName,
  date,
  pickup,
  people,
  subtotal,
  discount,
  total,
  dueNow,
  loading,
  errors,
  onClose,
  onConfirm,
}: {
  trekName: string;
  date?: string;
  pickup: string;
  people: number;
  subtotal: number;
  discount: number;
  total: number;
  dueNow: number;
  loading: boolean;
  errors: string[];
  onClose: () => void;
  onConfirm: (value: TrekAcknowledgements, emergencyPhone?: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [accepted, setAccepted] = useState(false);
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const changeStep = (next: 1 | 2) => {
    setStep(next);
    if (content.current) content.current.scrollTop = 0;
    heading.current?.focus();
  };

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const cleanedEmergency = emergencyPhone.replace(/\D/g, "");
  const emergencyValid = cleanedEmergency.length >= 10;
  const ready = accepted && emergencyValid;
  const dueBeforeBoarding = Math.max(0, total - dueNow);
  const money = (amount: number) => "\u20b9" + amount.toLocaleString("en-IN");

  return (
    <dialog
      ref={dialog}
      aria-labelledby="booking-review-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onClose();
      }}
      className="m-auto box-border w-[calc(100vw-1rem)] max-w-xl max-h-[88dvh] overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm sm:rounded-3xl"
    >
      <div className="flex max-h-[88dvh] min-w-0 flex-col overflow-x-hidden text-sm leading-5">
        {/* Header */}
        <header className="shrink-0 border-b border-slate-200/80 bg-gradient-to-r from-[#f7faf8] via-white to-[#f7faf8] px-3.5 py-3 sm:px-5 sm:py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1.5">
              {/* Stepper Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium sm:gap-2 sm:text-xs">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 sm:px-2.5 ${
                    step === 1
                      ? "bg-kokan-green text-white"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {step === 2 ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <span>1</span>
                  )}
                  Review details
                </span>
                <span className="text-slate-300">/</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 sm:px-2.5 ${
                    step === 2
                      ? "bg-kokan-green text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <span>2</span>
                  Consent &amp; confirm
                </span>
              </div>

              <h2
                ref={heading}
                tabIndex={-1}
                id="booking-review-title"
                className="text-base font-bold tracking-tight text-slate-900 focus:outline-none sm:text-lg"
              >
                {step === 1 ? "Review your booking" : "Your consent"}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                autoFocus
                type="button"
                disabled={loading}
                onClick={() => (step === 2 ? changeStep(1) : onClose())}
                className="inline-flex min-h-8 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50 sm:min-h-9 sm:px-3.5 sm:text-xs"
              >
                {step === 2 && <ArrowLeft className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
                {step === 2 ? "Back" : "Edit"}
              </button>
              <button
                type="button"
                aria-label="Close booking review"
                disabled={loading}
                onClick={onClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 sm:h-9 sm:w-9"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Body */}
        <div
          ref={content}
          className="min-h-0 min-w-0 flex-1 space-y-3.5 overflow-y-auto overflow-x-hidden px-3.5 py-3.5 sm:space-y-4 sm:px-5 sm:py-4"
        >
          {/* Step 1: Review Details */}
          <div hidden={step !== 1} className="space-y-3.5 sm:space-y-4">
            {/* Trip & Payment Summary Card */}
            <section className="overflow-hidden rounded-2xl border border-emerald-900/10 bg-[#f6faf7]">
              <div className="space-y-3 p-3.5 sm:p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-kokan-green">
                      Trek Summary
                    </span>
                    <h3 className="mt-0.5 break-words text-sm font-bold text-slate-900 sm:text-base">
                      {trekName}
                    </h3>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200/80">
                    <Users className="h-3.5 w-3.5 text-kokan-green" />
                    {people} {people === 1 ? "participant" : "participants"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 ring-1 ring-slate-200/70">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-kokan-green" />
                    <span className="break-words">
                      {date || "Date not specified — confirm with organizer"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 ring-1 ring-slate-200/70">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-kokan-green" />
                    <span className="break-words">
                      Pickup: {pickup || "Not selected"}
                    </span>
                  </span>
                </div>

                {/* Amount Cards */}
                <dl className="grid grid-cols-3 gap-2 pt-1 sm:gap-2.5">
                  <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70 sm:p-3">
                    <dt className="text-[10px] font-medium text-slate-500 sm:text-[11px]">
                      Total
                    </dt>
                    <dd className="mt-0.5 text-sm font-bold text-slate-900 sm:text-base">
                      {money(total)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-emerald-50/90 p-2.5 ring-1 ring-emerald-200 sm:p-3">
                    <dt className="text-[10px] font-medium text-emerald-800 sm:text-[11px]">
                      Pay Now
                    </dt>
                    <dd className="mt-0.5 text-sm font-bold text-kokan-green sm:text-base">
                      {money(dueNow)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70 sm:p-3">
                    <dt className="text-[10px] font-medium text-slate-500 sm:text-[11px]">
                      Due Later
                    </dt>
                    <dd className="mt-0.5 text-sm font-bold text-slate-900 sm:text-base">
                      {money(dueBeforeBoarding)}
                    </dd>
                  </div>
                </dl>

                {/* Price Breakdown Toggle */}
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => setBreakdownOpen((prev) => !prev)}
                    aria-expanded={breakdownOpen}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-kokan-green hover:underline"
                  >
                    <span>
                      {breakdownOpen
                        ? "Hide price breakdown"
                        : "View price breakdown"}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        breakdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {breakdownOpen && (
                    <div className="mt-2 space-y-1.5 rounded-xl border border-slate-200/80 bg-white p-3 text-xs">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Subtotal</span>
                        <span className="font-medium text-slate-900">
                          {money(subtotal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Discount</span>
                        <span
                          className={`font-medium ${
                            discount > 0 ? "text-emerald-700" : "text-slate-900"
                          }`}
                        >
                          {discount > 0 ? `-${money(discount)}` : money(0)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 font-semibold text-slate-900">
                        <span>Total</span>
                        <span>{money(total)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Key Booking Conditions */}
            <section
              aria-label="Key booking conditions"
              className="space-y-2.5"
            >
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Key Booking Conditions
              </h3>
              <div className="grid gap-2 text-[13px] leading-[1.45] sm:gap-2.5">
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 sm:gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                    <ShieldAlert className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">Cancellation</p>
                    <p className="text-slate-600">
                      More than 30 days: 50% credit. Within 30 days, no-show or
                      voluntary withdrawal: non-refundable.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 sm:gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-kokan-green">
                    <RefreshCw className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">If we cancel</p>
                    <p className="text-slate-600">
                      For extreme weather, safety concerns, or operational
                      reasons, choose a full refund (5–7 business days) or free
                      transfer to an upcoming batch.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 sm:gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-700">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      Risks, insurance &amp; safety
                    </p>
                    <p className="text-slate-600">
                      Trekking involves inherent risks (falls, injury, illness,
                      extreme weather, or rarely disability/death). Routes may
                      change for safety. Budget trek fees do not include
                      personal insurance unless stated; participants are advised
                      to carry personal health/accident cover.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-[13px] text-amber-950">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p className="min-w-0">
                  <strong>Review package inclusions &amp; exclusions.</strong>{" "}
                  Transport, meals, permits, insurance and extra charges apply
                  only as stated in the trek package.{" "}
                  <Link
                    href="/contact"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-amber-900 underline decoration-amber-600/60 underline-offset-2 hover:text-amber-950"
                  >
                    Contact us (new tab)
                  </Link>
                </p>
              </div>
            </section>

            {/* Full Terms (Always Visible — No Hidden Clauses) */}
            <section
              aria-label="Full booking terms and conditions"
              className="overflow-hidden rounded-2xl border border-kokan-green/25 bg-[#f6faf7]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-3.5 py-3 sm:px-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-kokan-green shadow-sm ring-1 ring-emerald-900/10">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-semibold text-kokan-green">
                      Full Terms &amp; Conditions
                    </span>
                    <span className="block text-[11px] text-slate-500 sm:text-xs">
                      Maharashtra Adventure Tourism Policy compliant · v
                      {TREK_TERMS_VERSION}
                    </span>
                  </div>
                </div>
              </div>
              <div className="bg-white p-3.5 sm:p-4">
                <TrekTerms
                  compact
                  clauses={TREK_TERMS_AND_CONDITIONS}
                  version={TREK_TERMS_VERSION}
                />
              </div>
            </section>
          </div>

          {/* Step 2: Consent & Emergency Contact */}
          <div hidden={step !== 2} className="space-y-3.5 sm:space-y-4">
            {/* Compact Booking Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-3 sm:px-4">
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold text-slate-900">
                  {trekName}
                </p>
                <p className="text-xs text-slate-600">
                  {people} {people === 1 ? "participant" : "participants"}
                  {date ? ` · ${date}` : ""}
                  {pickup ? ` · ${pickup}` : ""}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="block text-[11px] text-slate-500">
                  Total Payable
                </span>
                <strong className="text-base font-bold text-slate-900">
                  {money(total)}
                </strong>
              </div>
            </div>

            {/* Emergency Contact Number (Mandatory) */}
            <div
              className={`rounded-2xl border p-3.5 transition ${
                emergencyValid
                  ? "border-emerald-200 bg-white"
                  : "border-amber-200 bg-amber-50/30"
              }`}
            >
              <label
                htmlFor="trek-emergency-phone"
                className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800"
              >
                <span className="inline-flex items-center gap-1.5">
                  <PhoneCall className="h-3.5 w-3.5 shrink-0 text-kokan-green" />
                  Emergency Contact Number{" "}
                  <span className="text-red-500">*</span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    emergencyValid
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {emergencyValid ? "Ready" : "Required"}
                </span>
              </label>
              <input
                id="trek-emergency-phone"
                type="tel"
                inputMode="tel"
                required
                disabled={loading}
                value={emergencyPhone}
                onChange={(event) =>
                  setEmergencyPhone(
                    event.target.value.replace(/[^\d+\-\s]/g, "").slice(0, 15)
                  )
                }
                placeholder="e.g. 9876543210 (family or friend)"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-kokan-green focus:outline-none"
              />
              {emergencyPhone.trim().length === 0 ? (
                <p className="mt-1.5 text-[11px] font-medium text-amber-800">
                  Required — enter a 10-digit emergency number (family or
                  friend).
                </p>
              ) : !emergencyValid ? (
                <p className="mt-1.5 text-[11px] font-medium text-red-600">
                  Please enter a valid 10-digit emergency contact number.
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-emerald-700">
                  Used only by trek leaders to reach your family/friend in an
                  emergency.
                </p>
              )}
            </div>

            {/* Key Confirmations Summary (Single Acceptance Below) */}
            <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-[13px] leading-[1.45]">
              <h3 className="mb-2 font-bold text-slate-900">
                By confirming below, you agree to all of the following:
              </h3>
              <ul className="space-y-2">
                {TREK_ACKNOWLEDGEMENTS.map(({ key, label }) => (
                  <li
                    key={key}
                    className="flex items-start gap-2 text-slate-700"
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        accepted ? "text-kokan-green" : "text-slate-400"
                      }`}
                    />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {errors.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
            >
              {errors.map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <footer className="shrink-0 border-t border-slate-200/80 bg-white px-3.5 py-3 sm:px-5 sm:py-3.5">
          {step === 2 && (
            <label
              htmlFor="trek-policy-accept"
              className={`mb-2.5 block min-h-11 cursor-pointer rounded-xl border p-3 text-[13px] leading-[1.45] transition ${
                accepted
                  ? "border-kokan-green/50 bg-emerald-50"
                  : "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50"
              }`}
            >
              <span className="flex items-start gap-2.5 sm:gap-3">
                <input
                  id="trek-policy-accept"
                  type="checkbox"
                  checked={accepted}
                  disabled={loading}
                  onChange={(event) => setAccepted(event.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#2D6A4F]"
                />
                <span>
                  <strong className="block text-kokan-green">
                    I agree to all points above &amp; the booking policy
                  </strong>
                  <span className="text-slate-700">
                    {TREK_CONSENT_CHECKBOX_LABEL}
                  </span>
                </span>
              </span>
            </label>
          )}

          {step === 1 ? (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs text-slate-600">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  Review the full terms above, then proceed to policy
                  acceptance.
                </span>
              </p>
              <button
                type="button"
                onClick={() => changeStep(2)}
                className="w-full rounded-xl bg-kokan-green px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-kokan-green/90"
              >
                Continue to policy acceptance
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {dueNow > 0
                    ? `Pay now: ${money(dueNow)}`
                    : `Pay before boarding: ${money(total)}`}
                </span>
                {!ready && (
                  <span className="font-medium text-amber-700">
                    {!emergencyValid
                      ? "Enter 10-digit emergency number"
                      : "Tick the box above to confirm"}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={loading || !ready}
                onClick={() =>
                  onConfirm(
                    ALL_TRUE_ACKNOWLEDGEMENTS,
                    emergencyPhone.trim() || undefined
                  )
                }
                className="w-full rounded-xl bg-kokan-green px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-kokan-green/90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading
                  ? "Processing..."
                  : dueNow > 0
                  ? "Agree & continue to payment"
                  : "Agree & confirm booking"}
              </button>
            </div>
          )}
        </footer>
      </div>
    </dialog>
  );
}
