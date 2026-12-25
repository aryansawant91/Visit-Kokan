"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import {
  Clock,
  CheckCircle,
  XCircle,
  LogOut,
  Pencil,
  Save,
  X,
  Phone,
  MapPin,
  Building2,
  FileText,
  AlertTriangle,
  ArrowLeft,
  MessageCircle,
} from "lucide-react";

export default function VendorPendingPage() {
  const { profile, logout, refreshProfile } = useAuth();
  const router = useRouter();

  const status = profile?.vendorStatus ?? "pending";

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [formError, setFormError] = useState("");

  // Editable fields
  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (status === "approved") {
      router.replace("/vendor/dashboard");
    }
  }, [status, router]);

  useEffect(() => {
    if (!profile) return;
    const bName = profile.businessName ?? "";
    const bAddr = profile.businessAddress ?? "";
    const bGst = profile.gstNumber ?? "";
    const bPhone = profile.phone ?? "";
    setBusinessName(bName);
    setBusinessAddress(bAddr);
    setGstNumber(bGst);
    setPhone(bPhone);

    // Auto-open Business Details form if a Google-registered vendor is missing required info
    const missingRequired =
      !bName.trim() ||
      !bAddr.trim() ||
      bPhone.replace(/\D/g, "").length < 10;
    if (missingRequired) {
      setEditing(true);
    }
  }, [profile]);

  if (status === "approved") {
    return null;
  }

  const cleanedPhone = phone.replace(/\D/g, "");
  const isProfileIncomplete =
    !profile?.businessName?.trim() ||
    !profile?.businessAddress?.trim() ||
    (profile?.phone ?? "").replace(/\D/g, "").length < 10;

  async function handleSave() {
    if (!profile?.uid) return;
    setFormError("");

    if (!businessName.trim()) {
      setFormError("Business name is required.");
      return;
    }
    if (!businessAddress.trim()) {
      setFormError("Business address is required.");
      return;
    }
    if (cleanedPhone.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, "users", profile.uid), {
        businessName: businessName.trim(),
        businessAddress: businessAddress.trim(),
        gstNumber: gstNumber.trim(),
        phone: phone.trim(),
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      setEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err) {
      console.error("Failed to update profile:", err);
      setFormError("Could not save details. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setFormError("");
    setBusinessName(profile?.businessName ?? "");
    setBusinessAddress(profile?.businessAddress ?? "");
    setGstNumber(profile?.gstNumber ?? "");
    setPhone(profile?.phone ?? "");
    setEditing(false);
  }

  async function handleLogout() {
    await logout();
    router.replace("/");
  }

  const statusConfig = {
    pending: {
      icon: <Clock className="w-6 h-6 text-amber-500" />,
      bg: "bg-amber-50",
      border: "border-amber-200",
      badge: "bg-amber-100 text-amber-700 border-amber-200",
      title: isProfileIncomplete ? "Complete Your Business Details" : "Under Review",
      message: isProfileIncomplete
        ? "Welcome! Since you signed in with Google, please fill in your Business Name, Mobile Number, and Business Address below so our team can review and approve your partner account."
        : "Your vendor application is being reviewed by our team. This usually takes 1–2 business days. We'll notify you by email once a decision is made.",
    },
    rejected: {
      icon: <XCircle className="w-6 h-6 text-red-500" />,
      bg: "bg-red-50",
      border: "border-red-200",
      badge: "bg-red-100 text-red-700 border-red-200",
      title: "Application Rejected",
      message:
        "Unfortunately your application was not approved at this time. You can update your business details below and contact us to reapply.",
    },
  };

  const cfg =
    statusConfig[status as keyof typeof statusConfig] ?? statusConfig.pending;

  return (
    <div className="min-h-screen bg-kokan-cream/30">
      {/* ── Top bar ── */}
      <header className="border-b border-kokan-sand/40 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-kokan-earth/70 hover:text-kokan-green border border-kokan-sand/50 rounded-full px-3 py-1.5 bg-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </Link>
            <Link href="/" className="flex items-center gap-1.5">
              <span className="text-xl">🌿</span>
              <span className="font-playfair text-lg font-bold text-kokan-earth">
                Visit Kokan
              </span>
            </Link>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-kokan-earth/55 hover:text-red-500 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* ── Greeting ── */}
        <div>
          <h1 className="font-playfair text-2xl font-bold text-kokan-earth">
            Hey, {profile?.displayName?.split(" ")[0] ?? "there"} 👋
          </h1>
          <p className="text-kokan-earth/55 text-sm mt-0.5">
            Here&apos;s the status of your host / vendor application.
          </p>
        </div>

        {/* ── Status card ── */}
        <div
          className={`rounded-2xl border ${cfg.border} ${cfg.bg} p-5 sm:p-6 flex gap-4`}
        >
          <div className="flex-shrink-0 mt-0.5">
            {isProfileIncomplete && status === "pending" ? (
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            ) : (
              cfg.icon
            )}
          </div>
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-semibold text-kokan-earth text-base">
                {cfg.title}
              </h2>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${cfg.badge}`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </span>
            </div>
            <p className="text-sm text-kokan-earth/70 leading-relaxed">
              {cfg.message}
            </p>

            {status === "pending" && (
              <div className="pt-1">
                <div className="flex items-center gap-0 mt-3">
                  {[
                    { label: "Signed in", done: true },
                    {
                      label: "Business details",
                      done: !isProfileIncomplete,
                      active: isProfileIncomplete,
                    },
                    {
                      label: "Under review",
                      done: false,
                      active: !isProfileIncomplete,
                    },
                  ].map((step, i) => (
                    <div key={step.label} className="flex items-center">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition-all ${
                            step.done
                              ? "bg-kokan-green border-kokan-green"
                              : step.active
                              ? "bg-white border-amber-400"
                              : "bg-white border-kokan-sand/50"
                          }`}
                        >
                          {step.done ? (
                            <CheckCircle className="w-3 h-3 text-white" />
                          ) : step.active ? (
                            <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                          ) : null}
                        </div>
                        <span
                          className={`text-[11px] sm:text-xs mt-1 whitespace-nowrap ${
                            step.done
                              ? "text-kokan-green font-medium"
                              : step.active
                              ? "text-amber-700 font-medium"
                              : "text-kokan-earth/35"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                      {i < 2 && (
                        <div
                          className={`h-0.5 w-10 sm:w-12 mx-1 mb-4 rounded ${
                            step.done ? "bg-kokan-green" : "bg-kokan-sand/30"
                          }`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {status === "pending" && (
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <a
                  href="#business-details-card"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-800 hover:bg-amber-100/60 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {isProfileIncomplete ? "Fill Business Details" : "Edit Business Details"}
                </a>
                {!isProfileIncomplete && (
                  <a
                    href={`https://wa.me/918432587706?text=${encodeURIComponent(
                      `Hi Visit Kokan Team! I have submitted my Host/Vendor application.\nBusiness: ${profile?.businessName || businessName}\nName: ${profile?.displayName || ""}\nPhone: ${profile?.phone || phone}\nEmail: ${profile?.email || ""}\nPlease review my application.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#25D366] text-white hover:bg-[#1ebe5d] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp Team
                  </a>
                )}
              </div>
            )}

            {status === "rejected" && (
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://wa.me/918432587706?text=${encodeURIComponent(
                    `Hi Visit Kokan Team! My host/vendor application for "${profile?.businessName || businessName}" was rejected. I've updated my details and would like to reapply.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#25D366] text-white hover:bg-[#1ebe5d] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Team
                </a>
                <a
                  href="mailto:konkanvisit@gmail.com"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                >
                  Email Support →
                </a>
              </div>
            )}
          </div>
        </div>

        {/* ── Save success toast ── */}
        {saveSuccess && (
          <div className="flex items-center gap-2 bg-kokan-green/10 border border-kokan-green/30 text-kokan-green rounded-xl px-4 py-3 text-sm font-medium">
            <CheckCircle className="w-4 h-4" />
            Business details saved! Your application is ready for review.
          </div>
        )}

        {/* ── Business details card ── */}
        <div
          id="business-details-card"
          className="bg-white border border-kokan-sand/40 rounded-2xl overflow-hidden shadow-2xs"
        >
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-kokan-sand/30">
            <div>
              <h3 className="font-semibold text-kokan-earth text-sm">
                Business Details
              </h3>
              <p className="text-[11px] text-kokan-earth/50 mt-0.5">
                Fields marked with <span className="text-red-500 font-semibold">*</span> are required for approval
              </p>
            </div>
            {!editing ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 text-xs text-kokan-green font-semibold hover:text-kokan-green/70 transition-colors px-3 py-1.5 rounded-lg bg-kokan-green/10"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                {!isProfileIncomplete && (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="flex items-center gap-1 text-xs text-kokan-earth/50 hover:text-kokan-earth/75 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 text-xs bg-kokan-green text-white px-3.5 py-1.5 rounded-lg font-semibold hover:bg-kokan-green/90 transition-colors disabled:opacity-60"
                >
                  {saving ? (
                    <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Save details
                </button>
              </div>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            {/* Business name */}
            <Field
              icon={<Building2 className="w-4 h-4" />}
              label="Business name"
              required
              value={businessName}
              editing={editing}
              onChange={setBusinessName}
              placeholder="e.g. Kokan Stays & Spices"
            />

            {/* Phone */}
            <Field
              icon={<Phone className="w-4 h-4" />}
              label="Mobile number"
              required
              value={phone}
              editing={editing}
              onChange={(v) => setPhone(v.replace(/[^\d+\-\s]/g, "").slice(0, 15))}
              placeholder="e.g. 9876543210"
              type="tel"
              helperText="10-digit WhatsApp / contact number for verification"
            />

            {/* Business address */}
            <Field
              icon={<MapPin className="w-4 h-4" />}
              label="Full business address"
              required
              multiline
              value={businessAddress}
              editing={editing}
              onChange={setBusinessAddress}
              placeholder={"House/Plot No., Landmark\nVillage/Town, Taluka, District - Pincode"}
              helperText="Include house/shop no., landmark, village/town, taluka, district, and pincode"
            />

            {/* GST */}
            <Field
              icon={<FileText className="w-4 h-4" />}
              label="GST number"
              value={gstNumber}
              editing={editing}
              onChange={setGstNumber}
              placeholder="22AAAAA0000A1Z5 (optional)"
            />

            {editing && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-kokan-green text-white text-sm font-semibold hover:bg-kokan-green/90 transition-colors disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Saving..." : "Save Business Details"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── While waiting ── */}
        <div className="bg-white border border-kokan-sand/40 rounded-2xl p-5 sm:p-6">
          <h3 className="font-semibold text-kokan-earth text-sm mb-3">
            While you wait, explore Kokan
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/destinations"
              className="flex items-center gap-2.5 p-3 rounded-xl border border-kokan-sand/40 hover:border-kokan-green/40 hover:bg-kokan-green/5 transition-all group"
            >
              <span className="text-xl">🏖️</span>
              <span className="text-sm text-kokan-earth/70 group-hover:text-kokan-earth transition-colors">
                Destinations
              </span>
            </Link>
            <Link
              href="/products"
              className="flex items-center gap-2.5 p-3 rounded-xl border border-kokan-sand/40 hover:border-kokan-green/40 hover:bg-kokan-green/5 transition-all group"
            >
              <span className="text-xl">🥭</span>
              <span className="text-sm text-kokan-earth/70 group-hover:text-kokan-earth transition-colors">
                Local products
              </span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ── Reusable field component ── */
function Field({
  icon,
  label,
  required = false,
  multiline = false,
  value,
  editing,
  onChange,
  placeholder,
  type = "text",
  helperText,
}: {
  icon: React.ReactNode;
  label: string;
  required?: boolean;
  multiline?: boolean;
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  helperText?: string;
}) {
  const isMissing = required && !value.trim();
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-kokan-sand/20 flex items-center justify-center text-kokan-earth/50 mt-0.5">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className="text-xs font-medium text-kokan-earth/65">
            {label}{" "}
            {required ? (
              <span className="text-red-500 font-bold">*</span>
            ) : (
              <span className="text-kokan-earth/35 font-normal">(Optional)</span>
            )}
          </p>
          {required && isMissing && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
              Required
            </span>
          )}
        </div>
        {editing ? (
          <>
            {multiline ? (
              <textarea
                rows={3}
                required={required}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`w-full border rounded-lg px-3 py-2 text-sm text-kokan-earth bg-white focus:outline-none focus:ring-2 focus:ring-kokan-green/30 focus:border-kokan-green/50 transition-all placeholder:text-kokan-earth/30 resize-y ${
                  isMissing ? "border-amber-300" : "border-kokan-sand"
                }`}
              />
            ) : (
              <input
                type={type}
                required={required}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={`w-full border rounded-lg px-3 py-2 text-sm text-kokan-earth bg-white focus:outline-none focus:ring-2 focus:ring-kokan-green/30 focus:border-kokan-green/50 transition-all placeholder:text-kokan-earth/30 ${
                  isMissing ? "border-amber-300" : "border-kokan-sand"
                }`}
              />
            )}
            {helperText && (
              <p className="text-[11px] text-kokan-earth/45 mt-1">{helperText}</p>
            )}
          </>
        ) : (
          <p
            className={`text-sm text-kokan-earth font-medium ${
              multiline ? "whitespace-pre-line break-words" : "truncate"
            }`}
          >
            {value || (
              <span className="text-kokan-earth/35 font-normal italic">
                Not provided
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
