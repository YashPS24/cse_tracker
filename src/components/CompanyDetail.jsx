import { useState, useMemo } from 'react'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine
} from 'recharts'
import { X, TrendingUp, AlertTriangle, CheckCircle, Users, Calendar, Bell, DollarSign, Newspaper, FileText, ExternalLink, Eye, LineChart as LineChartIcon, Coins, Megaphone, Calculator, Network } from 'lucide-react'
import { projectReturn, calcRiskScore, RISK_LABELS, fmtLKR, fmtPct, calcEPSGrowth } from '../utils/finance'
import { useStockChart } from '../hooks/useCseData'
import DataIssueBadge from './DataIssueBadge'
import { LIVE_AVAILABLE } from '../utils/cseApi'

const CHART_PERIODS = ['1D','1W','1M','3M','6M','1Y']
const TABS = ['Overview','Financials','Dividends','Announcements','Return Calculator','Related']
const TAB_ICONS = { Overview: Eye, Financials: LineChartIcon, Dividends: Coins, Announcements: Megaphone, 'Return Calculator': Calculator, Related: Network }

const tooltipStyle = {
  backgroundColor: '#152D52',
  border: '1px solid #1E3050',
  borderRadius: 8,
  color: '#E8EDF5',
  fontSize: 12,
}

export default function CompanyDetail({ company: c, liveDetail, announcements = [], isSample = false, onClose }) {
  const [tab, setTab]           = useState('Overview')
  const [annSubFilter, setAnnSubFilter] = useState('all') // 'all' | 'dividend' | 'news' | 'financial'
  const [chartPeriod, setChartPeriod] = useState('3M')
  const [investAmt, setInvestAmt]   = useState(100000)
  const [investYears, setInvestYears] = useState(5)
  const [reinvestDiv, setReinvestDiv] = useState(true)
  const { chartData, loading: chartLoading } = useStockChart(c.symbol, chartPeriod)

  const financials = c.financials || []
  const years      = financials.map(f => f.year)
  const lastFin    = financials.slice(-1)[0] || {}
  const prevFin    = financials.slice(-2, -1)[0] || {}

  const epsGrowthArr = financials.slice(1).map((f, i) => {
    const prev = financials[i]
    if (!prev?.eps || prev.eps === 0) return 0
    return +((((f.eps - prev.eps) / Math.abs(prev.eps)) * 100).toFixed(1))
  })
  const riskScore = calcRiskScore(c.de ?? null, c.icr ?? null, epsGrowthArr)
  const risk = RISK_LABELS[riskScore]

  const avg3yrEPSGrowth = epsGrowthArr.length > 0 ? epsGrowthArr.slice(-3).reduce((a, b) => a + b, 0) / Math.min(epsGrowthArr.length, 3) : 5
  const proj = projectReturn(investAmt, avg3yrEPSGrowth * 0.8, c.divYield || 0, investYears, reinvestDiv)

  const revenueData = financials.map(f => ({ year: f.year, revenue: f.revenue, netIncome: f.netIncome }))
  const epsData     = financials.map((f, i) => ({
    year: f.year, eps: f.eps,
    growth: i > 0 ? epsGrowthArr[i - 1] : 0,
  }))
  const divData     = financials.map(f => ({ year: f.year, dividend: f.dividend || 0 }))
  const debtData    = financials.map(f => ({
    year: f.year,
    debt: f.totalDebt, equity: f.equity,
    de: f.equity ? +(f.totalDebt / f.equity).toFixed(2) : 0,
  }))
  const projData    = proj.yearlyData.map(d => ({
    year: `Y${d.year}`, value: d.value, cumDiv: d.cumDiv,
  }))

  // Filter announcements for this specific company
  const companyAnnouncements = useMemo(() => {
    if (!c) return []
    const qSym = (c.symbol || '').toUpperCase()
    const qTicker = (c.ticker || (c.symbol ? c.symbol.split('.')[0] : '')).toUpperCase()
    const qName = (c.name || '').toUpperCase()

    return announcements.filter(a => {
      const annSym = (a.symbol || a.stockSymbol || '').toUpperCase()
      const annTicker = (a.ticker || (a.symbol ? a.symbol.split('.')[0] : '')).toUpperCase()
      const annCo = (a.companyName || a.company || '').toUpperCase()
      const annSub = (a.subject || a.title || '').toUpperCase()

      if (annTicker && annTicker === qTicker) return true
      if (annSym && (annSym === qSym || annSym.startsWith(qTicker + '.'))) return true
      if (annCo && (annCo.includes(qTicker) || (qName && (annCo.includes(qName) || qName.includes(annCo))))) return true
      if (annSub && (annSub.includes(qTicker) || (qName && annSub.includes(qName)))) return true
      return false
    })
  }, [announcements, c])

  const filteredCompanyAnnouncements = useMemo(() => {
    if (annSubFilter === 'all') return companyAnnouncements
    return companyAnnouncements.filter(a => {
      const cat = a.category === 'dividend' ? 'dividend' : a.category === 'financial' ? 'financial' : 'news'
      return cat === annSubFilter
    })
  }, [companyAnnouncements, annSubFilter])

  const annCounts = useMemo(() => {
    const counts = { all: companyAnnouncements.length, dividend: 0, news: 0, financial: 0 }
    companyAnnouncements.forEach(a => {
      const cat = a.category === 'dividend' ? 'dividend' : a.category === 'financial' ? 'financial' : 'news'
      counts[cat] = (counts[cat] || 0) + 1
    })
    return counts
  }, [companyAnnouncements])

  // Use live API data if available
  const livePrice    = liveDetail?.lastTradedPrice || c.price
  const liveChange   = liveDetail?.percentageChange
  const liveVolume   = liveDetail?.volume

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-3xl h-full bg-cse-navy/75 backdrop-blur-xl border-l border-white/10 overflow-y-auto animate-slide-up flex flex-col">

        {/* Panel header */}
        <div className="sticky top-0 z-10 bg-cse-navy/85 backdrop-blur-lg border-b border-white/10 px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-cse-gold text-lg font-medium">{c.ticker}</span>
              {c.dataIssue ? <DataIssueBadge issue={c.dataIssue} /> : (
                <span
                  className="text-xs px-2 py-0.5 rounded border font-medium"
                  style={{ color: risk.color, borderColor: risk.color + '40', background: risk.color + '15' }}
                >
                  {risk.label} risk
                </span>
              )}
            </div>
            <div className="font-display text-white text-xl mt-1">{c.name}</div>
            <div className="text-cse-muted text-sm mt-0.5">{c.sector} · {c.ownerGroup}</div>
          </div>
          <div className="text-right">
            <div className="font-mono text-white text-2xl">LKR {Number(livePrice).toFixed(2)}</div>
            {liveChange != null && (
              <div className={`font-mono text-sm ${liveChange >= 0 ? 'text-cse-up' : 'text-cse-down'}`}>
                {liveChange >= 0 ? '+' : ''}{Number(liveChange).toFixed(2)}%
              </div>
            )}
            <button onClick={onClose} className="btn-ghost mt-2 text-xs flex items-center gap-1 ml-auto">
              <X size={12} /> Close
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-6 pt-3 border-b border-cse-border overflow-x-auto shrink-0">
          {TABS.map(t => {
            const Icon = TAB_ICONS[t]
            return (
            <button key={t} className={`tab-btn px-2 pb-3 rounded-none border-b-2 ${tab === t ? 'border-cse-gold text-cse-gold' : 'border-transparent'}`} onClick={() => setTab(t)}>
              <Icon size={14} className="shrink-0" aria-hidden="true" />{t}
            </button>
            )
          })}
        </div>

        <div className="flex-1 px-6 py-5 space-y-6">
          <DataIssueBadge issue={c.dataIssue} full />

          {/* ── OVERVIEW ── */}
          {tab === 'Overview' && (
            <>
              <p className="text-cse-muted text-sm leading-relaxed">{c.description}</p>

              {/* Key metrics */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'P/E Ratio',      value: c.pe,          note: c.pe < 10 ? 'Value' : 'Growth priced' },
                  { label: 'EPS (LKR)',       value: c.eps,         note: '' },
                  { label: 'Div Yield',       value: c.divYield ? c.divYield + '%' : 'None', note: c.payout ? `${c.payout}% payout` : '' },
                  { label: 'Debt / Equity',   value: c.de + '×',   note: c.de < 1 ? 'Conservative' : c.de < 2 ? 'Moderate' : 'High' },
                  { label: 'Interest Cover',  value: c.icr + '×',  note: c.icr > 5 ? 'Very safe' : 'Manageable' },
                  { label: 'Volume today',    value: liveVolume ? Number(liveVolume).toLocaleString() : '—', note: 'shares' },
                ].map(({ label, value, note }) => (
                  <div key={label} className="card p-3">
                    <div className="text-xs text-cse-muted mb-1">{label}</div>
                    <div className="font-mono text-white text-base">{value}</div>
                    {note && <div className="text-xs text-cse-muted/70 mt-0.5">{note}</div>}
                  </div>
                ))}
              </div>

              {/* Stock price chart */}
              <div className="card p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-white">Price chart</span>
                  <div className="flex gap-1">
                    {CHART_PERIODS.map(p => (
                      <button key={p} onClick={() => setChartPeriod(p)}
                        className={`text-xs px-2 py-1 rounded ${chartPeriod === p ? 'bg-cse-gold/20 text-cse-gold' : 'text-cse-muted hover:text-white'}`}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                {chartLoading ? (
                  <div className="h-32 shimmer rounded-lg" />
                ) : chartData.length > 1 ? (
                  <ResponsiveContainer width="100%" height={130}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C9A84C" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#C9A84C" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8B9BB4' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#8B9BB4' }} tickLine={false} width={45} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area type="monotone" dataKey="price" stroke="#C9A84C" fill="url(#priceGrad)" strokeWidth={1.5} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-32 flex items-center justify-center text-cse-muted text-sm">
                    {LIVE_AVAILABLE ? 'No chart data for this period' : 'Live chart works when running locally'}
                  </div>
                )}
              </div>

              {/* Loan vs earnings summary */}
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  {c.de > 2 ? <AlertTriangle size={14} className="text-cse-down" /> : <CheckCircle size={14} className="text-cse-up" />}
                  <span className="text-sm font-medium text-white">Loan & earnings health</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-cse-muted text-xs mb-1">Total debt (latest)</div>
                    <div className="font-mono text-white">{fmtLKR(lastFin.totalDebt, 'B')}</div>
                  </div>
                  <div>
                    <div className="text-cse-muted text-xs mb-1">Total equity</div>
                    <div className="font-mono text-white">{fmtLKR(lastFin.equity, 'B')}</div>
                  </div>
                  <div>
                    <div className="text-cse-muted text-xs mb-1">Net income (latest)</div>
                    <div className="font-mono text-cse-up">{fmtLKR(lastFin.netIncome, 'B')}</div>
                  </div>
                  <div>
                    <div className="text-cse-muted text-xs mb-1">Revenue (latest)</div>
                    <div className="font-mono text-white">{fmtLKR(lastFin.revenue, 'B')}</div>
                  </div>
                </div>
                <div className={`mt-3 text-xs p-2 rounded ${c.de > 2 ? 'bg-cse-down/10 text-cse-down' : 'bg-cse-up/10 text-cse-up'}`}>
                  {c.de > 2
                    ? `⚠ High debt load (D/E ${c.de}×). Monitor quarterly — rising interest rates increase risk.`
                    : `✓ Healthy leverage at ${c.de}× D/E. Interest coverage ${c.icr}× provides good safety margin.`
                  }
                </div>
              </div>
            </>
          )}

          {/* ── FINANCIALS ── */}
          {tab === 'Financials' && (
            <>
              <div className="card p-4">
                <div className="text-sm font-medium text-white mb-3">Revenue & Net Income (LKR Bn)</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E3050" />
                    <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#8B9BB4' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#8B9BB4' }} width={35} />
                    <Tooltip contentStyle={tooltipStyle} formatter={v => `LKR ${v}B`} />
                    <Bar dataKey="revenue" fill="#185FA5" radius={[3, 3, 0, 0]} name="Revenue" />
                    <Bar dataKey="netIncome" fill="#1DB88A" radius={[3, 3, 0, 0]} name="Net Income" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-4">
                <div className="text-sm font-medium text-white mb-3">EPS (LKR) & YoY Growth %</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={epsData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E3050" />
                    <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#8B9BB4' }} />
                    <YAxis yAxisId="eps" tick={{ fontSize: 10, fill: '#8B9BB4' }} width={35} />
                    <YAxis yAxisId="growth" orientation="right" tick={{ fontSize: 10, fill: '#8B9BB4' }} width={35} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar yAxisId="eps" dataKey="eps" fill="#C9A84C" radius={[3, 3, 0, 0]} name="EPS" />
                    <Bar yAxisId="growth" dataKey="growth" fill="#0D7C6E" radius={[3, 3, 0, 0]} name="Growth %" />
                    <ReferenceLine yAxisId="growth" y={0} stroke="#E84545" strokeDasharray="4 2" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-4">
                <div className="text-sm font-medium text-white mb-3">Debt vs Equity trend (LKR Bn)</div>
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={debtData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E3050" />
                    <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#8B9BB4' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#8B9BB4' }} width={35} />
                    <Tooltip contentStyle={tooltipStyle} formatter={v => `LKR ${v}B`} />
                    <Area type="monotone" dataKey="debt" stroke="#E84545" fill="#E84545" fillOpacity={0.15} strokeWidth={1.5} name="Total Debt" />
                    <Area type="monotone" dataKey="equity" stroke="#1DB88A" fill="#1DB88A" fillOpacity={0.15} strokeWidth={1.5} name="Total Equity" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* 10-year table */}
              <div className="card overflow-hidden">
                <div className="text-sm font-medium text-white p-4 pb-2">10-year financial summary</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-cse-navy/60">
                      <tr>
                        {['Year','Revenue','Net Income','EPS','Dividend','D/E','Debt','Equity'].map(h => (
                          <th key={h} className="text-left py-2 px-3 text-cse-muted font-medium whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {financials.map((f, i) => {
                        const prevEPS = i > 0 ? financials[i-1].eps : null
                        const growth = prevEPS ? calcEPSGrowth(f.eps, prevEPS) : null
                        const de = f.equity ? +(f.totalDebt / f.equity).toFixed(2) : '—'
                        return (
                          <tr key={f.year} className="border-b border-cse-border last:border-0 hover:bg-white/[0.02]">
                            <td className="py-2 px-3 font-mono text-cse-gold">{f.year}</td>
                            <td className="py-2 px-3 font-mono text-white">{f.revenue}B</td>
                            <td className="py-2 px-3 font-mono text-cse-up">{f.netIncome}B</td>
                            <td className="py-2 px-3">
                              <span className="font-mono text-white">{f.eps}</span>
                              {growth !== null && (
                                <span className={`ml-1 ${growth >= 0 ? 'text-cse-up' : 'text-cse-down'}`}>
                                  ({fmtPct(growth)})
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono text-cse-gold">{f.dividend || '—'}</td>
                            <td className={`py-2 px-3 font-mono ${de > 2 ? 'text-cse-down' : de > 1 ? 'text-cse-warn' : 'text-cse-up'}`}>{de}×</td>
                            <td className="py-2 px-3 font-mono text-cse-muted">{f.totalDebt}B</td>
                            <td className="py-2 px-3 font-mono text-cse-muted">{f.equity}B</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ── DIVIDENDS ── */}
          {tab === 'Dividends' && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="card p-3">
                  <div className="text-xs text-cse-muted mb-1">Current yield</div>
                  <div className="font-mono text-cse-up text-xl">{c.divYield > 0 ? c.divYield + '%' : 'No div'}</div>
                </div>
                <div className="card p-3">
                  <div className="text-xs text-cse-muted mb-1">Payout ratio</div>
                  <div className={`font-mono text-xl ${c.payout > 80 ? 'text-cse-down' : 'text-white'}`}>{c.payout ? c.payout + '%' : '—'}</div>
                  <div className="text-xs text-cse-muted mt-0.5">{c.payout > 80 ? 'May be unsustainable' : 'Sustainable'}</div>
                </div>
                <div className="card p-3">
                  <div className="text-xs text-cse-muted mb-1">Total div paid (10yr)</div>
                  <div className="font-mono text-white text-xl">
                    LKR {financials.reduce((s, f) => s + (f.dividend || 0), 0).toFixed(1)}
                  </div>
                  <div className="text-xs text-cse-muted mt-0.5">per share</div>
                </div>
              </div>

              <div className="card p-4">
                <div className="text-sm font-medium text-white mb-3">Annual dividend per share (LKR)</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={divData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E3050" />
                    <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#8B9BB4' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#8B9BB4' }} width={35} />
                    <Tooltip contentStyle={tooltipStyle} formatter={v => `LKR ${v}`} />
                    <Bar dataKey="dividend" fill="#C9A84C" radius={[4, 4, 0, 0]} name="Dividend (LKR)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-4 space-y-3 text-sm">
                <div className="font-medium text-white">How dividends affect your investment</div>
                <div className="text-cse-muted leading-relaxed">
                  If you invest <span className="text-white font-mono">LKR 100,000</span> at current yield of&nbsp;
                  <span className="text-cse-up font-mono">{c.divYield}%</span>, you receive approximately&nbsp;
                  <span className="text-cse-gold font-mono">LKR {((100000 * c.divYield) / 100).toFixed(0)}</span> per year as cash dividend income.
                </div>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div className="bg-cse-navy/50 rounded-lg p-3 border border-cse-border">
                    <div className="text-xs text-cse-muted mb-1">Take as cash</div>
                    <div className="font-mono text-white">LKR {((100000 * c.divYield) / 100).toFixed(0)}/yr</div>
                    <div className="text-xs text-cse-muted mt-1">Passive income stream</div>
                  </div>
                  <div className="bg-cse-navy/50 rounded-lg p-3 border border-cse-gold/20">
                    <div className="text-xs text-cse-muted mb-1">Reinvest (DRIP)</div>
                    <div className="font-mono text-cse-gold">Compounding boost</div>
                    <div className="text-xs text-cse-muted mt-1">Buys more shares each year</div>
                  </div>
                </div>
                <div className={`text-xs p-2 rounded ${c.payout > 80 ? 'bg-cse-warn/10 text-cse-warn' : 'bg-cse-up/10 text-cse-up'}`}>
                  {c.payout > 80
                    ? `Payout ratio ${c.payout}% is high — dividend may be cut if earnings fall. Check latest quarterly report.`
                    : `Payout ratio ${c.payout}% leaves room to grow the dividend. Historically consistent payments.`
                  }
                </div>
              </div>
            </>
          )}

          {/* ── ANNOUNCEMENTS ── */}
          {tab === 'Announcements' && (
            <div className="space-y-4">
              {isSample && (
                <div className="px-3 py-2 text-xs text-cse-warn bg-cse-warn/10 border border-cse-warn/20 rounded">
                  Sample announcements for demonstration, not real or current filings.
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cse-border pb-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => setAnnSubFilter('all')}
                    className={`text-xs px-2.5 py-1 rounded transition-colors ${
                      annSubFilter === 'all'
                        ? 'bg-cse-gold/20 text-cse-gold font-medium border border-cse-gold/30'
                        : 'text-cse-muted hover:text-white'
                    }`}
                  >
                    All ({annCounts.all})
                  </button>

                  <button
                    onClick={() => setAnnSubFilter('dividend')}
                    className={`text-xs px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                      annSubFilter === 'dividend'
                        ? 'bg-cse-gold/20 text-cse-gold font-medium border border-cse-gold/30'
                        : 'text-cse-muted hover:text-white'
                    }`}
                  >
                    <DollarSign size={12} />
                    Dividends ({annCounts.dividend})
                  </button>

                  <button
                    onClick={() => setAnnSubFilter('news')}
                    className={`text-xs px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                      annSubFilter === 'news'
                        ? 'bg-sky-400/20 text-sky-400 font-medium border border-sky-400/30'
                        : 'text-cse-muted hover:text-white'
                    }`}
                  >
                    <Newspaper size={12} />
                    News ({annCounts.news})
                  </button>

                  <button
                    onClick={() => setAnnSubFilter('financial')}
                    className={`text-xs px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                      annSubFilter === 'financial'
                        ? 'bg-cse-up/20 text-cse-up font-medium border border-cse-up/30'
                        : 'text-cse-muted hover:text-white'
                    }`}
                  >
                    <TrendingUp size={12} />
                    Financials ({annCounts.financial})
                  </button>
                </div>

                <a
                  href={`https://www.cse.lk/pages/company-profile/company-profile.component.html?symbol=${c.symbol}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-cse-tealt hover:underline inline-flex items-center gap-1"
                >
                  CSE Profile Filings <ExternalLink size={11} />
                </a>
              </div>

              {filteredCompanyAnnouncements.length === 0 ? (
                <div className="card p-8 text-center text-cse-muted">
                  <Bell size={24} className="mx-auto mb-2 opacity-30 text-cse-gold" />
                  <div className="text-white text-sm font-medium">No {annSubFilter !== 'all' ? annSubFilter : ''} announcements recorded</div>
                  <p className="text-xs text-cse-muted mt-1 max-w-md mx-auto">
                    No matching filings found in the active feed for {c.name}. You can review full historical filings directly on the official CSE portal.
                  </p>
                  <a
                    href={`https://www.cse.lk/pages/company-profile/company-profile.component.html?symbol=${c.symbol}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs text-cse-gold border border-cse-gold/30 hover:bg-cse-gold/10 px-3 py-1.5 rounded transition-colors"
                  >
                    Open {c.ticker} on CSE <ExternalLink size={10} />
                  </a>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredCompanyAnnouncements.map((a, i) => {
                    const isDiv = a.category === 'dividend'
                    const isFin = a.category === 'financial'
                    const date = a.createdDate || a.date || a.announcementDate
                    const pdfUrl = a.attachmentPath || a.pdfUrl || a.link

                    return (
                      <div
                        key={i}
                        className={`card p-4 border ${
                          isDiv
                            ? 'border-cse-gold/30 bg-cse-gold/[0.03]'
                            : isFin
                            ? 'border-cse-up/20 bg-cse-up/[0.02]'
                            : 'border-cse-border'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 flex-1">
                            <div
                              className={`w-7 h-7 rounded flex items-center justify-center shrink-0 mt-0.5 border ${
                                isDiv
                                  ? 'bg-cse-gold/10 text-cse-gold border-cse-gold/30'
                                  : isFin
                                  ? 'bg-cse-up/10 text-cse-up border-cse-up/30'
                                  : 'bg-sky-400/10 text-sky-400 border-sky-400/30'
                              }`}
                            >
                              {isDiv ? (
                                <DollarSign size={14} />
                              ) : isFin ? (
                                <TrendingUp size={14} />
                              ) : (
                                <Newspaper size={14} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-white text-sm font-medium leading-snug">
                                {a.subject || a.title || a.headline}
                              </h4>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[11px] font-medium ${
                                    isDiv
                                      ? 'text-cse-gold border-cse-gold/30 bg-cse-gold/10'
                                      : isFin
                                      ? 'text-cse-up border-cse-up/30 bg-cse-up/10'
                                      : 'text-sky-400 border-sky-400/30 bg-sky-400/10'
                                  }`}
                                >
                                  {isDiv ? 'Dividend Declaration' : isFin ? 'Financial Statement' : 'Corporate News'}
                                </span>
                                {date && (
                                  <span className="text-cse-muted">
                                    {new Date(date).toLocaleDateString('en-LK', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                    })}
                                  </span>
                                )}
                                {a.dividendAmount && (
                                  <span className="font-mono text-cse-gold font-semibold">
                                    LKR {a.dividendAmount.toFixed(2)}/share
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {(a.description || a.body) && (
                          <p className="mt-3 text-xs text-cse-muted leading-relaxed pl-9">
                            {a.description || a.body}
                          </p>
                        )}

                        {pdfUrl && (
                          <div className="mt-3 pl-9">
                            <a
                              href={pdfUrl.startsWith('http') ? pdfUrl : `https://cdn.cse.lk/${pdfUrl}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-cse-tealt hover:text-white border border-cse-tealt/30 hover:bg-cse-tealt/10 px-2.5 py-1 rounded transition-colors"
                            >
                              <FileText size={11} /> View Official PDF Filing <ExternalLink size={10} />
                            </a>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── RETURN CALCULATOR ── */}
          {tab === 'Return Calculator' && (
            <>
              <div className="card p-4 space-y-4">
                <div className="text-sm font-medium text-white">Investment scenario</div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-cse-muted block mb-1.5">Investment amount (LKR)</label>
                    <input type="number" className="input-field w-full" value={investAmt}
                      onChange={e => setInvestAmt(Number(e.target.value))} min={1000} step={5000} />
                  </div>
                  <div>
                    <label className="text-xs text-cse-muted block mb-1.5">Holding period: {investYears} years</label>
                    <input type="range" className="w-full accent-cse-gold" value={investYears}
                      onChange={e => setInvestYears(Number(e.target.value))} min={1} max={15} />
                    <div className="flex justify-between text-xs text-cse-muted mt-0.5"><span>1yr</span><span>15yr</span></div>
                  </div>
                  <div className="col-span-2">
                    <label className="flex items-center gap-2 text-sm text-cse-muted cursor-pointer">
                      <input type="checkbox" className="accent-cse-gold" checked={reinvestDiv}
                        onChange={e => setReinvestDiv(e.target.checked)} />
                      Reinvest dividends (DRIP) — compounds returns faster
                    </label>
                  </div>
                </div>

                <div className="text-xs text-cse-muted bg-cse-navy/50 rounded p-2">
                  Using 3-year avg EPS growth of <span className="text-white font-mono">{avg3yrEPSGrowth.toFixed(1)}%</span> and dividend yield of <span className="text-cse-gold font-mono">{c.divYield}%</span>
                </div>
              </div>

              {/* Results */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: `Value after ${investYears} yrs`, value: fmtLKR(proj.finalValue), color: 'text-white' },
                  { label: 'Total profit',                   value: fmtLKR(proj.totalReturn), color: 'text-cse-up' },
                  { label: 'Total return %',                 value: fmtPct(proj.totalReturnPct), color: proj.totalReturnPct >= 0 ? 'text-cse-up' : 'text-cse-down' },
                  { label: 'CAGR (annual)',                  value: proj.cagr + '%', color: 'text-cse-gold' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="card p-3">
                    <div className="text-xs text-cse-muted mb-1">{label}</div>
                    <div className={`font-mono text-xl ${color}`}>{value}</div>
                  </div>
                ))}
              </div>

              <div className="card p-4">
                <div className="text-sm font-medium text-white mb-3">Projected growth curve</div>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={projData}>
                    <defs>
                      <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C9A84C" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#C9A84C" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E3050" />
                    <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#8B9BB4' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#8B9BB4' }} width={50} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={tooltipStyle} formatter={v => fmtLKR(v)} />
                    <Area type="monotone" dataKey="value" stroke="#C9A84C" fill="url(#projGrad)" strokeWidth={2} name="Portfolio value" dot={{ fill: '#C9A84C', r: 3 }} />
                    {!reinvestDiv && <Line type="monotone" dataKey="cumDiv" stroke="#1DB88A" strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="Cash dividends" />}
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="text-xs text-cse-muted bg-cse-navy/60 rounded-lg p-3 border border-cse-border">
                ⚠ This is a simplified projection based on historical EPS growth. Actual returns depend on market conditions, interest rates, management changes, and economic factors. Not financial advice. Consult a licensed investment advisor.
              </div>
            </>
          )}

          {/* ── RELATED ── */}
          {tab === 'Related' && (
            <>
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users size={14} className="text-cse-gold" />
                  <span className="text-sm font-medium text-white">Owner group</span>
                </div>
                <div className="text-white font-medium">{c.ownerGroup}</div>
                <div className="text-cse-muted text-sm mt-1">
                  {c.relatedCompanies?.length > 0
                    ? `Also owns stakes in: ${c.relatedCompanies.join(', ')}`
                    : 'No other listed companies in this group.'
                  }
                </div>
                <div className="mt-3 text-xs bg-cse-warn/10 text-cse-warn rounded p-2">
                  ⚠ Concentration risk: investing in multiple companies from the same owner group increases exposure to that group's business, legal, and governance risks.
                </div>
              </div>

              {c.relatedCompanies?.length > 0 && (
                <div className="card p-4">
                  <div className="text-sm font-medium text-white mb-3">Same-owner listed tickers</div>
                  <div className="flex flex-wrap gap-2">
                    {c.relatedCompanies.map(r => (
                      <span key={r} className="font-mono text-cse-gold border border-cse-gold/30 bg-cse-gold/10 px-3 py-1.5 rounded-lg text-sm">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Calendar size={14} className="text-cse-tealt" />
                  <span className="text-sm font-medium text-white">Annual report filings</span>
                </div>
                <div className="space-y-2">
                  {[2024, 2023, 2022, 2021, 2020].map(yr => (
                    <div key={yr} className="flex items-center justify-between py-2 border-b border-cse-border last:border-0">
                      <div>
                        <span className="text-sm text-white">Annual Report {yr}</span>
                        <span className="ml-2 text-xs text-cse-muted">PDF — cse.lk</span>
                      </div>
                      <a
                        href={`https://www.cse.lk/pages/company-profile/company-profile.component.html?symbol=${c.symbol}`}
                        target="_blank" rel="noreferrer"
                        className="text-xs text-cse-tealt hover:text-white border border-cse-tealt/30 px-2 py-1 rounded"
                        onClick={e => e.stopPropagation()}
                      >
                        View on CSE ↗
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}
