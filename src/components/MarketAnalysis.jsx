import { useState, useMemo } from 'react'
import { Search, CheckCircle, AlertTriangle, ChevronDown, ChevronUp, Layers, Info } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts'
import { SECTORS } from '../data/seedCompanies'
import DataIssueBadge from './DataIssueBadge'
import { DATA_CHECKED_ON } from '../data/dataQuality'
import { analyseMarket, DEFAULT_WEIGHTS, THRESHOLDS, MIN_YEARS } from '../utils/analysis'

const tooltipStyle = { backgroundColor: '#152D52', border: '1px solid #1E3050', borderRadius: 8, color: '#E8EDF5', fontSize: 12 }

const COLUMNS = [
  { key: 'price',         label: 'Price (LKR)', fmt: v => v.toFixed(2) },
  { key: 'eps',           label: 'EPS',         fmt: v => v.toFixed(2) },
  { key: 'dividendYield', label: 'Div Yield %', fmt: v => v.toFixed(2), signal: true },
  { key: 'pe',            label: 'P/E',         fmt: v => v.toFixed(2), signal: true },
  { key: 'nav',           label: 'NAV',         fmt: v => v.toFixed(2) },
  { key: 'pbv',           label: 'PBV',         fmt: v => v.toFixed(2), signal: true },
  { key: 'de',            label: 'D/E',         fmt: v => v.toFixed(2), signal: true },
  { key: 'revenueGrowth', label: 'Rev Growth %', fmt: v => v.toFixed(2), signal: true },
  { key: 'profitGrowth',  label: 'Profit Growth %', fmt: v => v.toFixed(2), signal: true },
  { key: 'roe',           label: 'ROE %',       fmt: v => v.toFixed(2), signal: true },
]

const WEIGHT_FACTORS = [
  ['dividendYield', 'Dividend Yield'], ['roe', 'ROE'],
  ['revenueGrowth', 'Revenue Growth'], ['profitGrowth', 'Profit Growth'],
]

function cellColor(a, key) {
  if (a.dataIssue) return 'text-cse-muted/60'
  const s = a.signals[key]
  if (s === true) return 'text-cse-up'
  if (s === false) return 'text-cse-down'
  return 'text-white'
}

export default function MarketAnalysis({ companies = [], liveTrades = [], onSelectCompany }) {
  const [search, setSearch]             = useState('')
  const [sector, setSector]             = useState('')
  const [shareTypeFilter, setShareTypeFilter] = useState('all') // 'all' | 'N' | 'X'
  const [weights, setWeights]           = useState(DEFAULT_WEIGHTS)
  const [onlyComplete, setOnlyComplete] = useState(false)
  const [sortKey, setSortKey]           = useState('score')
  const [sortDir, setSortDir]           = useState('desc')
  const [expanded, setExpanded]         = useState(null)
  const [hideFlagged, setHideFlagged]   = useState(false)

  const priceMap = useMemo(() => {
    const m = {}
    ;(liveTrades || []).forEach(t => {
      const sym = t.symbol || t.stockSymbol || ''
      const price = parseFloat(t.lastTradedPrice || t.price || t.closingPrice || 0)
      if (sym && price > 0) m[sym] = { price }
    })
    return m
  }, [liveTrades])

  const analysed = useMemo(
    () => analyseMarket(companies, { priceMap, weights, requireTenYears: onlyComplete }),
    [companies, priceMap, weights, onlyComplete]
  )

  // Counts by share type
  const shareCounts = useMemo(() => {
    let all = 0, n = 0, x = 0
    analysed.forEach(a => {
      all++
      if (a.shareType === 'X') x++
      else n++
    })
    return { all, n, x }
  }, [analysed])

  const flaggedCount = useMemo(() => analysed.filter(a => a.dataIssue).length, [analysed])

  const rows = useMemo(() => {
    const q = search.toLowerCase().trim()
    const list = analysed.filter(a => {
      const matchSector = !sector || a.sector === sector
      const matchSearch = !q || a.name.toLowerCase().includes(q) || a.ticker.toLowerCase().includes(q) || (a.symbol || '').toLowerCase().includes(q)
      const matchShareType = shareTypeFilter === 'all' || a.shareType === shareTypeFilter
      return matchSector && matchSearch && matchShareType && !(hideFlagged && a.dataIssue)
    })

    const dir = sortDir === 'asc' ? 1 : -1
    const val = a => (sortKey === 'score' ? a.score : sortKey === 'ticker' ? a.ticker : a.factors[sortKey])
    return [...list].sort((a, b) => {
      // Flagged companies always go last, whatever the sort column
      if (!!a.dataIssue !== !!b.dataIssue) return a.dataIssue ? 1 : -1
      const x = val(a), y = val(b)
      if (x === null || x === undefined) return 1
      if (y === null || y === undefined) return -1
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * dir
    })
  }, [analysed, search, sector, shareTypeFilter, hideFlagged, sortKey, sortDir])

  function toggleSort(key) {
    if (sortKey === key) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('desc') }
  }

  const Th = ({ k, children }) => (
    <th onClick={() => toggleSort(k)}
      className="text-left text-xs text-cse-muted font-medium py-3 px-3 cursor-pointer hover:text-white select-none whitespace-nowrap">
      <span className="inline-flex items-center gap-1">
        {children}
        {sortKey === k && (sortDir === 'asc'
          ? <ChevronUp size={12} className="text-cse-gold" />
          : <ChevronDown size={12} className="text-cse-gold" />)}
      </span>
    </th>
  )

  const scoreFormula = WEIGHT_FACTORS.filter(([k]) => weights[k])
    .map(([k, label]) => (weights[k] === 1 ? label : `${weights[k]}×${label}`)).join(' + ') || '—'

  return (
    <div className="space-y-4">
      {flaggedCount > 0 && (
        <div className="card p-4 border-cse-warn/30 bg-cse-warn/5 flex items-start gap-3">
          <AlertTriangle size={16} className="text-cse-warn shrink-0 mt-0.5" />
          <div className="text-xs text-cse-muted leading-relaxed">
            <div className="text-sm text-white font-medium mb-0.5">{flaggedCount} of {analysed.length} securities are flagged and not ranked</div>
            Their built-in figures don't match the real CSE: outdated prices, symbols that don't exist, or the wrong company. The others passed a price check only (last full check {DATA_CHECKED_ON}); their financials haven't been verified against annual reports. Check official filings before relying on any score.
          </div>
        </div>
      )}

      {/* Scoring weights configuration */}
      <div className="card p-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div>
          <div className="text-xs text-cse-muted">Score formula</div>
          <div className="text-sm text-cse-gold font-mono">{scoreFormula}</div>
        </div>
        {WEIGHT_FACTORS.map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-sm text-cse-muted cursor-pointer select-none">
            <input type="checkbox" className="accent-cse-gold" checked={!!weights[k]}
              onChange={e => setWeights(w => ({ ...w, [k]: e.target.checked ? 1 : 0 }))} />
            {label}
          </label>
        ))}
        <button className="text-xs text-cse-muted hover:text-white underline" onClick={() => setWeights(DEFAULT_WEIGHTS)}>
          Reset (Dividend Yield + ROE)
        </button>
      </div>

      <div className="card overflow-hidden">
        {/* Share Class & Sector Filter Bar */}
        <div className="p-4 border-b border-cse-border bg-cse-navy/80 flex flex-wrap gap-3 items-center justify-between">
          {/* Share Class Toggle: All / Voting (N) / Non-Voting (X) */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-cse-muted flex items-center gap-1">
              <Layers size={13} />
              Share Class:
            </span>
            <div className="flex bg-cse-navylt p-1 rounded-lg border border-cse-border text-xs">
              <button
                onClick={() => setShareTypeFilter('all')}
                className={`px-3 py-1 rounded-md transition-colors ${
                  shareTypeFilter === 'all'
                    ? 'bg-cse-gold text-cse-navy font-bold'
                    : 'text-cse-muted hover:text-white'
                }`}
              >
                All Shares ({shareCounts.all})
              </button>
              <button
                onClick={() => setShareTypeFilter('N')}
                className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1 ${
                  shareTypeFilter === 'N'
                    ? 'bg-blue-600 text-white font-bold'
                    : 'text-cse-muted hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                Voting (N) ({shareCounts.n})
              </button>
              <button
                onClick={() => setShareTypeFilter('X')}
                className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1 ${
                  shareTypeFilter === 'X'
                    ? 'bg-purple-600 text-white font-bold'
                    : 'text-cse-muted hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-purple-300" />
                Non-Voting (X) ({shareCounts.x})
              </button>
            </div>
          </div>

          <div className="text-xs text-cse-muted">
            Analyzing <span className="font-mono text-white font-medium">{rows.length}</span> securities
          </div>
        </div>

        {/* Search & Sector Filters */}
        <div className="p-4 border-b border-cse-border flex flex-wrap gap-3 items-center bg-cse-navy/40">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cse-muted" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ticker or company…" className="input-field pl-8 w-64 text-xs" />
          </div>
          <select value={sector} onChange={e => setSector(e.target.value)} className="input-field text-xs">
            <option value="">All sectors</option>
            {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <label className="flex items-center gap-2 text-xs text-cse-muted cursor-pointer select-none">
            <input type="checkbox" className="accent-cse-gold" checked={onlyComplete} onChange={e => setOnlyComplete(e.target.checked)} />
            Require {MIN_YEARS}-year complete history
          </label>
          <label className="flex items-center gap-2 text-xs text-cse-muted cursor-pointer select-none">
            <input type="checkbox" className="accent-cse-gold" checked={hideFlagged} onChange={e => setHideFlagged(e.target.checked)} />
            Hide flagged ({flaggedCount})
          </label>
        </div>

        {/* N vs X Educational Tip */}
        <div className="px-4 py-2 bg-cse-navy/20 border-b border-cse-border text-[11px] text-cse-muted flex items-center gap-2">
          <Info size={13} className="text-cse-gold shrink-0" />
          <span>
            <strong>N (Voting) vs X (Non-Voting):</strong> Non-voting (X) shares hold identical dividend entitlements to ordinary voting shares, but typically trade at a discount (lower price), yielding higher Dividend Yield % and lower P/E ratios.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-cse-navy/60">
              <tr>
                <th className="text-left text-xs text-cse-muted font-medium py-3 px-3">#</th>
                <Th k="ticker">Security / Class</Th>
                <th className="text-left text-xs text-cse-muted font-medium py-3 px-3 whitespace-nowrap">Sector</th>
                {COLUMNS.map(c => <Th key={c.key} k={c.key}>{c.label}</Th>)}
                <Th k="score">Score</Th>
                <th className="text-left text-xs text-cse-muted font-medium py-3 px-3 whitespace-nowrap">History</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(a => (
                <AnalysisRow
                  key={a.symbol || a.ticker}
                  a={a}
                  open={expanded === (a.symbol || a.ticker)}
                  onToggle={() => setExpanded(expanded === (a.symbol || a.ticker) ? null : (a.symbol || a.ticker))}
                  onOpenDetail={() => onSelectCompany(companies.find(c => c.symbol === a.symbol || c.ticker === a.ticker))}
                />
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={COLUMNS.length + 5} className="text-center py-10 text-cse-muted text-sm">No securities match the selected filters</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-t border-cse-border text-xs text-cse-muted flex flex-wrap gap-x-5 gap-y-1">
          <span><span className="text-cse-up">Green</span> = meets rule of thumb, <span className="text-cse-down">red</span> = fails</span>
          {Object.values(THRESHOLDS).map(t => <span key={t.label}>{t.label}</span>)}
          <span>D/E not scored for banks &amp; insurers · Growth = latest year vs prior year</span>
        </div>
      </div>
    </div>
  )
}

function AnalysisRow({ a, open, onToggle, onOpenDetail }) {
  const cov = a.coverage || { complete: false, years: 0, missing: MIN_YEARS }
  const isX = a.shareType === 'X'

  return (
    <>
      <tr className="border-b border-cse-border hover:bg-white/[0.03] cursor-pointer transition-colors" onClick={onToggle}>
        <td className="py-3 px-3 font-mono text-sm text-cse-muted">{a.rank ?? '—'}</td>
        <td className="py-3 px-3">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-cse-gold text-sm font-semibold">{a.ticker}</span>
            {isX ? (
              <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40" title="Non-Voting Ordinary Share">
                X Non-Voting
              </span>
            ) : (
              <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-medium bg-blue-500/15 text-blue-400 border border-blue-500/30" title="Voting Ordinary Share">
                N Voting
              </span>
            )}
          </div>
          <div className="text-xs text-cse-muted truncate max-w-[180px]">{a.name}</div>
          <DataIssueBadge issue={a.dataIssue} />
        </td>
        <td className="py-3 px-3">
          <span className="text-xs text-cse-muted border border-cse-border px-1.5 py-0.5 rounded whitespace-nowrap">
            {a.sector}
          </span>
        </td>
        {COLUMNS.map(c => {
          const v = a.factors[c.key]
          return (
            <td key={c.key} className={`py-3 px-3 font-mono text-sm ${c.signal || a.dataIssue ? cellColor(a, c.key) : 'text-white'}`}>
              {v === null ? <span className="text-cse-muted">—</span> : c.fmt(v)}
              {c.key === 'nav' && a.navSource === 'derived' && <span className="text-cse-warn" title="NAV derived from equity ÷ implied shares">*</span>}
            </td>
          )
        })}
        <td className="py-3 px-3 font-mono text-sm font-bold text-cse-gold">{a.score ?? '—'}</td>
        <td className="py-3 px-3 whitespace-nowrap">
          {cov.years >= 10 ? (
            <span className="inline-flex items-center gap-1 text-xs text-cse-up font-medium">
              <CheckCircle size={12} /> {cov.years} yrs (Decade)
            </span>
          ) : cov.years >= 5 ? (
            <span className="inline-flex items-center gap-1 text-xs text-sky-400 font-medium">
              <CheckCircle size={12} /> {cov.years} yrs (5-Yr)
            </span>
          ) : cov.years > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs text-cse-warn">
              <AlertTriangle size={12} /> {cov.years} yr{cov.years > 1 ? 's' : ''}
            </span>
          ) : (
            <span className="text-xs text-cse-muted/70">Market Quote</span>
          )}
        </td>
      </tr>

      {open && (
        <tr className="border-b border-cse-border bg-cse-navy/40">
          <td colSpan={COLUMNS.length + 5} className="p-4">
            <DataIssueBadge issue={a.dataIssue} full />
            {isX && (
              <div className="mb-3 text-xs bg-purple-500/10 text-purple-200 border border-purple-500/30 rounded p-2.5 flex items-center gap-2">
                <Info size={14} className="text-purple-400 shrink-0" />
                <span>
                  <strong>Non-Voting Share Analysis:</strong> This security has no voting rights at General Meetings, but carries identical dividend distribution and liquidation rights to the voting share. Evaluated with <strong>{a.ticker}</strong> live market price of LKR {a.factors?.price?.toFixed(2) || '—'}.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="space-y-2 text-sm">
                <div className="text-xs text-cse-muted uppercase tracking-wide">
                  {cov.from ? `${cov.from}–${cov.to} Financial Summary` : 'Company Summary'}
                </div>
                <Stat label="Share Class" value={isX ? 'Non-Voting Ordinary (X)' : 'Voting Ordinary (N)'} />
                <Stat label="Avg ROE" value={a.tenYear?.avgROE} unit="%" />
                <Stat label="Revenue CAGR" value={a.tenYear?.revenueCAGR} unit="%" />
                <Stat label="Profit CAGR" value={a.tenYear?.profitCAGR} unit="%" />
                <Stat label="EPS CAGR" value={a.tenYear?.epsCAGR} unit="%" />
                <Stat label="Dividend CAGR" value={a.tenYear?.dividendCAGR} unit="%" />
                <Stat label="Avg D/E" value={a.tenYear?.avgDE} unit="×" />
                <Stat label="Avg payout" value={a.tenYear?.avgPayout} unit="%" />
                <Stat label="Dividend paid" value={cov.years ? `${a.tenYear?.dividendYearsPaid}/${cov.years} yrs` : '—'} />
                <Stat label="Profitable" value={cov.years ? `${a.tenYear?.profitableYears}/${cov.years} yrs` : '—'} />
                <Stat label="Signals passed" value={`${a.signalsPassed}/${a.signalsTotal}`} />
                <button className="text-xs text-cse-gold hover:underline pt-1 block" onClick={e => { e.stopPropagation(); onOpenDetail() }}>
                  Open {a.ticker} detail panel →
                </button>
              </div>

              {a.history?.length > 1 ? (
                <>
                  <HistoryChart title="ROE % and growth %" data={a.history} lines={[
                    { key: 'roe', color: '#F0A500', name: 'ROE' },
                    { key: 'revenueGrowth', color: '#1DB88A', name: 'Revenue growth' },
                    { key: 'profitGrowth', color: '#5B9CF5', name: 'Profit growth' },
                  ]} />
                  <HistoryChart title="EPS, dividend and NAV per share" data={a.history} lines={[
                    { key: 'eps', color: '#F0A500', name: 'EPS' },
                    { key: 'dividend', color: '#1DB88A', name: 'Dividend' },
                    { key: 'nav', color: '#5B9CF5', name: 'NAV' },
                  ]} />
                </>
              ) : (
                <div className="col-span-2 flex items-center justify-center p-6 border border-cse-border/50 rounded-lg text-xs text-cse-muted">
                  10-year trend charts require complete multi-year annual report filings. Live CSE price, trading, and announcements are available.
                </div>
              )}
            </div>

            {!cov.complete && cov.years > 0 && (
              <div className="mt-3 text-xs text-cse-warn">
                {cov.years} fiscal year(s) recorded — add {cov.missing} more year(s) to <code>financials[]</code> for a complete 10-year ranking.
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  )
}

function Stat({ label, value, unit = '' }) {
  return (
    <div className="flex justify-between border-b border-cse-border/50 pb-1">
      <span className="text-cse-muted">{label}</span>
      <span className="font-mono text-white">{value === null || value === undefined ? '—' : `${value}${unit}`}</span>
    </div>
  )
}

function HistoryChart({ title, data, lines }) {
  return (
    <div>
      <div className="text-xs text-cse-muted uppercase tracking-wide mb-2">{title}</div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid stroke="#1E3050" strokeDasharray="3 3" />
          <XAxis dataKey="year" tick={{ fill: '#8A9BB8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#8A9BB8', fontSize: 11 }} width={40} />
          <Tooltip contentStyle={tooltipStyle} />
          <ReferenceLine y={0} stroke="#1E3050" />
          {lines.map(l => (
            <Line key={l.key} type="monotone" dataKey={l.key} name={l.name} stroke={l.color} strokeWidth={2} dot={false} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
