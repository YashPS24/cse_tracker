import { useState, useMemo } from 'react'
import { Search, ChevronUp, ChevronDown, ExternalLink, ShieldCheck, Zap } from 'lucide-react'
import { SECTORS } from '../data/seedCompanies'
import { CSE_ALL_COMPANIES } from '../data/allCseCompanies'
import { getDataIssue, livePriceMap } from '../data/dataQuality'
import DataIssueBadge from './DataIssueBadge'
import { calcRiskScore, RISK_LABELS, fmtPct } from '../utils/finance'

const SORT_FIELDS = {
  name:     (a, b) => (a.name || '').localeCompare(b.name || ''),
  ticker:   (a, b) => (a.ticker || '').localeCompare(b.ticker || ''),
  price:    (a, b) => (a.price || 0) - (b.price || 0),
  pe:       (a, b) => (a.pe || 0) - (b.pe || 0),
  divYield: (a, b) => (a.divYield || 0) - (b.divYield || 0),
  de:       (a, b) => (a.de || 0) - (b.de || 0),
  eps:      (a, b) => (a.eps || 0) - (b.eps || 0),
}

function RiskBadge({ score }) {
  if (!score) return <span className="text-cse-muted text-xs">—</span>
  const r = RISK_LABELS[score] || RISK_LABELS[3]
  return (
    <span
      className="text-xs px-2 py-0.5 rounded-md border font-medium"
      style={{ color: r.color, borderColor: r.color + '40', background: r.color + '12' }}
    >
      {r.label}
    </span>
  )
}

function SortIcon({ field, active, direction }) {
  if (!active) return <ChevronUp size={12} className="text-cse-muted/40" />
  return direction === 'asc'
    ? <ChevronUp size={12} className="text-cse-gold" />
    : <ChevronDown size={12} className="text-cse-gold" />
}

export default function CompanyList({ companies, liveTrades, onSelectCompany }) {
  const [search, setSearch]       = useState('')
  const [sector, setSector]       = useState('')
  const [shareTypeFilter, setShareTypeFilter] = useState('all') // 'all' | 'N' | 'X'
  const [divOnly, setDivOnly]     = useState(false)
  const [viewFilter, setViewFilter] = useState('all') // 'all' | 'seed'
  const [sortField, setSortField] = useState('name')
  const [sortDir, setSortDir]     = useState('asc')

  // Merge seed companies with all CSE master companies & live trades
  const enriched = useMemo(() => {
    const priceMap = {}
    if (liveTrades && liveTrades.length) {
      liveTrades.forEach(t => {
        const sym = t.symbol || t.stockSymbol || ''
        if (sym) {
          priceMap[sym] = {
            price:     parseFloat(t.lastTradedPrice || t.price || 0),
            change:    parseFloat(t.change || 0),
            changePct: parseFloat(t.percentageChange || 0),
            volume:    parseInt(t.sharevolume || t.volume || 0, 10),
            name:      t.name || t.companyName || t.stockName,
          }
        }
      })
    }

    const companyMap = new Map()

    // 1. First add seed companies with 10-year financials
    companies.forEach(c => {
      const live = priceMap[c.symbol] || {}
      const epsGrowthArr = (c.financials || []).slice(1).map((f, i) => {
        const prev = c.financials[i]
        if (!prev?.eps || prev.eps === 0) return 0
        return ((f.eps - prev.eps) / Math.abs(prev.eps)) * 100
      })
      const risk = calcRiskScore(c.de ?? null, c.icr ?? null, epsGrowthArr)

      companyMap.set(c.ticker, {
        ...c,
        price:     live.price || c.price,
        change:    live.change,
        changePct: live.changePct,
        volume:    live.volume,
        revenue10: (c.financials || []).map(f => f.revenue),
        riskScore: risk,
        hasLive:   !!live.price,
        hasFullHistory: true,
      })
    })

    // 2. Add all known CSE listed companies
    CSE_ALL_COMPANIES.forEach(m => {
      if (!companyMap.has(m.ticker)) {
        const live = priceMap[m.symbol] || {}
        companyMap.set(m.ticker, {
          symbol:    m.symbol,
          ticker:    m.ticker,
          name:      live.name || m.name,
          sector:    m.sector || 'Other',
          ownerGroup: 'CSE Listed',
          description: `Listed security on the Colombo Stock Exchange in the ${m.sector} sector.`,
          price:     live.price || 0,
          change:    live.change,
          changePct: live.changePct,
          volume:    live.volume,
          pe:        null,
          eps:       null,
          divYield:  0,
          de:        null,
          icr:       null,
          financials: [],
          revenue10: [],
          riskScore: null,
          hasLive:   !!live.price,
          hasFullHistory: false,
        })
      }
    })

    // 3. Add any additional securities from live trades not yet seen
    if (liveTrades && liveTrades.length) {
      liveTrades.forEach(t => {
        const sym = t.symbol || t.stockSymbol || ''
        if (!sym) return
        const ticker = sym.split('.')[0]
        if (!companyMap.has(ticker)) {
          const price = parseFloat(t.lastTradedPrice || t.price || 0)
          companyMap.set(ticker, {
            symbol:    sym,
            ticker:    ticker,
            name:      t.name || t.companyName || t.stockName || ticker,
            sector:    t.sector || 'Listed',
            ownerGroup: 'CSE Listed',
            description: `Listed security on the Colombo Stock Exchange.`,
            price:     price,
            change:    parseFloat(t.change || 0),
            changePct: parseFloat(t.percentageChange || 0),
            volume:    parseInt(t.volume || 0, 10),
            pe:        null,
            eps:       null,
            divYield:  0,
            de:        null,
            icr:       null,
            financials: [],
            revenue10: [],
            riskScore: null,
            hasLive:   price > 0,
            hasFullHistory: false,
          })
        }
      })
    }

    const livePrices = livePriceMap(liveTrades)
    return Array.from(companyMap.values()).map(c => ({ ...c, dataIssue: getDataIssue(c.symbol, livePrices) }))
  }, [companies, liveTrades])

  const filtered = useMemo(() => {
    let list = enriched.filter(c => {
      if (viewFilter === 'seed' && !c.hasFullHistory) return false
      const q = search.toLowerCase().trim()
      const matchSearch = !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.ticker || '').toLowerCase().includes(q) ||
        (c.ownerGroup || '').toLowerCase().includes(q) ||
        (c.symbol || '').toLowerCase().includes(q)
      const matchSector = !sector || c.sector === sector
      const matchDiv    = !divOnly || (c.divYield && c.divYield > 0)
      const isX = c.shareType === 'X' || c.symbol?.includes('.X') || c.ticker?.endsWith('.X')
      const cType = isX ? 'X' : 'N'
      const matchShareType = shareTypeFilter === 'all' || cType === shareTypeFilter
      return matchSearch && matchSector && matchDiv && matchShareType
    })

    const dir = sortDir === 'asc' ? 1 : -1
    list.sort((a, b) => (SORT_FIELDS[sortField]?.(a, b) || 0) * dir)
    return list
  }, [enriched, search, sector, divOnly, shareTypeFilter, viewFilter, sortField, sortDir])

  function toggleSort(field) {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  function Th({ field, children }) {
    return (
      <th
        className="text-left text-xs text-cse-muted font-medium py-3 px-3 cursor-pointer hover:text-white select-none whitespace-nowrap"
        onClick={() => toggleSort(field)}
      >
        <div className="flex items-center gap-1">
          {children}
          <SortIcon field={field} active={sortField === field} direction={sortDir} />
        </div>
      </th>
    )
  }

  return (
    <div className="card overflow-hidden">
      {/* Top Bar with View Mode Toggle */}
      <div className="p-4 border-b border-cse-border flex flex-wrap gap-3 items-center justify-between bg-cse-navy/40">
        <div className="flex items-center gap-2">
          <div className="flex bg-cse-navy/50 p-1 rounded-lg border border-cse-border text-xs">
            <button
              onClick={() => setViewFilter('all')}
              className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${
                viewFilter === 'all'
                  ? 'bg-cse-gold text-cse-navy font-bold'
                  : 'text-cse-muted hover:text-white'
              }`}
            >
              <Zap size={13} />
              All CSE Companies ({enriched.length})
            </button>
            <button
              onClick={() => setViewFilter('seed')}
              className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${
                viewFilter === 'seed'
                  ? 'bg-cse-gold text-cse-navy font-bold'
                  : 'text-cse-muted hover:text-white'
              }`}
            >
              <ShieldCheck size={13} />
              10-Yr Financials ({companies.length})
            </button>
          </div>
        </div>

        <div className="text-xs text-cse-muted">
          Showing <span className="font-mono text-white font-medium">{filtered.length}</span> companies
        </div>
      </div>

      {/* Search & Sector Filters */}
      <div className="p-4 border-b border-cse-border flex flex-wrap gap-3 items-center justify-between bg-cse-navy/40">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cse-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search all CSE companies or tickers…"
              className="input-field pl-8 w-64 text-xs"
            />
          </div>
          <select
            value={sector}
            onChange={e => setSector(e.target.value)}
            className="input-field text-xs"
          >
            <option value="">All sectors</option>
            {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <label className="flex items-center gap-2 text-xs text-cse-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={divOnly}
              onChange={e => setDivOnly(e.target.checked)}
              className="accent-cse-gold"
            />
            Dividend paying only
          </label>
        </div>

        {/* Share class filter pills */}
        <div className="flex items-center gap-1.5 text-xs bg-cse-navy/50 p-1 rounded-lg border border-cse-border">
          <span className="text-[11px] text-cse-muted px-1.5">Class:</span>
          <button
            onClick={() => setShareTypeFilter('all')}
            className={`px-2.5 py-1 rounded transition-colors ${
              shareTypeFilter === 'all'
                ? 'bg-cse-gold text-cse-navy font-bold'
                : 'text-cse-muted hover:text-white'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setShareTypeFilter('N')}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
              shareTypeFilter === 'N'
                ? 'bg-blue-600 text-white font-bold'
                : 'text-cse-muted hover:text-white'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
            Voting (N)
          </button>
          <button
            onClick={() => setShareTypeFilter('X')}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
              shareTypeFilter === 'X'
                ? 'bg-purple-600 text-white font-bold'
                : 'text-cse-muted hover:text-white'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-purple-300" />
            Non-Voting (X)
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-cse-navy/40">
            <tr>
              <Th field="ticker">Ticker</Th>
              <Th field="name">Company</Th>
              <th className="text-left text-xs text-cse-muted font-medium py-3 px-3 whitespace-nowrap">Sector</th>
              <Th field="price">Price (LKR)</Th>
              <Th field="pe">P/E</Th>
              <Th field="eps">EPS</Th>
              <Th field="divYield">Div Yield</Th>
              <Th field="de">D/E</Th>
              <th className="text-left text-xs text-cse-muted font-medium py-3 px-3">Risk</th>
              <th className="text-left text-xs text-cse-muted font-medium py-3 px-3">History</th>
              <th className="py-3 px-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.map(c => (
              <CompanyRow key={c.ticker} company={c} onSelect={() => onSelectCompany(c)} />
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={11} className="text-center py-10 text-cse-muted text-sm">
                  No companies match your filters
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function MiniSparkline({ data }) {
  if (!data || data.length < 2) return <span className="text-cse-muted text-xs">—</span>
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const w = 60, h = 24
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`)
  const isUp = data[data.length - 1] >= data[0]
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={isUp ? '#1DB88A' : '#E84545'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CompanyRow({ company: c, onSelect }) {
  const hasChange = c.changePct !== undefined && c.changePct !== null && !isNaN(c.changePct)
  const isX = c.shareType === 'X' || c.symbol?.includes('.X') || c.ticker?.endsWith('.X')

  return (
    <tr
      className="border-b border-cse-border hover:bg-white/[0.03] cursor-pointer transition-colors"
      onClick={onSelect}
    >
      <td className="py-3 px-3">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-cse-gold text-sm font-semibold">{c.ticker}</span>
          {isX ? (
            <span className="text-[10px] px-1 py-0.2 rounded font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40" title="Non-Voting Ordinary Share (X)">
              X
            </span>
          ) : (
            <span className="text-[10px] px-1 py-0.2 rounded font-mono font-medium bg-blue-500/15 text-blue-400 border border-blue-500/30" title="Voting Ordinary Share (N)">
              N
            </span>
          )}
          {c.hasLive && <span className="w-1.5 h-1.5 rounded-full bg-cse-up shrink-0" title="Live price available" />}
        </div>
      </td>
      <td className="py-3 px-3">
        <div className="text-sm text-white font-medium max-w-[200px] truncate" title={c.name}>{c.name}</div>
        <div className="text-xs text-cse-muted truncate max-w-[200px]">{c.ownerGroup}</div>
        <DataIssueBadge issue={c.dataIssue} />
      </td>
      <td className="py-3 px-3">
        <span className="text-xs text-cse-muted border border-cse-border px-2 py-0.5 rounded">{c.sector}</span>
      </td>
      <td className="py-3 px-3">
        <div className="font-mono text-sm text-white">
          {c.price > 0 ? c.price.toFixed(2) : '—'}
        </div>
        {hasChange && (
          <div className={`text-xs font-mono ${c.changePct >= 0 ? 'text-cse-up' : 'text-cse-down'}`}>
            {fmtPct(c.changePct?.toFixed(2))}
          </div>
        )}
      </td>
      <td className="py-3 px-3 font-mono text-sm text-white">{c.pe ?? '—'}</td>
      <td className="py-3 px-3 font-mono text-sm text-white">{c.eps ?? '—'}</td>
      <td className="py-3 px-3">
        {c.divYield > 0
          ? <span className="font-mono text-cse-up text-sm">{c.divYield}%</span>
          : <span className="text-cse-muted text-sm">—</span>
        }
      </td>
      <td className="py-3 px-3">
        {c.de !== null && c.de !== undefined ? (
          <span className={`font-mono text-sm ${c.de > 2 ? 'text-cse-down' : c.de > 1 ? 'text-cse-warn' : 'text-cse-up'}`}>
            {c.de}×
          </span>
        ) : (
          <span className="text-cse-muted text-sm">—</span>
        )}
      </td>
      <td className="py-3 px-3">
        {c.dataIssue ? <span className="text-cse-muted text-sm" title="Not rated: figures are flagged">—</span> : <RiskBadge score={c.riskScore} />}
      </td>
      <td className="py-3 px-3">
        {c.hasFullHistory ? (
          <div className="flex items-center gap-1.5">
            <MiniSparkline data={c.revenue10} />
            <span className="text-[10px] text-cse-up bg-cse-up/10 px-1 py-0.5 rounded">10y</span>
          </div>
        ) : (
          <span className="text-xs text-cse-muted/70 bg-white/5 px-1.5 py-0.5 rounded">Live only</span>
        )}
      </td>
      <td className="py-3 px-3">
        <button className="btn-ghost p-1.5" onClick={e => { e.stopPropagation(); onSelect() }}>
          <ExternalLink size={13} />
        </button>
      </td>
    </tr>
  )
}
