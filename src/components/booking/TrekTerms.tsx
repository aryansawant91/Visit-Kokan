"use client";

import { Download } from "lucide-react";
import type { TrekConsentClauseSnapshot } from "@/types/order";

export default function TrekTerms({
  clauses,
  version,
  acceptedAt,
  acknowledgementLabels = [],
  compact = false,
}: {
  compact?: boolean;
  clauses: TrekConsentClauseSnapshot[];
  version?: string;
  acceptedAt?: string;
  acknowledgementLabels?: string[];
}) {
  const text = [
    "Visit Kokan - Trek booking terms",
    "Version: " + (version || "Not recorded"),
    ...(acceptedAt ? ["Acceptance recorded: " + acceptedAt] : []),
    "",
    ...clauses.map((c) => c.num + ". " + c.title + "\n" + c.body),
    ...acknowledgementLabels.map((label) => "Acknowledged: " + label),
  ].join("\n\n");

  return (
    <section
      className={
        compact
          ? "space-y-3 text-[13px] leading-[1.5]"
          : "space-y-4 text-sm leading-relaxed"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">Full booking terms</h3>
          <p className="text-xs text-slate-500">
            Version: {version || "Not recorded"}
            {acceptedAt ? " · Acceptance recorded: " + acceptedAt : ""}
          </p>
        </div>
        <a
          className="inline-flex items-center gap-1.5 rounded-lg border border-kokan-green/30 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-kokan-green transition hover:bg-emerald-100/70"
          download="visit-kokan-booking-terms.txt"
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
        >
          <Download className="h-3.5 w-3.5" />
          Download terms
        </a>
      </div>

      <div className={compact ? "space-y-2.5" : "space-y-3"}>
        {clauses.map((clause) => (
          <section
            key={clause.num}
            className={
              compact
                ? "rounded-xl border border-slate-200/80 bg-slate-50/60 p-3"
                : "rounded-xl border border-slate-200 p-4"
            }
          >
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-slate-900">
                {clause.num}. {clause.title}
              </h4>
              {clause.badge && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                  {clause.badge}
                </span>
              )}
            </div>
            <p className="text-slate-600">{clause.body}</p>
          </section>
        ))}
      </div>

      {acknowledgementLabels.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-slate-700">
          {acknowledgementLabels.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
