'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { db } from '@/lib/firebase'
import {
  collection,
  query,
  getDocs,
  doc,
  updateDoc,
  orderBy,
  where,
  Timestamp,
} from 'firebase/firestore'
import {
  Flame,
  Pin,
  PinOff,
  TrendingUp,
  Search,
  RefreshCw,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { Product } from '@/types/product'
import { PRODUCT_CATEGORIES } from '@/constants/productCategories'

interface TrendingScore {
  productId: string
  score: number
  rank: number
  computedAt: Timestamp
}

type PinFilter = 'all' | 'pinned' | 'unpinned'
type SortOption = 'default' | 'score_desc' | 'price_asc' | 'price_desc' | 'name_asc'

export default function AdminTrendingPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [scores, setScores] = useState<Record<string, TrendingScore>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncNotice, setSyncNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [pinFilter, setPinFilter] = useState<PinFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('default')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [pSnap, sSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), where('status', '==', 'approved'))),
        getDocs(query(collection(db, 'trendingScores'), orderBy('score', 'desc'))),
      ])

      const prods = pSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Product))
      setProducts(prods)

      const scoreMap: Record<string, TrendingScore> = {}
      sSnap.docs.forEach((d) => {
        scoreMap[d.id] = d.data() as TrendingScore
      })
      setScores(scoreMap)
    } catch (err) {
      console.error('Failed to load trending data:', err)
      setError('Failed to load trending products and scores.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleSyncScores() {
    setSyncing(true)
    setSyncNotice(null)
    try {
      const res = await fetch('/api/trending/recalculate')
      const data = await res.json()
      if (data?.status === 'ok') {
        setSyncNotice(`Recalculated ML scores for ${data.count ?? 0} products.`)
        await loadData()
      } else if (data?.reason === 'too_soon') {
        setSyncNotice('ML scores were already updated within the last hour.')
      } else {
        setSyncNotice('Could not recalculate scores right now.')
      }
    } catch {
      setSyncNotice('Failed to reach trending recalculation endpoint.')
    } finally {
      setSyncing(false)
    }
  }

  async function togglePin(product: Product) {
    setSaving(product.id)
    try {
      const nextPinned = !product.isFeaturedTrending
      const nextPriority = nextPinned ? Date.now() : 0
      const ref = doc(db, 'products', product.id)
      await updateDoc(ref, {
        isFeaturedTrending: nextPinned,
        trendingPriority: nextPriority,
      })
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, isFeaturedTrending: nextPinned, trendingPriority: nextPriority }
            : p
        )
      )
    } catch (err) {
      console.error('Failed to update pin:', err)
      setError('Failed to update pin status.')
    } finally {
      setSaving(null)
    }
  }

  const stats = useMemo(() => {
    const pinnedCount = products.filter((p) => p.isFeaturedTrending).length
    const scoredCount = products.filter((p) => Boolean(scores[p.id])).length
    return {
      total: products.length,
      pinned: pinnedCount,
      scored: scoredCount,
      unscored: Math.max(0, products.length - scoredCount),
    }
  }, [products, scores])

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const list = products.filter((p) => {
      if (pinFilter === 'pinned' && !p.isFeaturedTrending) return false
      if (pinFilter === 'unpinned' && p.isFeaturedTrending) return false
      if (filterCategory !== 'all' && p.category !== filterCategory) return false

      if (q) {
        const match =
          p.name?.toLowerCase().includes(q) ||
          p.region?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })

    list.sort((a, b) => {
      if (sortBy === 'score_desc') {
        return (scores[b.id]?.score ?? 0) - (scores[a.id]?.score ?? 0)
      }
      if (sortBy === 'price_asc') {
        return Number(a.price ?? 0) - Number(b.price ?? 0)
      }
      if (sortBy === 'price_desc') {
        return Number(b.price ?? 0) - Number(a.price ?? 0)
      }
      if (sortBy === 'name_asc') {
        return (a.name || '').localeCompare(b.name || '')
      }
      // default: pinned first, then by ML score
      if (a.isFeaturedTrending && !b.isFeaturedTrending) return -1
      if (!a.isFeaturedTrending && b.isFeaturedTrending) return 1
      return (scores[b.id]?.score ?? 0) - (scores[a.id]?.score ?? 0)
    })

    return list
  }, [products, scores, searchQuery, filterCategory, pinFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredAndSorted.slice(start, start + pageSize)
  }, [filteredAndSorted, safePage, pageSize])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, filterCategory, pinFilter, sortBy, pageSize])

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filterCategory !== 'all' ||
    pinFilter !== 'all' ||
    sortBy !== 'default'

  const clearFilters = () => {
    setSearchQuery('')
    setFilterCategory('all')
    setPinFilter('all')
    setSortBy('default')
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
            <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-kokan-earth font-playfair">
              Trending Management
            </h1>
            <p className="text-xs text-kokan-earth/55">
              Pin priority products or monitor hourly ML trending scores
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSyncScores}
            disabled={syncing || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100 transition-colors disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync ML Scores'}
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-kokan-earth/70 border border-kokan-sand/50 hover:bg-kokan-sand/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-3.5 text-xs sm:text-sm text-orange-900">
        Pinned products always appear first regardless of ML score. ML scores update hourly based on clicks, cart adds, and purchases.
      </div>

      {syncNotice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center justify-between gap-2">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="text-emerald-600 hover:text-emerald-900"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Approved Products', value: stats.total, filter: 'all' as PinFilter, color: 'text-kokan-earth' },
          { label: 'Pinned First', value: stats.pinned, filter: 'pinned' as PinFilter, color: 'text-orange-600' },
          { label: 'With ML Score', value: stats.scored, filter: null, color: 'text-kokan-green' },
          { label: 'Awaiting Score', value: stats.unscored, filter: null, color: 'text-kokan-earth/60' },
        ].map((s) => (
          <div
            key={s.label}
            onClick={() => s.filter && setPinFilter(s.filter)}
            className={`bg-white rounded-xl border border-kokan-sand/40 p-3.5 ${
              s.filter ? 'cursor-pointer hover:border-kokan-green/40 transition-colors' : ''
            } ${s.filter && pinFilter === s.filter ? 'ring-2 ring-orange-300/60' : ''}`}
          >
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-kokan-earth/55 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Search, Filter, Sort & Page Size Toolbar */}
      <div className="bg-white border border-kokan-sand/40 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-kokan-earth/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product, region, category..."
            className="w-full pl-9 pr-8 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-kokan-cream/20 focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-kokan-earth/40 hover:text-kokan-earth"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          aria-label="Filter by category"
          className="w-full px-3 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
        >
          <option value="all">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.emoji} {c.label}
            </option>
          ))}
        </select>

        <select
          value={pinFilter}
          onChange={(e) => setPinFilter(e.target.value as PinFilter)}
          aria-label="Filter by pin status"
          className="w-full px-3 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
        >
          <option value="all">All Products</option>
          <option value="pinned">Pinned Only</option>
          <option value="unpinned">Unpinned Only</option>
        </select>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-kokan-earth/40 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort trending products"
              className="w-full pl-8 pr-2 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
            >
              <option value="default">Pinned + ML</option>
              <option value="score_desc">ML Score</option>
              <option value="price_asc">Price: Low → High</option>
              <option value="price_desc">Price: High → Low</option>
              <option value="name_asc">Name (A–Z)</option>
            </select>
          </div>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            aria-label="Items per page"
            className="w-20 px-2 py-2 text-sm border border-kokan-sand/50 rounded-xl bg-white text-kokan-earth focus:outline-none focus:ring-2 focus:ring-kokan-green/30"
          >
            <option value={10}>10 / pg</option>
            <option value={20}>20 / pg</option>
            <option value={50}>50 / pg</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-kokan-green hover:underline inline-flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> Reset search &amp; filters
          </button>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 animate-spin text-orange-500" />
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-kokan-sand/40 text-center py-16 px-4 text-kokan-earth/50">
          <p className="text-sm font-medium">No trending products match your filters.</p>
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
          <div className="space-y-2.5">
            {paginated.map((product) => {
              const score = scores[product.id]
              const cat = PRODUCT_CATEGORIES.find((c) => c.value === product.category)
              return (
                <div
                  key={product.id}
                  className={`flex items-center gap-3 sm:gap-4 p-3.5 rounded-xl border transition-colors ${
                    product.isFeaturedTrending
                      ? 'bg-orange-50/80 border-orange-200'
                      : 'bg-white border-kokan-sand/30 hover:border-kokan-sand/60'
                  }`}
                >
                  {/* Rank / pin indicator */}
                  <div className="w-8 text-center shrink-0">
                    {product.isFeaturedTrending ? (
                      <Pin className="w-4 h-4 text-orange-500 mx-auto" />
                    ) : score ? (
                      <span className="text-xs font-bold text-kokan-earth/45">
                        #{score.rank}
                      </span>
                    ) : (
                      <TrendingUp className="w-4 h-4 text-kokan-earth/25 mx-auto" />
                    )}
                  </div>

                  {/* Product info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-kokan-earth text-sm truncate">
                        {product.name}
                      </p>
                      {product.isFeaturedTrending && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200">
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-kokan-earth/55 mt-0.5">
                      {cat ? `${cat.emoji} ${cat.label} · ` : ''}
                      {product.region} · ₹{Number(product.price ?? 0).toLocaleString('en-IN')}
                      {score ? (
                        <span className="sm:hidden"> · ML: {score.score.toFixed(1)}</span>
                      ) : null}
                    </p>
                  </div>

                  {/* ML Score */}
                  <div className="text-right hidden sm:block shrink-0">
                    {score ? (
                      <>
                        <p className="text-sm font-bold text-kokan-earth">
                          {score.score.toFixed(1)}
                        </p>
                        <p className="text-[10px] text-kokan-earth/40">ML score</p>
                      </>
                    ) : (
                      <p className="text-xs text-kokan-earth/30">no data yet</p>
                    )}
                  </div>

                  {/* Pin toggle */}
                  <button
                    type="button"
                    onClick={() => togglePin(product)}
                    disabled={saving === product.id}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 disabled:opacity-50 ${
                      product.isFeaturedTrending
                        ? 'bg-orange-500 text-white hover:bg-orange-600'
                        : 'bg-kokan-earth/10 text-kokan-earth hover:bg-kokan-earth/20'
                    }`}
                  >
                    {saving === product.id ? (
                      '...'
                    ) : product.isFeaturedTrending ? (
                      <>
                        <PinOff className="w-3.5 h-3.5" /> Unpin
                      </>
                    ) : (
                      <>
                        <Pin className="w-3.5 h-3.5" /> Pin
                      </>
                    )}
                  </button>
                </div>
              )
            })}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-kokan-sand/40 rounded-2xl px-4 py-3 text-xs text-kokan-earth/70">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredAndSorted.length)} of{' '}
              {filteredAndSorted.length} products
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
