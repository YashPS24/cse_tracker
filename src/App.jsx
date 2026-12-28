import { useState, useCallback, useMemo } from 'react'
import { LayoutDashboard, Building2, BarChart3, Megaphone } from 'lucide-react'
import Header         from './components/Header'
import MarketOverview from './components/MarketOverview'
import CompanyList    from './components/CompanyList'
import CompanyDetail  from './components/CompanyDetail'
import AnnouncementsFeed from './components/AnnouncementsFeed'
import MarketAnalysis from './components/MarketAnalysis'
import { useMarketSummary, useTopMovers, useTrades, useAnnouncements, useCompanyDetail } from './hooks/useCseData'
import { SEED_COMPANIES } from './data/seedCompanies'
import { buildAnalyzableSecurities } from './data/allCseCompanies'
import { LIVE_AVAILABLE } from './utils/cseApi'

const NAV_TABS = ['Dashboard', 'Companies', 'Market Analysis', 'Announcements']
const NAV_ICONS = { Dashboard: LayoutDashboard, Companies: Building2, 'Market Analysis': BarChart3, Announcements: Megaphone }

function TabIcon({ name, size = 15, className = '' }) {
  const Icon = NAV_ICONS[name]
  return <Icon size={size} className={`shrink-0 ${className}`} aria-hidden="true" />
}

export default function App() {
  const [activeTab, setActiveTab]       = useState('Dashboard')
  const [selectedCompany, setSelectedCompany] = useState(null)

  const { data: marketData, status: marketStatus, loading: mktLoading, lastUpdated: mktUpdated, refresh: refreshMarket } = useMarketSummary()
  const { gainers, losers, loading: moversLoading } = useTopMovers()
  const { trades, loading: tradesLoading, error: tradesError } = useTrades()
  const { announcements, isSample: annSample, loading: annLoading, lastUpdated: annUpdated, hasNew, clearNew, refresh: refreshAnn } = useAnnouncements()
  const { data: liveDetail } = useCompanyDetail(selectedCompany?.symbol)

  // Build full analyzable universe combining seed 10-yr companies, all CSE sectors, and live trades
  const allSecurities = useMemo(() => {
    return buildAnalyzableSecurities(SEED_COMPANIES, trades)
  }, [trades])

  const handleRefresh = useCallback(() => {
    refreshMarket()
    refreshAnn()
  }, [refreshMarket, refreshAnn])

  const handleSelectCompanyByTicker = useCallback((ticker) => {
    const found = allSecurities.find(c => c.ticker === ticker || c.symbol === ticker || c.symbol?.startsWith(ticker + '.'))
    if (found) {
      setSelectedCompany(found)
    } else {
      const isX = ticker.includes('.X') || ticker.endsWith('X')
      setSelectedCompany({
        symbol: ticker.includes('.') ? ticker : `${ticker}.${isX ? 'X0000' : 'N0000'}`,
        ticker,
        name: ticker,
        sector: 'Listed',
        financials: [],
        shareType: isX ? 'X' : 'N',
      })
    }
  }, [allSecurities])

  return (
    <div className="min-h-screen bg-cse-navy font-body">
      <Header
        marketData={marketData}
        marketStatus={marketStatus}
        lastUpdated={mktUpdated}
        onRefresh={handleRefresh}
        hasNewAnnouncements={hasNew}
        liveUnavailable={!LIVE_AVAILABLE}
      />

      {!LIVE_AVAILABLE && (
        <div className="border-b border-cse-gold/20 bg-cse-gold/5">
          <div className="max-w-screen-2xl mx-auto px-4 py-2 text-xs text-cse-muted">
            <span className="text-cse-gold font-medium">Public site:</span> live CSE prices and announcements aren't available here because the CSE only serves its data to its own website.
            Company financials, dividends and calculators use built-in figures that haven't been verified. For live data, run CSE Tracker on your own computer:{' '}
            <a href="https://github.com/YashPS24/cse_tracker#live-data-on-your-own-computer" target="_blank" rel="noreferrer" className="text-cse-gold hover:underline">how ↗</a>
          </div>
        </div>
      )}

      {/* Nav */}
      <div className="border-b border-cse-border bg-cse-navylt/50 sticky top-[57px] z-30 backdrop-blur">
        <div className="max-w-screen-2xl mx-auto px-4 flex gap-1 py-2 overflow-x-auto">
          {NAV_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); if (tab === 'Announcements') clearNew() }}
              className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
            >
              <TabIcon name={tab} />
              {tab}
              {tab === 'Announcements' && hasNew && (
                <span className="ml-1.5 w-2 h-2 rounded-full bg-cse-down inline-block" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-screen-2xl mx-auto px-4 py-6 space-y-6">

        {activeTab === 'Dashboard' && (
          <>
            {/* Market overview strip */}
            <MarketOverview
              gainers={gainers}
              losers={losers}
              loading={moversLoading}
              sectors={[]} // populated from API when available
              liveUnavailable={!LIVE_AVAILABLE}
              tradesOk={trades.length > 0}
              annOk={announcements.length > 0 && !annSample}
              tradesError={tradesError}
            />

            {/* Two-column layout: company list + announcement feed */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-medium text-white flex items-center gap-2"><TabIcon name="Companies" className="text-cse-gold" />Featured companies</h2>
                  <button
                    onClick={() => setActiveTab('Companies')}
                    className="text-xs text-cse-muted hover:text-white"
                  >
                    View all 200+ →
                  </button>
                </div>
                <CompanyList
                  companies={SEED_COMPANIES}
                  liveTrades={trades}
                  onSelectCompany={setSelectedCompany}
                />
              </div>
              <div>
                <div className="mb-3">
                  <h2 className="text-sm font-medium text-white flex items-center gap-2"><TabIcon name="Announcements" className="text-cse-gold" />Latest announcements</h2>
                </div>
                <AnnouncementsFeed
                  announcements={announcements}
                  loading={annLoading}
                  isSample={annSample}
                  lastUpdated={annUpdated}
                  hasNew={hasNew}
                  onClearNew={clearNew}
                  onSelectCompany={handleSelectCompanyByTicker}
                  liveUnavailable={!LIVE_AVAILABLE}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'Companies' && (
          <div>
            <div className="mb-4">
              <h1 className="font-display text-2xl text-white flex items-center gap-2.5"><TabIcon name="Companies" size={22} className="text-cse-gold" />All Companies</h1>
              <p className="text-cse-muted text-sm mt-1">
                {allSecurities.length} listed securities (Ordinary Voting &amp; Non-Voting) across all sectors. {LIVE_AVAILABLE ? 'Live prices from CSE, updated every 5 minutes.' : 'Prices shown are from the built-in data (live prices work when running locally).'}
              </p>
            </div>
            <CompanyList
              companies={allSecurities}
              liveTrades={trades}
              onSelectCompany={setSelectedCompany}
            />
          </div>
        )}

        {activeTab === 'Market Analysis' && (
          <div>
            <div className="mb-4">
              <h1 className="font-display text-2xl text-white flex items-center gap-2.5"><TabIcon name="Market Analysis" size={22} className="text-cse-gold" />Market Analysis</h1>
              <p className="text-cse-muted text-sm mt-1">
                Multi-factor scoring, Ordinary Voting (N) vs Non-Voting (X) comparative analysis, and 10-year valuation trends across CSE companies.
              </p>
            </div>
            <MarketAnalysis
              companies={allSecurities}
              liveTrades={trades}
              onSelectCompany={setSelectedCompany}
            />
          </div>
        )}

        {activeTab === 'Announcements' && (
          <div>
            <div className="mb-4">
              <h1 className="font-display text-2xl text-white flex items-center gap-2.5"><TabIcon name="Announcements" size={22} className="text-cse-gold" />Announcements & Filings</h1>
              <p className="text-cse-muted text-sm mt-1">
                Annual reports, quarterly results, dividend declarations, and corporate news from the Colombo Stock Exchange. {LIVE_AVAILABLE ? 'Auto-refreshes every 10 minutes.' : 'Live announcements are available when running locally.'}
              </p>
            </div>
            <AnnouncementsFeed
              announcements={announcements}
              loading={annLoading}
              isSample={annSample}
              lastUpdated={annUpdated}
              hasNew={hasNew}
              onClearNew={clearNew}
              onSelectCompany={handleSelectCompanyByTicker}
              liveUnavailable={!LIVE_AVAILABLE}
            />
          </div>
        )}

      </main>

      {/* Company detail slide-over panel */}
      {selectedCompany && (
        <CompanyDetail
          company={selectedCompany}
          liveDetail={liveDetail}
          announcements={announcements}
          isSample={annSample}
          onClose={() => setSelectedCompany(null)}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-cse-border mt-12 py-6 px-4">
        <div className="max-w-screen-2xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-cse-muted">
          <div>
            CSE Tracker · Data sourced from <a href="https://www.cse.lk" target="_blank" rel="noreferrer" className="text-cse-gold hover:underline">cse.lk</a> unofficial API
          </div>
          <div>
            Not financial advice. Always verify with official filings at{' '}
            <a href="https://www.cse.lk/pages/listed-company/listed-company.component.html" target="_blank" rel="noreferrer" className="text-cse-gold hover:underline">cse.lk ↗</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
