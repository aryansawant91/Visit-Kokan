import Link from "next/link";
import type { Metadata } from "next";
import Footer from "@/components/layout/Footer";
import {
  ShieldCheck,
  Lock,
  Database,
  Share2,
  Cookie,
  UserCheck,
  Baby,
  Mail,
  ArrowLeft,
  FileText,
  CreditCard,
  Compass,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | Visit Kokan",
  description:
    "Learn how Visit Kokan collects, protects, and uses your personal information across trek bookings, homestay reservations, local products, and Konkan Mitra AI.",
};

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "No Data Selling",
    desc: "We never sell or rent your personal details to third-party marketers or brokers.",
  },
  {
    icon: CreditCard,
    title: "Zero Card Storage",
    desc: "Payments run through Razorpay. We never store your card numbers, CVV, or UPI PINs.",
  },
  {
    icon: UserCheck,
    title: "DPDP Act Aligned",
    desc: "Request access, correction, or deletion of your data anytime via email.",
  },
];

const SECTIONS = [
  {
    id: "information-we-collect",
    number: "01",
    icon: Database,
    title: "Information We Collect",
    intro:
      "We collect only the information necessary to deliver safe trek expeditions, authentic Konkan stays, local product deliveries, and personalized trip planning:",
    bullets: [
      {
        label: "My trips and offline copies",
        text: "Signed-in trips, packing lists and memories are stored with your account. Guest trips, offline snapshots and device preferences stay in this browser. Anyone using this device can read offline copies, even after sign-out. Remove them from Offline guides. Optional Mitra personalisation shares selected place names and preferences with our AI provider.",
      },
      {
        label: "Account & Profile Details",
        text: "Name, email address, phone number, and authentication identifiers when you sign in using Google, Email, or Mobile OTP.",
      },
      {
        label: "Trek & Batch Booking Data",
        text: "Traveler names, seat count, preferred pickup point, food preference (Veg / Non-Veg), and emergency contact details required for batch manifests and safety.",
      },
      {
        label: "Product & Delivery Information",
        text: "Shipping address, pin code, and order history when you purchase authentic Konkan products such as kokum, spices, or seasonal Alphonso mangoes.",
      },
      {
        label: "Konkan Mitra AI & Usage Insights",
        text: "Questions you ask our Konkan Mitra AI assistant and aggregated page/feature interactions (via Google Analytics 4) to improve route guides and service quality.",
      },
      {
        label: "Saved places and location",
        text: "Guest favourites stay in your browser. Signed-in favourites are stored with your account. Near me uses your location on your device to sort mapped destinations when you allow it.",
      },
      {
        label: "Site search",
        text: "We count short search phrases and searches with no results by day to improve our guides. These counts do not include your account ID or GPS coordinates. Please avoid typing personal information into search.",
      },
    ],
  },
  {
    id: "how-we-use",
    number: "02",
    icon: Compass,
    title: "How We Use Your Information",
    intro: "Your information is used strictly for operating and improving Visit Kokan services:",
    bullets: [
      {
        label: "Booking & Batch Coordination",
        text: "Confirming trek seats, preparing trekker manifests, sharing departure schedules, and coordinating WhatsApp batch groups.",
      },
      {
        label: "Order Fulfillment & Support",
        text: "Dispatching local Konkan products, sending booking receipts, and responding to customer support or host inquiries.",
      },
      {
        label: "Safety & Fraud Prevention",
        text: "Verifying Razorpay payment signatures, preventing unauthorized access, and protecting accounts against abuse or rate-limit violations.",
      },
    ],
  },
  {
    id: "payment-security",
    number: "03",
    icon: Lock,
    title: "Payments & Data Security",
    intro:
      "We take security seriously across every layer of the Visit Kokan platform:",
    bullets: [
      {
        label: "Razorpay PCI-DSS Processing",
        text: "All online payments are processed securely through Razorpay. Visit Kokan never collects, processes, or stores your raw debit/credit card numbers, CVV, or banking passwords.",
      },
      {
        label: "Infrastructure & Access Controls",
        text: "Application data is hosted on Google Cloud / Firebase with signed session cookies, role-based access controls, and encrypted HTTPS transport.",
      },
    ],
  },
  {
    id: "information-sharing",
    number: "04",
    icon: Share2,
    title: "Information Sharing & Third Parties",
    intro:
      "We do not sell, trade, or rent your personal information. We share limited details only when strictly required to fulfill your experience:",
    bullets: [
      {
        label: "Trek Leaders & Homestay Hosts",
        text: "Relevant booking details (name, phone number, pickup point, food preference) are shared with assigned trek coordinators or your booked homestay host.",
      },
      {
        label: "Essential Service Providers",
        text: "Trusted infrastructure and payment partners (Firebase/Google Cloud, Razorpay, and email/OTP providers) bound by confidentiality and security obligations.",
      },
      {
        label: "Legal Compliance",
        text: "When required by applicable Indian law, court order, or government authority for public safety.",
      },
    ],
  },
  {
    id: "cookies",
    number: "05",
    icon: Cookie,
    title: "Cookies & Analytics",
    intro:
      "We use essential cookies and privacy-conscious analytics to keep the website fast and reliable:",
    bullets: [
      {
        label: "Essential Session Cookies",
        text: "Signed authentication cookies keep you logged in securely and preserve your cart or trip-planner state.",
      },
      {
        label: "Analytics & Browser Control",
        text: "Google Analytics helps us understand popular destinations and trek demand. You may disable non-essential cookies through your browser settings at any time.",
      },
    ],
  },
  {
    id: "your-rights",
    number: "06",
    icon: UserCheck,
    title: "Data Retention & Your Rights",
    intro:
      "In alignment with India's Digital Personal Data Protection (DPDP) Act, you retain full control over your personal data:",
    bullets: [
      {
        label: "Access & Correction",
        text: "You can review your orders and profile details in your account dashboard or request corrections if any information is inaccurate.",
      },
      {
        label: "Account & Data Deletion",
        text: "You may request deletion of your personal data by emailing us, subject to statutory financial/tax record retention requirements for completed transactions.",
      },
    ],
  },
  {
    id: "childrens-privacy",
    number: "07",
    icon: Baby,
    title: "Children & Minor Travelers",
    intro:
      "Visit Kokan services are intended for adults aged 18 and above. Bookings for minors joining family or group treks must be made and supervised by a parent or legal guardian.",
  },
];

export default function PrivacyPage() {
  const contents = (
    <ol className="space-y-1">
      {[...SECTIONS, { id: "contact-privacy", number: "08", title: "Contact & Grievance" }].map(section => (
        <li key={section.id}>
          <a href={`#${section.id}`}
            className="group flex items-start gap-3 rounded-xl px-3 py-3 text-sm leading-5 text-[#486052] transition-colors hover:bg-[#edf3ee] hover:text-[#153e2b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kokan-green">
            <span className="pt-0.5 font-mono text-xs text-[#66806e]" aria-hidden="true">{section.number}</span>
            <span>{section.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div id="privacy-top" className="min-h-screen bg-white font-sans text-slate-900 selection:bg-emerald-100">
      <a href="#privacy-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-4 focus:text-kokan-green">
        Skip to privacy policy
      </a>

      <header className="relative overflow-hidden bg-[#f4f7f6] text-slate-900">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full bg-emerald-100/40 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-[360px] w-[360px] rounded-full bg-emerald-100/40 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-6 sm:px-8 sm:pb-20 lg:pt-8">
          <nav aria-label="Policy navigation" className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-slate-600 transition hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to Visit Kokan
            </Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
              <FileText aria-hidden="true" className="h-4 w-4" /> Terms of Service
            </Link>
          </nav>

          <div className="grid gap-8 pt-10 sm:pt-14 lg:grid-cols-[1fr_240px] lg:items-end">
            <div>
              <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                <ShieldCheck aria-hidden="true" className="h-4 w-4" /> Trust &amp; Data Protection
              </p>
              <h1 className="text-5xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-7xl lg:text-[80px]">Privacy Policy</h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                How Visit Kokan collects, safeguards, and uses your data across Sahyadri treks,
                coastal homestays, local Konkan products, and Konkan Mitra AI.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
              <p className="text-xs font-medium text-slate-500">Last updated</p>
              <p className="mt-1 text-base font-semibold text-slate-900"><time dateTime="2026-11">November 2026</time></p>
              <p className="mt-2">Applicable across India</p>
            </div>
          </div>
        </div>
      </header>

      <main id="privacy-content" tabIndex={-1} className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-24">
        <section aria-label="Privacy at a glance" className="relative mt-8 grid gap-3 md:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl bg-slate-50 p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-slate-200 text-kokan-green"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
              </div>
              <p className="text-sm leading-6 text-slate-500">{desc}</p>
            </div>
          ))}
        </section>

        <div className="mt-10 grid items-start gap-8 lg:mt-20 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          <aside className="lg:sticky lg:top-24">
            <div className="hidden lg:block">
              <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#647567]">On this page</p>
              <nav aria-label="Privacy policy sections">{contents}</nav>
              <div className="mt-6 border-t border-[#dce4d9] px-3 pt-6">
                <p className="text-sm font-semibold">Have a privacy question?</p>
                <a href="#contact-privacy" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md text-sm text-kokan-green underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kokan-green">
                  <Mail aria-hidden="true" className="h-4 w-4" /> Contact our team
                </a>
              </div>
            </div>
            <details className="rounded-2xl border border-[#dce4d9] bg-white lg:hidden">
              <summary className="cursor-pointer rounded-2xl px-5 py-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kokan-green">On this page <span className="ml-2 font-normal text-[#647567]">8 sections</span></summary>
              <nav aria-label="Privacy policy sections" className="border-t border-[#e5eae2] p-2">{contents}</nav>
            </details>
          </aside>

          <div className="min-w-0">
            <div className="min-w-0">
              {SECTIONS.map(section => {
                const Icon = section.icon;
                return (
                  <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}
                    className="scroll-mt-24 border-b border-slate-200 pb-10 pt-10 first:pt-0 last:border-b-0 sm:pb-12 sm:pt-12">
                    <div className="mb-5 flex items-start gap-4">
                      <div aria-hidden="true" className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="mb-1 font-mono text-xs tracking-wider text-[#647567]">SECTION {section.number}</p>
                        <h2 id={`${section.id}-title`} className="text-xl font-semibold leading-snug tracking-tight text-slate-950 sm:text-2xl">{section.title}</h2>
                      </div>
                    </div>
                    <p className="max-w-prose text-base leading-7 text-slate-600">{section.intro}</p>
                    {section.bullets && (
                      <dl className="mt-7 space-y-6">
                        {section.bullets.map(bullet => (
                          <div key={bullet.label} className="pl-0">
                            <dt className="mb-1.5 text-base font-semibold leading-6 text-slate-800">{bullet.label}</dt>
                            <dd className="max-w-prose text-base leading-7 text-slate-600">{bullet.text}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </section>
                );
              })}
            </div>

            <section id="contact-privacy" aria-labelledby="privacy-contact-title" className="mt-8 scroll-mt-24 rounded-3xl bg-slate-950 p-6 sm:p-9">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-emerald-300">Section 08 / Privacy support</p>
              <h2 id="privacy-contact-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Questions or Data Requests?</h2>
              <p className="mt-4 max-w-prose text-base leading-7 text-slate-300">
                For privacy questions, data access, or account deletion requests, reach out to our
                team in Ratnagiri, Maharashtra:
              </p>
              <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <a href="mailto:konkanvisit@gmail.com" className="inline-flex min-h-12 max-w-full items-center gap-2 rounded-xl bg-emerald-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kokan-green focus-visible:ring-offset-2">
                  <Mail aria-hidden="true" className="h-4 w-4 shrink-0" /><span className="break-all">konkanvisit@gmail.com</span>
                </a>
                <Link href="/contact" className="inline-flex min-h-12 items-center rounded-xl px-3 py-3 text-sm font-semibold text-white underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kokan-green">Visit Contact Page</Link>
              </div>
            </section>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
              <Link href="/terms" className="inline-flex min-h-11 items-center gap-2 rounded-md underline underline-offset-4 hover:text-kokan-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kokan-green"><FileText aria-hidden="true" className="h-4 w-4" /> Terms of Service</Link>
              <a href="#privacy-top" className="inline-flex min-h-11 items-center rounded-md underline underline-offset-4 hover:text-kokan-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kokan-green">Back to top</a>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
