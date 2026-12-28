export const MIN_YEARS = 10

export const DEFAULT_WEIGHTS = { dividendYield: 1, roe: 1, revenueGrowth: 0, profitGrowth: 0 }

export const THRESHOLDS = {
  pe:            { max: 15,  label: 'P/E ≤ 15' },
  pbv:           { max: 1.5, label: 'PBV ≤ 1.5' },
  de:            { max: 1.5, label: 'D/E ≤ 1.5' },
  dividendYield: { min: 4,   label: 'Yield ≥ 4%' },
  roe:           { min: 12,  label: 'ROE ≥ 12%' },
  revenueGrowth: { min: 5,   label: 'Rev growth ≥ 5%' },
  profitGrowth:  { min: 5,   label: 'Profit growth ≥ 5%' },
}

const LEVERAGED_SECTORS = new Set(['Banking', 'Insurance'])
const round = (v, d = 2) => (v === null || v === undefined || !isFinite(v) ? null : +v.toFixed(d))

function pctChange(curr, prev) {
  if (prev === null || prev === undefined || prev === 0 || curr === null || curr === undefined) return null
  return ((curr - prev) / Math.abs(prev)) * 100
}
function cagr(first, last, periods) {
  if (!(first > 0) || !(last > 0) || periods <= 0) return null
  return (Math.pow(last / first, 1 / periods) - 1) * 100
}

export function navPerShare(row) {
  if (!row) return { nav: null, source: null }
  if (row.nav > 0) return { nav: row.nav, source: 'reported' }
  const shares = row.shares ?? (row.eps > 0 && row.netIncome > 0 ? row.netIncome / row.eps : null)
  if (shares > 0 && row.equity > 0) return { nav: row.equity / shares, source: row.shares ? 'equity/shares' : 'derived' }
  return { nav: null, source: null }
}

export function dataCoverage(financials = []) {
  const years = financials.map(f => f.year).sort((a, b) => a - b)
  let consecutive = years.length > 0 ? 1 : 0
  let best = consecutive
  for (let i = 1; i < years.length; i++) {
    consecutive = years[i] === years[i - 1] + 1 ? consecutive + 1 : 1
    best = Math.max(best, consecutive)
  }
  return {
    years: years.length, from: years[0] ?? null, to: years[years.length - 1] ?? null,
    consecutive: best, complete: years.length >= MIN_YEARS && best >= MIN_YEARS,
    missing: Math.max(0, MIN_YEARS - years.length),
  }
}

export function factorHistory(financials = []) {
  const rows = [...financials].sort((a, b) => a.year - b.year)
  return rows.map((f, i) => {
    const prev = rows[i - 1]
    return {
      year: f.year, eps: f.eps ?? null, dividend: f.dividend ?? null,
      roe: round(f.equity > 0 ? (f.netIncome / f.equity) * 100 : null),
      de: round(f.equity > 0 ? f.totalDebt / f.equity : null),
      nav: round(navPerShare(f).nav),
      revenueGrowth: round(prev ? pctChange(f.revenue, prev.revenue) : null, 1),
      profitGrowth: round(prev ? pctChange(f.netIncome, prev.netIncome) : null, 1),
      payout: round(f.eps > 0 ? (f.dividend / f.eps) * 100 : null, 0),
    }
  })
}

const avg = arr => {
  const v = arr.filter(x => x !== null && x !== undefined && isFinite(x))
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

export function analyseCompany(company, livePrice, weights = DEFAULT_WEIGHTS) {
  const rows = [...(company.financials || [])].sort((a, b) => a.year - b.year)
  const latest = rows[rows.length - 1] || {}
  const first = rows[0] || {}
  const prev = rows[rows.length - 2]
  const coverage = dataCoverage(rows)
  const history = factorHistory(rows)

  const price = livePrice > 0 ? livePrice : company.price ?? null
  const eps = latest.eps ?? null
  const dps = latest.dividend ?? 0
  const { nav, source: navSource } = navPerShare(latest)

  const dividendYield = price > 0 ? (dps / price) * 100 : null
  const pe = price > 0 && eps > 0 ? price / eps : null
  const pbv = price > 0 && nav > 0 ? price / nav : null
  const de = latest.equity > 0 ? latest.totalDebt / latest.equity : null
  const roe = latest.equity > 0 ? (latest.netIncome / latest.equity) * 100 : null
  const revenueGrowth = pctChange(latest.revenue, prev?.revenue)
  const profitGrowth = pctChange(latest.netIncome, prev?.netIncome)

  const periods = rows.length - 1
  const tenYear = {
    avgROE: round(avg(history.map(h => h.roe)), 1),
    avgDE: round(avg(history.map(h => h.de))),
    avgRevenueGrowth: round(avg(history.map(h => h.revenueGrowth)), 1),
    avgProfitGrowth: round(avg(history.map(h => h.profitGrowth)), 1),
    revenueCAGR: round(cagr(first.revenue, latest.revenue, periods), 1),
    profitCAGR: round(cagr(first.netIncome, latest.netIncome, periods), 1),
    epsCAGR: round(cagr(first.eps, latest.eps, periods), 1),
    dividendCAGR: round(cagr(first.dividend, latest.dividend, periods), 1),
    dividendYearsPaid: rows.filter(r => r.dividend > 0).length,
    profitableYears: rows.filter(r => r.netIncome > 0).length,
    avgPayout: round(avg(history.map(h => h.payout)), 0),
  }

  const factors = {
    price: round(price), eps: round(eps), dividendYield: round(dividendYield, 2),
    pe: round(pe), nav: round(nav), pbv: round(pbv), de: round(de),
    revenueGrowth: round(revenueGrowth), profitGrowth: round(profitGrowth), roe: round(roe),
  }

  let score = 0, scoreInputs = 0
  for (const [key, w] of Object.entries(weights)) {
    if (!w) continue
    const v = factors[key]
    if (v === null || v === undefined) continue
    score += v * w
    scoreInputs++
  }
  // Never score a company whose built-in figures are known to be wrong or outdated
  const dataIssue = company.dataIssue || null
  const scoreComplete = scoreInputs > 0 && !dataIssue

  const exemptDE = LEVERAGED_SECTORS.has(company.sector)
  const signals = {
    pe: factors.pe !== null ? factors.pe <= THRESHOLDS.pe.max : null,
    pbv: factors.pbv !== null ? factors.pbv <= THRESHOLDS.pbv.max : null,
    de: exemptDE ? null : factors.de !== null ? factors.de <= THRESHOLDS.de.max : null,
    dividendYield: factors.dividendYield !== null ? factors.dividendYield >= THRESHOLDS.dividendYield.min : null,
    roe: factors.roe !== null ? factors.roe >= THRESHOLDS.roe.min : null,
    revenueGrowth: factors.revenueGrowth !== null ? factors.revenueGrowth >= THRESHOLDS.revenueGrowth.min : null,
    profitGrowth: factors.profitGrowth !== null ? factors.profitGrowth >= THRESHOLDS.profitGrowth.min : null,
  }
  const evaluated = Object.values(signals).filter(s => s !== null)

  return {
    symbol: company.symbol, ticker: company.ticker, name: company.name, sector: company.sector,
    shareType: company.shareType || (company.symbol?.includes('.X') ? 'X' : 'N'),
    shareClass: company.shareClass || (company.symbol?.includes('.X') ? 'Non-Voting' : 'Voting'),
    factors, score: scoreComplete ? round(score, 2) : null, navSource, signals,
    dataIssue, signalsPassed: evaluated.filter(Boolean).length, signalsTotal: evaluated.length,
    tenYear, history, coverage,
  }
}

export function analyseMarket(companies, { priceMap = {}, weights = DEFAULT_WEIGHTS, requireTenYears = false } = {}) {
  let list = companies.map(c => analyseCompany(c, priceMap[c.symbol]?.price, weights))
  if (requireTenYears) list = list.filter(a => a.coverage.complete)
  list.sort((a, b) => {
    if (a.score === null && b.score === null) return 0
    if (a.score === null) return 1
    if (b.score === null) return -1
    return b.score - a.score
  })
  return list.map((a, i) => ({ ...a, rank: a.score !== null ? i + 1 : null }))
}