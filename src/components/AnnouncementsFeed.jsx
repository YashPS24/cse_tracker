import { useState, useMemo } from 'react'
import { Bell, FileText, TrendingUp, AlertCircle, ChevronDown, ExternalLink, Search, X, DollarSign, Newspaper } from 'lucide-react'

const CATEGORY_ICONS = {
  dividend:  DollarSign,
  news:      Newspaper,
  general:   FileText,
  financial: TrendingUp,
  default:   AlertCircle,
}

const CATEGORY_COLORS = {
  dividend:  'text-cse-gold border-cse-gold/30 bg-cse-gold/10',
  news:      'text-sky-400 border-sky-400/30 bg-sky-400/10',
  general:   'text-sky-400 border-sky-400/30 bg-sky-400/10',
  financial: 'text-cse-up border-cse-up/30 bg-cse-up/10',
  default:   'text-cse-warn border-cse-warn/30 bg-cse-warn/10',
}

const CATEGORY_LABELS = {
  dividend:  'Dividend',
  news:      'News & Notice',
  general:   'Notice',
  financial: 'Financial Report',
}

function AnnouncementItem({ item, onFilterByCompany, onSelectCompany }) {
  const [open, setOpen] = useState(false)
  const category = item.category || 'news'
  const Icon   = CATEGORY_ICONS[category] || CATEGORY_ICONS.default
  const colors = CATEGORY_COLORS[category] || CATEGORY_COLORS.default

  const title   = item.subject || item.title || item.headline || 'Announcement'
  const company = item.companyName || item.company || item.symbol || ''
  const ticker  = item.ticker || (item.symbol ? item.symbol.split('.')[0] : '')
  const date    = item.createdDate || item.date || item.announcementDate || ''
  const pdfUrl  = item.attachmentPath || item.pdfUrl || item.link || ''

  const formattedDate = date
    ? new Date(date).toLocaleDateString('en-LK', { day: '2-digit', month: 'short', year: 'numeric' })
    : ''

  return (
    <div className="border-b border-cse-border last:border-0 hover:bg-white/[0.015] transition-colors">
      <div className="px-4 py-3">
        <div className="flex items-start gap-3">
          <div className={`flex-shrink-0 mt-0.5 w-7 h-7 rounded flex items-center justify-center border text-xs ${colors}`}>
            <Icon size={14} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div
                onClick={() => setOpen(o => !o)}
                className="text-sm text-white font-medium leading-snug cursor-pointer hover:text-cse-gold transition-colors"
              >
                {title}
              </div>
              <button
                onClick={() => setOpen(o => !o)}
                className="p-1 text-cse-muted hover:text-white transition-colors"
              >
                <ChevronDown size={14} className={`flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              {ticker && (
                <button
                  type="button"
                  onClick={() => onFilterByCompany && onFilterByCompany(ticker)}
                  className="font-mono text-xs font-semibold text-cse-gold bg-cse-gold/10 hover:bg-cse-gold/20 border border-cse-gold/30 px-1.5 py-0.5 rounded transition-colors"
                  title="Filter announcements for this company"
                >
                  {ticker}
                </button>
              )}
              {company && company !== ticker && (
                <span className="text-xs text-cse-muted truncate max-w-[200px]" title={company}>
                  {company}
                </span>
              )}
              {formattedDate && <span className="text-xs text-cse-muted">· {formattedDate}</span>}
              <span className={`text-[11px] px-1.5 py-0.2 rounded border font-medium ${colors}`}>
                {CATEGORY_LABELS[category] || category}
              </span>
              {item.dividendAmount && (
                <span className="text-xs font-mono font-medium text-cse-gold bg-cse-gold/10 px-1.5 py-0.5 rounded border border-cse-gold/30">
                  LKR {item.dividendAmount.toFixed(2)} / share
                </span>
              )}
            </div>
          </div>
        </div>

        {open && (
          <div className="mt-3 ml-10 pl-2 border-l border-cse-border space-y-2">
            {item.description || item.body ? (
              <p className="text-sm text-cse-muted leading-relaxed whitespace-pre-line">
                {item.description || item.body}
              </p>
            ) : (
              <p className="text-sm text-cse-muted">No further details provided in the filing notice.</p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {pdfUrl && (
                <a
                  href={pdfUrl.startsWith('http') ? pdfUrl : `https://cdn.cse.lk/${pdfUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-cse-tealt hover:text-white border border-cse-tealt/30 hover:bg-cse-tealt/10 px-2.5 py-1 rounded transition-colors"
                >
                  <FileText size={12} /> View Official CSE Filing (PDF) <ExternalLink size={10} />
                </a>
              )}
              {onSelectCompany && ticker && (
                <button
                  onClick={() => onSelectCompany(ticker)}
                  className="text-xs text-cse-gold hover:underline"
                >
                  Open {ticker} profile →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function AnnouncementsFeed({
  announcements = [],
  loading,
  lastUpdated,
  hasNew,
  onClearNew,
  selectedCompanyTicker = null,
  onSelectCompany = null,
  liveUnavailable = false,
  isSample = false,
}) {
  const [filter, setFilter] = useState('all') // 'all' | 'news' | 'dividend' | 'financial'
  const [companySearch, setCompanySearch] = useState(selectedCompanyTicker || '')
  const [showCount, setShowCount] = useState(20)

  // Compute available company options from announcements
  const companiesInAnnouncements = useMemo(() => {
    const map = new Map()
    announcements.forEach(a => {
      const ticker = a.ticker || (a.symbol ? a.symbol.split('.')[0] : null)
      const name = a.companyName || a.company || ticker
      if (ticker && !map.has(ticker)) {
        map.set(ticker, { ticker, name })
      }
    })
    return Array.from(map.values()).sort((a, b) => a.ticker.localeCompare(b.ticker))
  }, [announcements])

  // Counts by category
  const counts = useMemo(() => {
    const c = { all: 0, dividend: 0, news: 0, financial: 0 }
    announcements.forEach(a => {
      c.all++
      const cat = a.category === 'dividend' ? 'dividend' : a.category === 'financial' ? 'financial' : 'news'
      c[cat] = (c[cat] || 0) + 1
    })
    return c
  }, [announcements])

  // Filter list by both Category and Company
  const filtered = useMemo(() => {
    return announcements.filter(a => {
      // Category filter
      const cat = a.category === 'dividend' ? 'dividend' : a.category === 'financial' ? 'financial' : 'news'
      if (filter !== 'all' && cat !== filter) return false

      // Company filter
      if (companySearch.trim()) {
        const q = companySearch.trim().toLowerCase()
        const ticker = (a.ticker || (a.symbol ? a.symbol.split('.')[0] : '')).toLowerCase()
        const coName = (a.companyName || a.company || '').toLowerCase()
        const sym = (a.symbol || '').toLowerCase()
        const subj = (a.subject || a.title || '').toLowerCase()
        if (!ticker.includes(q) && !coName.includes(q) && !sym.includes(q) && !subj.includes(q)) {
          return false
        }
      }

      return true
    })
  }, [announcements, filter, companySearch])

  return (
    <div className="card overflow-hidden">
      {isSample && (
        <div className="px-4 py-2 text-xs text-cse-warn bg-cse-warn/10 border-b border-cse-warn/20">
          Sample announcements for demonstration, not real or current filings.{' '}
          {liveUnavailable ? 'Live ones load when you run the app on your own computer.' : 'Live announcements could not be loaded.'}
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cse-border bg-cse-navy/40">
        <div className="flex items-center gap-2">
          <Bell size={15} className="text-cse-gold" />
          <span className="text-sm font-medium text-white">Announcements & Market Filings</span>
          {hasNew && (
            <button
              onClick={onClearNew}
              className="text-xs bg-cse-down/20 text-cse-down border border-cse-down/30 px-2 py-0.5 rounded-full animate-pulse"
            >
              New
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-cse-muted hidden sm:block">
              Updated {lastUpdated.toLocaleTimeString('en-LK', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <div className="w-2 h-2 rounded-full pulse-dot" title="Auto-refreshing" />
        </div>
      </div>

      {/* Divided categories: All / News / Dividends / Financials */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-cse-border bg-cse-navy/40">
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setFilter('all')}
            className={`text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              filter === 'all'
                ? 'bg-cse-gold/15 text-cse-gold border border-cse-gold/20 font-medium'
                : 'text-cse-muted hover:text-white'
            }`}
          >
            <span>All</span>
            <span className="text-[10px] opacity-70">({counts.all})</span>
          </button>

          <button
            onClick={() => setFilter('news')}
            className={`text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              filter === 'news'
                ? 'bg-sky-400/20 text-sky-400 border border-sky-400/30 font-medium'
                : 'text-cse-muted hover:text-white'
            }`}
          >
            <Newspaper size={12} />
            <span>News & Notices</span>
            <span className="text-[10px] opacity-70">({counts.news})</span>
          </button>

          <button
            onClick={() => setFilter('dividend')}
            className={`text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              filter === 'dividend'
                ? 'bg-cse-gold/20 text-cse-gold border border-cse-gold/30 font-medium'
                : 'text-cse-muted hover:text-white'
            }`}
          >
            <DollarSign size={12} />
            <span>Dividends</span>
            <span className="text-[10px] opacity-70">({counts.dividend})</span>
          </button>

          <button
            onClick={() => setFilter('financial')}
            className={`text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              filter === 'financial'
                ? 'bg-cse-up/20 text-cse-up border border-cse-up/30 font-medium'
                : 'text-cse-muted hover:text-white'
            }`}
          >
            <TrendingUp size={12} />
            <span>Financial Reports</span>
            <span className="text-[10px] opacity-70">({counts.financial})</span>
          </button>
        </div>

        <span className="text-xs text-cse-muted hidden md:block">
          {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Filter by company bar */}
      <div className="px-4 py-2.5 border-b border-cse-border bg-cse-navylt/30 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-cse-muted" />
          <input
            type="text"
            value={companySearch}
            onChange={e => setCompanySearch(e.target.value)}
            placeholder="Filter by company (e.g. COMB, JKH, DIAL)..."
            className="input-field text-xs pl-8 pr-7 py-1.5 w-full bg-cse-navy/40 border-cse-border text-white"
          />
          {companySearch && (
            <button
              onClick={() => setCompanySearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-cse-muted hover:text-white"
              title="Clear company filter"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Quick company pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-0.5">
          <span className="text-cse-muted text-[11px] whitespace-nowrap">Popular:</span>
          {['COMB', 'JKH', 'SAMP', 'DIAL', 'HNB', 'DIST', 'CTC'].map(sym => (
            <button
              key={sym}
              onClick={() => setCompanySearch(companySearch === sym ? '' : sym)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap ${
                companySearch.toUpperCase() === sym
                  ? 'bg-cse-gold text-cse-navy font-bold'
                  : 'bg-white/5 text-cse-muted hover:text-white border border-cse-border'
              }`}
            >
              {sym}
            </button>
          ))}
        </div>

        {companySearch && (
          <div className="w-full flex items-center justify-between text-xs text-cse-gold bg-cse-gold/10 border border-cse-gold/20 px-2.5 py-1 rounded">
            <span>
              Showing announcements for: <strong>{companySearch.toUpperCase()}</strong>
            </span>
            <button
              onClick={() => setCompanySearch('')}
              className="text-xs text-cse-muted hover:text-white underline flex items-center gap-1"
            >
              Reset to all companies
            </button>
          </div>
        )}
      </div>

      {/* Announcements List */}
      {loading ? (
        <div className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="shimmer w-7 h-7 rounded flex-shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="shimmer h-4 w-3/4 rounded" />
                <div className="shimmer h-3 w-1/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-cse-muted text-sm px-4">
          <Bell size={24} className="mx-auto mb-2 opacity-30" />
          <div className="font-medium text-white">No announcements found</div>
          <div className="text-xs mt-1 text-cse-muted">
            {companySearch
              ? `No announcements matched company "${companySearch}" in this category.`
              : 'No announcements match the selected filter.'}
          </div>
          {companySearch && (
            <button
              onClick={() => setCompanySearch('')}
              className="mt-3 text-xs text-cse-gold border border-cse-gold/30 hover:bg-cse-gold/10 px-3 py-1.5 rounded transition-colors"
            >
              Clear company filter
            </button>
          )}
        </div>
      ) : (
        <>
          {filtered.slice(0, showCount).map((item, i) => (
            <AnnouncementItem
              key={item.id || item.attachmentPath || `${item.symbol}-${i}`}
              item={item}
              onFilterByCompany={ticker => setCompanySearch(ticker)}
              onSelectCompany={onSelectCompany}
            />
          ))}
          {filtered.length > showCount && (
            <button
              onClick={() => setShowCount(n => n + 20)}
              className="w-full py-3 text-sm text-cse-muted hover:text-white border-t border-cse-border transition-colors bg-white/[0.01]"
            >
              Load more ({filtered.length - showCount} remaining)
            </button>
          )}
        </>
      )}
    </div>
  )
}
