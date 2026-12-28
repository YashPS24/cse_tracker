import { useState, useEffect, useCallback, useRef } from 'react'
import * as api from '../utils/cseApi'
import { SEED_ANNOUNCEMENTS } from '../data/seedAnnouncements'

const REFRESH_INTERVAL = 5 * 60 * 1000 // 5 minutes

export function categorizeAnnouncement(a) {
  if (a.category && (a.category === 'dividend' || a.category === 'news' || a.category === 'financial')) {
    return a.category
  }
  const text = `${a.subject || ''} ${a.title || ''} ${a.headline || ''} ${a.description || ''} ${a.type || ''}`.toLowerCase()
  if (/dividend|interim\s+div|final\s+div|scrip|drip|distribution/i.test(text)) {
    return 'dividend'
  }
  if (/financial\s+statement|quarterly|interim\s+report|annual\s+report|audited|unaudited|accounts/i.test(text) || a.sourceCategory === 'financial') {
    return 'financial'
  }
  return 'news'
}

/** Hook: market summary + ASPI with auto-refresh */
export function useMarketSummary() {
  const [data, setData]     = useState(null)
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetch = useCallback(async () => {
    try {
      setError(null)
      const [summary, mktStatus] = await Promise.all([
        api.fetchMarketSummary(),
        api.fetchMarketStatus(),
      ])
      setData(summary)
      setStatus(mktStatus)
      setLastUpdated(new Date())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    const id = setInterval(fetch, REFRESH_INTERVAL)
    return () => clearInterval(id)
  }, [fetch])

  return { data, status, loading, error, lastUpdated, refresh: fetch }
}

/** Hook: live trade list with auto-refresh */
export function useTrades() {
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetch = useCallback(async () => {
    try {
      setError(null)
      const [resSummary, resPrices] = await Promise.allSettled([
        api.fetchTradeSummary(),
        api.fetchTodaySharePrices(),
      ])

      const listSummary = resSummary.status === 'fulfilled'
        ? (Array.isArray(resSummary.value) ? resSummary.value : (resSummary.value?.reqData || resSummary.value?.data || []))
        : []
      const listPrices = resPrices.status === 'fulfilled'
        ? (Array.isArray(resPrices.value) ? resPrices.value : (resPrices.value?.reqData || resPrices.value?.data || []))
        : []

      const map = new Map()
      listPrices.forEach(item => {
        const sym = item.symbol || item.stockSymbol || ''
        if (sym) map.set(sym, { ...item, symbol: sym })
      })
      listSummary.forEach(item => {
        const sym = item.symbol || item.stockSymbol || ''
        if (sym) {
          const ex = map.get(sym) || {}
          map.set(sym, { ...ex, ...item, symbol: sym })
        }
      })

      const list = Array.from(map.values())
      setTrades(list.length > 0 ? list : (listSummary.length > 0 ? listSummary : listPrices))
      setLastUpdated(new Date())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    const id = setInterval(fetch, REFRESH_INTERVAL)
    return () => clearInterval(id)
  }, [fetch])

  return { trades, loading, error, lastUpdated, refresh: fetch }
}

/** Hook: top movers (gainers + losers) */
export function useTopMovers() {
  const [gainers, setGainers] = useState([])
  const [losers,  setLosers]  = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const fetch = useCallback(async () => {
    try {
      setError(null)
      const [g, l] = await Promise.all([
        api.fetchTopGainers(),
        api.fetchTopLosers(),
      ])
      setGainers(Array.isArray(g) ? g : (g?.reqData || []))
      setLosers(Array.isArray(l)  ? l : (l?.reqData || []))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { gainers, losers, loading, error, refresh: fetch }
}

/** Hook: latest financial announcements — checks every 10 min */
export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)
  const prevCountRef = useRef(0)
  const [hasNew, setHasNew]   = useState(false)

  const fetch = useCallback(async () => {
    try {
      setError(null)
      let combined = []
      try {
        const [fin, gen] = await Promise.all([
          api.fetchFinancialAnnouncements(),
          api.fetchAnnouncements(),
        ])
        const finList = Array.isArray(fin) ? fin : (fin?.reqData || [])
        const genList = Array.isArray(gen) ? gen : (gen?.reqData || [])
        const live = [
          ...finList.map(a => ({ ...a, sourceCategory: 'financial' })),
          ...genList.map(a => ({ ...a, sourceCategory: 'general' })),
        ].map(a => ({
          ...a,
          category: categorizeAnnouncement(a),
        }))
        combined = live.length > 0 ? live : SEED_ANNOUNCEMENTS
      } catch {
        combined = SEED_ANNOUNCEMENTS
      }

      combined.sort((a, b) => new Date(b.date || b.createdDate || b.announcementDate || 0) - new Date(a.date || a.createdDate || a.announcementDate || 0))
      if (prevCountRef.current > 0 && combined.length > prevCountRef.current) {
        setHasNew(true)
      }
      prevCountRef.current = combined.length
      setAnnouncements(combined)
      setLastUpdated(new Date())
    } catch (e) {
      setError(e.message)
      setAnnouncements(SEED_ANNOUNCEMENTS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    const id = setInterval(fetch, 10 * 60 * 1000) // 10 min
    return () => clearInterval(id)
  }, [fetch])

  return { announcements, loading, error, lastUpdated, hasNew, clearNew: () => setHasNew(false), refresh: fetch }
}

/** Hook: single company detail from CSE */
export function useCompanyDetail(symbol) {
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState(null)

  useEffect(() => {
    if (!symbol) return
    setLoading(true)
    setError(null)
    api.fetchCompanyInfo(symbol)
      .then(res => setData(res?.reqData?.[0] || res))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [symbol])

  return { data, loading, error }
}

/** Hook: stock chart data */
export function useStockChart(stockId, period = '1M') {
  const [chartData, setChartData] = useState([])
  const [loading, setLoading]     = useState(false)

  useEffect(() => {
    if (!stockId) return
    setLoading(true)
    api.fetchStockChart(stockId, period)
      .then(res => {
        const raw = Array.isArray(res) ? res : (res?.reqData || [])
        setChartData(raw.map(d => ({ date: d.date || d.tradeDate, price: parseFloat(d.closingPrice || d.price || 0) })))
      })
      .catch(() => setChartData([]))
      .finally(() => setLoading(false))
  }, [stockId, period])

  return { chartData, loading }
}
