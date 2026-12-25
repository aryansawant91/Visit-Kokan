'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  MapPin,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Eye,
  X,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  MessageCircle,
} from 'lucide-react'

type VendorStatus = 'pending' | 'approved' | 'rejected'
type SortOption = 'newest' | 'oldest' | 'business_asc' | 'status'
type VerifiedFilter = 'all' | 'verified' | 'unverified'

interface VendorRecord {
  uid: string
  displayName: string
  email: string
  phone?: string
  businessName: string
  businessAddress: string
  gstNumber?: string
  vendorStatus: VendorStatus
  createdAt?: { seconds?: number; _seconds?: number } | string | null
  emailVerified: boolean
}

const TABS: { key: VendorStatus | 'all'; label: string; color: string }[] = [
  { key: 'pending',  label: 'Pending',  color: 'text-amber-700 border-amber-400 bg-amber-50' },
  { key: 'approved', label: 'Approved', color: 'text-green-700 border-green-400 bg-green-50' },
  { key: 'rejected', label: 'Rejected', color: 'text-red-700 border-red-400 bg-red-50' },
  { key: 'all',      label: 'All',      color: 'text-slate-700 border-slate-400 bg-slate-100' },
]

function statusBadge(status: VendorStatus) {
  const map: Record<VendorStatus, string> = {
    pending:  'bg-amber-100 text-amber-700 border-amber-200',
    approved: 'bg-green-100 text-green-700 border-green-200',
    rejected: 'bg-red-100 text-red-700 border-red-200',
  }
  const icons: Record<VendorStatus, React.ReactNode> = {
    pending:  <Clock className="w-3 h-3" />,
    approved: <CheckCircle className="w-3 h-3" />,
    rejected: <XCircle className="w-3 h-3" />,
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[status]}`}>
      {icons[status]}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  )
}

function getTimestampMs(ts?: { seconds?: number; _seconds?: number } | string | null): number {
  if (!ts) return 0
  if (typeof ts === 'string') {
    const ms = new Date(ts).getTime()
    return Number.isNaN(ms) ? 0 : ms
  }
  const secs = ts.seconds ?? ts._seconds
  return typeof secs === 'number' ? secs * 1000 : 0
}

function formatDate(ts?: { seconds?: number; _seconds?: number } | string | null) {
  const ms = getTimestampMs(ts)
  if (!ms) return '—'
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function AdminVendorsPage() {
  const { role } = useAuth()
  const [vendors, setVendors] = useState<VendorRecord[]>([])
  const [tab, setTab] = useState<VendorStatus | 'all'>('pending')
  const [search, setSearch] = useState('')
  const [verifiedFilter, setVerifiedFilter] = useState<VerifiedFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [loadingData, setLoadingData] = useState(true)
  const [actionUid, setActionUid] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const fetchVendors = useCallback(async () => {
    setLoadingData(true)
    try {
      const res = await fetch('/api/vendors')
      const data = await res.json()
      if (Array.isArray(data)) {
        setVendors(data as VendorRecord[])
      }
    } catch (err) {
      console.error('Failed to fetch vendors:', err)
    } finally {
      setLoadingData(false)
    }
  }, [])

  useEffect(() => { fetchVendors() }, [fetchVendors])

  const updateVendorStatus = async (uid: string, newStatus: VendorStatus) => {
    setActionUid(uid)
    try {
      const res = await fetch('/api/vendors', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, status: newStatus }),
      })
      if (!res.ok) throw new Error('Failed to update status')

      setVendors((prev) =>
        prev.map((v) => (v.uid === uid ? { ...v, vendorStatus: newStatus } : v))
      )
    } catch (err) {
      console.error('Failed to update vendor status:', err)
    } finally {
      setActionUid(null)
    }
  }

  const counts = useMemo(
    () => ({
      pending:  vendors.filter((v) => v.vendorStatus === 'pending').length,
      approved: vendors.filter((v) => v.vendorStatus === 'approved').length,
      rejected: vendors.filter((v) => v.vendorStatus === 'rejected').length,
      all:      vendors.length,
    }),
    [vendors]
  )

  const filteredAndSorted = useMemo(() => {
    const s = search.trim().toLowerCase()

    const list = vendors.filter((v) => {
      if (tab !== 'all' && v.vendorStatus !== tab) return false
      if (verifiedFilter === 'verified' && !v.emailVerified) return false
      if (verifiedFilter === 'unverified' && v.emailVerified) return false

      if (s) {
        const match =
          v.displayName?.toLowerCase().includes(s) ||
          v.email?.toLowerCase().includes(s) ||
          v.phone?.toLowerCase().includes(s) ||
          v.businessName?.toLowerCase().includes(s) ||
          v.businessAddress?.toLowerCase().includes(s) ||
          v.gstNumber?.toLowerCase().includes(s)
        if (!match) return false
      }
      return true
    })

    list.sort((a, b) => {
      if (sortBy === 'oldest') {
        return getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt)
      }
      if (sortBy === 'business_asc') {
        return (a.businessName || '').localeCompare(b.businessName || '')
      }
      if (sortBy === 'status') {
        const order: Record<VendorStatus, number> = { pending: 0, approved: 1, rejected: 2 }
        return (order[a.vendorStatus] ?? 9) - (order[b.vendorStatus] ?? 9)
      }
      // newest
      return getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt)
    })

    return list
  }, [vendors, tab, verifiedFilter, search, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedVendors = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredAndSorted.slice(start, start + pageSize)
  }, [filteredAndSorted, safePage, pageSize])

  useEffect(() => {
    setCurrentPage(1)
  }, [tab, search, verifiedFilter, sortBy, pageSize])

  const hasActiveFilters =
    search.trim() !== '' || verifiedFilter !== 'all' || sortBy !== 'newest'

  const clearFilters = () => {
    setSearch('')
    setVerifiedFilter('all')
    setSortBy('newest')
  }

  if (role !== 'admin') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-kokan-earth/40">Access denied.</p>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-kokan-earth font-playfair">Vendor Management</h1>
          <p className="text-sm text-kokan-earth/50 mt-0.5">Review and approve vendor applications</p>
        </div>
        <button
          onClick={fetchVendors}
          disabled={loadingData}
          className="flex items-center gap-2 text-sm text-kokan-earth/70 hover:text-kokan-earth transition-colors border border-kokan-sand rounded-xl px-4 py-2 bg-white hover:bg-kokan-sand/10"
        >
          <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {[
          { key: 'pending' as const,  label: 'Pending Review', count: counts.pending,  color: 'border-l-amber-400', countColor: 'text-amber-600' },
          { key: 'approved' as const, label: 'Approved',       count: counts.approved, color: 'border-l-green-400', countColor: 'text-green-600' },
          { key: 'rejected' as const, label: 'Rejected',       count: counts.rejected, color: 'border-l-red-400',   countColor: 'text-red-600' },
          { key: 'all' as const,      label: 'Total Vendors',  count: counts.all,      color: 'border-l-kokan-green', countColor: 'text-kokan-earth' },
        ].map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => setTab(s.key)}
            className={`text-left bg-white rounded-xl border border-kokan-sand/40 border-l-4 ${s.color} p-4 transition-all hover:shadow-sm ${
              tab === s.key ? 'ring-2 ring-kokan-green/25' : ''
            }`}
          >
            <p className={`text-2xl font-bold ${s.countColor}`}>{s.count}</p>
            <p className="text-xs text-kokan-earth/55 mt-0.5">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Tabs + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                tab === t.key ? t.color : 'bg-white text-kokan-earth/55 border-kokan-sand/40 hover:bg-kokan-sand/10'
              }`}
            >
              {t.label}
              <span className="ml-1.5 opacity-75">({counts[t.key]})</span>
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-kokan-green hover:underline flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> Reset search &amp; filters
          </button>
        )}
      </div>

      {/* Search, Filter, Sort & Page Size Toolbar */}
      <div className="bg-white border border-kokan-sand/40 rounded-2xl p-3.5 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-kokan-earth/35" />
          <input
            type="text"
            placeholder="Search business, owner, email, phone, GST..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-kokan-cream/20 text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30 placeholder:text-kokan-earth/35"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-kokan-earth/40 hover:text-kokan-earth"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={verifiedFilter}
          onChange={(e) => setVerifiedFilter(e.target.value as VerifiedFilter)}
          aria-label="Filter by email verification"
          className="w-full px-3 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
        >
          <option value="all">All Email Statuses</option>
          <option value="verified">Email Verified</option>
          <option value="unverified">Email Unverified</option>
        </select>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-kokan-earth/40 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort vendors"
              className="w-full pl-8 pr-2 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
            >
              <option value="newest">Newest Applied</option>
              <option value="oldest">Oldest Applied</option>
              <option value="business_asc">Business (A–Z)</option>
              <option value="status">Status</option>
            </select>
          </div>

          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            aria-label="Vendors per page"
            className="w-20 px-2 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          >
            <option value={10}>10 / pg</option>
            <option value={20}>20 / pg</option>
            <option value={50}>50 / pg</option>
          </select>
        </div>
      </div>

      {/* Vendor List */}
      {loadingData ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-kokan-green border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-kokan-sand/40 px-4">
          <Building2 className="w-10 h-10 text-kokan-earth/20 mx-auto mb-3" />
          <p className="text-kokan-earth/50 text-sm">
            {hasActiveFilters
              ? 'No vendors match your search or filters.'
              : `No ${tab === 'all' ? '' : tab + ' '}vendors found.`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 px-4 py-2 rounded-xl bg-kokan-green text-white text-xs font-semibold hover:bg-kokan-green/90"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {paginatedVendors.map((vendor) => (
              <div
                key={vendor.uid}
                className="bg-white rounded-2xl border border-kokan-sand/40 overflow-hidden transition-shadow hover:shadow-sm"
              >
                {/* Main row */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5">
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-kokan-green/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-kokan-green font-bold text-sm">
                        {vendor.businessName?.charAt(0)?.toUpperCase() ?? 'V'}
                      </span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-kokan-earth text-sm">{vendor.businessName || 'Unnamed Business'}</p>
                        {statusBadge(vendor.vendorStatus)}
                        {(() => {
                          const hasPhone = (vendor.phone ?? '').replace(/\D/g, '').length >= 10
                          const complete = Boolean(vendor.businessName?.trim() && vendor.businessAddress?.trim() && hasPhone)
                          return complete ? (
                            <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                              <ShieldCheck className="w-3 h-3" /> Details Complete
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                              <AlertTriangle className="w-3 h-3" /> Missing Info
                            </span>
                          )
                        })()}
                        {!vendor.emailVerified && (
                          <span className="inline-flex items-center gap-1 text-[11px] bg-gray-100 text-gray-500 border border-gray-200 px-2 py-0.5 rounded-full">
                            <ShieldAlert className="w-3 h-3" /> Email unverified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-kokan-earth/60 mt-0.5">
                        {vendor.displayName}
                        {vendor.gstNumber ? ` · GST: ${vendor.gstNumber}` : ''}
                      </p>
                      <div className="flex items-center gap-x-4 gap-y-1 mt-1.5 flex-wrap">
                        <a
                          href={`mailto:${vendor.email}`}
                          className="flex items-center gap-1 text-xs text-kokan-earth/55 hover:text-kokan-green transition-colors"
                        >
                          <Mail className="w-3 h-3" /> {vendor.email}
                        </a>
                        {vendor.phone ? (
                          <div className="flex items-center gap-2">
                            <a
                              href={`tel:${vendor.phone}`}
                              className="flex items-center gap-1 text-xs font-medium text-kokan-earth/75 hover:text-kokan-green transition-colors"
                            >
                              <Phone className="w-3 h-3" /> {vendor.phone}
                            </a>
                            <a
                              href={`https://wa.me/${vendor.phone.replace(/\D/g, '').length === 10 ? '91' + vendor.phone.replace(/\D/g, '') : vendor.phone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold hover:bg-emerald-100"
                            >
                              <MessageCircle className="w-2.5 h-2.5" /> WhatsApp
                            </a>
                          </div>
                        ) : (
                          <span className="text-xs text-amber-600 font-medium">No mobile number</span>
                        )}
                        <span className="flex items-center gap-1 text-xs text-kokan-earth/45">
                          <MapPin className="w-3 h-3 shrink-0" /> {vendor.businessAddress || 'Address missing'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Date + actions */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0 border-t sm:border-t-0 border-kokan-sand/25 pt-3 sm:pt-0">
                    <p className="text-xs text-kokan-earth/40">Applied {formatDate(vendor.createdAt)}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpanded(expanded === vendor.uid ? null : vendor.uid)}
                        className={`p-1.5 rounded-lg border transition-all ${
                          expanded === vendor.uid
                            ? 'text-kokan-green border-kokan-green/30 bg-kokan-green/5'
                            : 'text-kokan-earth/45 border-kokan-sand/40 hover:text-kokan-earth hover:bg-kokan-sand/10'
                        }`}
                        title="View details"
                        aria-label="Toggle vendor details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {vendor.vendorStatus !== 'approved' && (
                        <button
                          type="button"
                          disabled={actionUid === vendor.uid}
                          onClick={() => updateVendorStatus(vendor.uid, 'approved')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 border border-green-200 text-xs font-semibold hover:bg-green-100 transition-all disabled:opacity-50"
                        >
                          {actionUid === vendor.uid ? (
                            <div className="w-3 h-3 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <CheckCircle className="w-3.5 h-3.5" />
                          )}
                          Approve
                        </button>
                      )}

                      {vendor.vendorStatus === 'pending' && (
                        <button
                          type="button"
                          disabled={actionUid === vendor.uid}
                          onClick={() => updateVendorStatus(vendor.uid, 'rejected')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-all disabled:opacity-50"
                        >
                          {actionUid === vendor.uid ? (
                            <div className="w-3 h-3 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          Reject
                        </button>
                      )}

                      {vendor.vendorStatus === 'approved' && (
                        <button
                          type="button"
                          disabled={actionUid === vendor.uid}
                          onClick={() => updateVendorStatus(vendor.uid, 'rejected')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 text-gray-600 border border-gray-200 text-xs font-semibold hover:bg-gray-100 transition-all disabled:opacity-50"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded details */}
                {expanded === vendor.uid && (
                  <div className="border-t border-kokan-sand/30 bg-kokan-cream/30 px-5 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-kokan-earth/45 font-medium">UID</p>
                      <p className="text-xs text-kokan-earth font-mono mt-0.5 truncate">{vendor.uid}</p>
                    </div>
                    <div>
                      <p className="text-xs text-kokan-earth/45 font-medium">GST Number</p>
                      <p className="text-xs text-kokan-earth mt-0.5">{vendor.gstNumber || 'Not provided'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-kokan-earth/45 font-medium">Email Verified</p>
                      <p className={`text-xs font-semibold mt-0.5 ${vendor.emailVerified ? 'text-green-600' : 'text-red-500'}`}>
                        {vendor.emailVerified ? 'Yes' : 'No'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-kokan-earth/45 font-medium">Applied On</p>
                      <p className="text-xs text-kokan-earth mt-0.5">{formatDate(vendor.createdAt)}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination Footer */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 bg-white border border-kokan-sand/40 rounded-2xl px-4 py-3 text-xs text-kokan-earth/70">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredAndSorted.length)} of{' '}
              {filteredAndSorted.length} vendors
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-kokan-sand/50 bg-white hover:bg-kokan-cream/40 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>

              <span className="px-2.5 font-semibold text-kokan-earth">
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-kokan-sand/50 bg-white hover:bg-kokan-cream/40 disabled:opacity-40 disabled:cursor-not-allowed font-medium"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
