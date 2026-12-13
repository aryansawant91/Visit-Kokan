"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Mail,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Trash2,
  ExternalLink,
  MessageSquare,
  FileSpreadsheet,
  Inbox,
  Save,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { downloadExcelWorkbook } from "@/lib/excelExport";

interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "resolved";
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

const STATUS_TABS: { value: "all" | ContactInquiry["status"]; label: string }[] = [
  { value: "all", label: "All Inquiries" },
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ContactInquiry["status"]>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const fetchInquiries = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inquiries");
      if (!res.ok) throw new Error("Failed to load inquiries");
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      setInquiries(list);
      const drafts: Record<string, string> = {};
      list.forEach((inq: ContactInquiry) => {
        drafts[inq.id] = inq.adminNote || "";
      });
      setNoteDrafts(drafts);
    } catch {
      toast.error("Could not load contact inquiries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const handleUpdate = async (
    id: string,
    payload: { status?: ContactInquiry["status"]; adminNote?: string }
  ) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...payload }),
      });
      if (!res.ok) throw new Error("Update failed");
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === id ? { ...inq, ...payload } : inq))
      );
      toast.success(payload.status ? `Marked as ${payload.status.replace("_", " ")}` : "Note saved");
    } catch {
      toast.error("Failed to update inquiry");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete inquiry from "${name}"?`)) return;
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error("Delete failed");
      setInquiries((prev) => prev.filter((inq) => inq.id !== id));
      toast.success("Inquiry deleted");
    } catch {
      toast.error("Failed to delete inquiry");
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== "all" && inq.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inq.name?.toLowerCase().includes(q) ||
        inq.email?.toLowerCase().includes(q) ||
        inq.subject?.toLowerCase().includes(q) ||
        inq.message?.toLowerCase().includes(q)
      );
    });
  }, [inquiries, search, statusFilter]);

  const counts = useMemo(
    () => ({
      all: inquiries.length,
      new: inquiries.filter((i) => i.status === "new").length,
      in_progress: inquiries.filter((i) => i.status === "in_progress").length,
      resolved: inquiries.filter((i) => i.status === "resolved").length,
    }),
    [inquiries]
  );

  const handleExportExcel = () => {
    if (filtered.length === 0) {
      toast.error("No inquiries to export");
      return;
    }
    const rows = [
      ["VISIT KOKAN - CONTACT INQUIRIES INBOX"],
      ["Exported", new Date().toLocaleString("en-IN"), "Total", filtered.length],
      [],
      ["#", "Date", "Name", "Email", "Subject", "Message", "Status", "Admin Note"],
      ...filtered.map((inq, idx) => [
        idx + 1,
        inq.createdAt ? new Date(inq.createdAt).toLocaleString("en-IN") : "-",
        inq.name,
        inq.email,
        inq.subject,
        inq.message,
        inq.status,
        inq.adminNote || "",
      ]),
    ];
    downloadExcelWorkbook(
      `VisitKokan_Contact_Inquiries_${new Date().toISOString().split("T")[0]}.xlsx`,
      [{ name: "Contact Inquiries", rows }]
    );
    toast.success("Exported inquiries to Excel (.xlsx)");
  };

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#2ecc71]">
            Customer Support Inbox
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5 flex items-center gap-2">
            <Inbox className="text-[#2ecc71]" size={22} />
            <span>Contact Us Inquiries</span>
          </h1>
          <p className="text-white/50 text-xs mt-1">
            Messages submitted via the Contact Us page, ready to reply and track.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={fetchInquiries}
            className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-[#2ecc71]/15 hover:bg-[#2ecc71]/25 text-[#2ecc71] border border-[#2ecc71]/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={13} />
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-[#141414] border border-white/5 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#2ecc71]/20 text-[#2ecc71] border border-[#2ecc71]/40"
                    : "bg-white/5 text-white/60 hover:text-white border border-white/5"
                }`}
              >
                {tab.label} ({counts[tab.value]})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, subject..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#2ecc71]/40"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="p-12 text-center bg-[#141414] border border-white/5 rounded-2xl text-white/40 text-xs">
          Loading contact inquiries...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-[#141414] border border-white/5 rounded-2xl space-y-2">
          <MessageSquare size={28} className="mx-auto text-white/20" />
          <p className="text-white/60 text-sm font-semibold">No inquiries found</p>
          <p className="text-white/35 text-xs">
            Messages sent through `/contact` will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => {
            const isBusy = updatingId === inq.id;
            const statusBadge =
              inq.status === "resolved"
                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                : inq.status === "in_progress"
                ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                : "bg-blue-500/15 text-blue-300 border-blue-500/30";

            return (
              <div
                key={inq.id}
                className="bg-[#141414] border border-white/5 hover:border-white/15 rounded-2xl p-5 space-y-4 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${statusBadge}`}
                      >
                        {inq.status.replace("_", " ")}
                      </span>
                      <span className="text-xs font-bold text-white">{inq.subject}</span>
                    </div>
                    <p className="text-xs text-white/60">
                      From <strong className="text-white">{inq.name}</strong> ·{" "}
                      <a
                        href={`mailto:${inq.email}`}
                        className="text-[#2ecc71] hover:underline"
                      >
                        {inq.email}
                      </a>{" "}
                      ·{" "}
                      <span className="text-white/40 font-mono text-[11px]">
                        {inq.createdAt
                          ? new Date(inq.createdAt).toLocaleString("en-IN")
                          : "-"}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <a
                      href={`mailto:${inq.email}?subject=${encodeURIComponent(
                        `Re: ${inq.subject} — Visit Kokan`
                      )}`}
                      className="px-3 py-1.5 bg-[#2ecc71]/15 hover:bg-[#2ecc71]/25 text-[#2ecc71] border border-[#2ecc71]/30 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Mail size={12} />
                      <span>Reply</span>
                      <ExternalLink size={10} />
                    </a>

                    {inq.status !== "in_progress" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleUpdate(inq.id, { status: "in_progress" })}
                        className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Clock size={12} />
                        <span>In Progress</span>
                      </button>
                    )}

                    {inq.status !== "resolved" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleUpdate(inq.id, { status: "resolved" })}
                        className="px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 size={12} />
                        <span>Resolve</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(inq.id, inq.name)}
                      className="p-1.5 bg-white/5 hover:bg-red-500/20 text-white/40 hover:text-red-400 border border-white/10 rounded-xl cursor-pointer disabled:opacity-50"
                      title="Delete inquiry"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="bg-black/30 border border-white/5 rounded-xl p-3.5 text-xs text-white/80 whitespace-pre-wrap leading-relaxed">
                  {inq.message}
                </div>

                {/* Admin Internal Note */}
                <div className="flex items-center gap-2">
                  <input
                    value={noteDrafts[inq.id] ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                    }
                    placeholder="Add internal admin note (e.g. called customer, sent trek link)..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#2ecc71]/40"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handleUpdate(inq.id, { adminNote: noteDrafts[inq.id] ?? "" })
                    }
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Save size={12} />
                    <span>Save Note</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
