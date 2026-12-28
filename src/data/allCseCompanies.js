import { DECADE_FINANCIALS } from './decadeFinancials.js'
import { getDataIssue, livePriceMap } from './dataQuality.js'

/**
 * Master directory of Colombo Stock Exchange (CSE) listed securities.
 * Includes both Ordinary Voting (N) and Ordinary Non-Voting (X) shares
 * across all CSE industry sectors.
 */
export const CSE_ALL_COMPANIES = [
  // ── Banking ─────────────────────────────────────────────────────────────
  { symbol: 'COMB.N0000', ticker: 'COMB',   name: 'Commercial Bank of Ceylon PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'COMB.X0000', ticker: 'COMB.X', name: 'Commercial Bank of Ceylon PLC (Non-Voting)', sector: 'Banking', shareType: 'X' },
  { symbol: 'HNB.N0000',  ticker: 'HNB',    name: 'Hatton National Bank PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'HNB.X0000',  ticker: 'HNB.X',  name: 'Hatton National Bank PLC (Non-Voting)', sector: 'Banking', shareType: 'X' },
  { symbol: 'SAMP.N0000', ticker: 'SAMP',   name: 'Sampath Bank PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'SAMP.X0000', ticker: 'SAMP.X', name: 'Sampath Bank PLC (Non-Voting)', sector: 'Banking', shareType: 'X' },
  { symbol: 'SEYB.N0000', ticker: 'SEYB',   name: 'Seylan Bank PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'SEYB.X0000', ticker: 'SEYB.X', name: 'Seylan Bank PLC (Non-Voting)', sector: 'Banking', shareType: 'X' },
  { symbol: 'DFCC.N0000', ticker: 'DFCC',   name: 'DFCC Bank PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'DFCC.X0000', ticker: 'DFCC.X', name: 'DFCC Bank PLC (Non-Voting)', sector: 'Banking', shareType: 'X' },
  { symbol: 'NTB.N0000',  ticker: 'NTB',    name: 'Nations Trust Bank PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'NDB.N0000',  ticker: 'NDB',    name: 'National Development Bank PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'PABC.N0000', ticker: 'PABC',   name: 'Pan Asia Banking Corporation PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'UBNK.N0000', ticker: 'UBNK',   name: 'Union Bank of Colombo PLC', sector: 'Banking', shareType: 'N' },
  { symbol: 'ABL.N0000',  ticker: 'ABL',    name: 'Amana Bank PLC', sector: 'Banking', shareType: 'N' },

  // ── Diversified Holdings / Conglomerates ────────────────────────────────
  { symbol: 'JKH.N0000',  ticker: 'JKH',    name: 'John Keells Holdings PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'HAYL.N0000', ticker: 'HAYL',   name: 'Hayleys PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'LOLC.N0000', ticker: 'LOLC',   name: 'LOLC Holdings PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'CARG.N0000', ticker: 'CARG',   name: 'Cargills (Ceylon) PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'MELS.N0000', ticker: 'MELS',   name: 'Melstacorp PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'DIST.N0000', ticker: 'DIST',   name: 'Distilleries Company of Sri Lanka PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'RICH.N0000', ticker: 'RICH',   name: 'Richard Pieris & Company PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'RICH.X0000', ticker: 'RICH.X', name: 'Richard Pieris & Company PLC (Non-Voting)', sector: 'Diversified', shareType: 'X' },
  { symbol: 'SOFT.N0000', ticker: 'SOFT',   name: 'Softlogic Holdings PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'VONE.N0000', ticker: 'VONE',   name: 'Vallibel One PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'SUN.N0000',  ticker: 'SUN',    name: 'Sunshine Holdings PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'RENU.N0000', ticker: 'RENU',   name: 'Renuka Holdings PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'RENU.X0000', ticker: 'RENU.X', name: 'Renuka Holdings PLC (Non-Voting)', sector: 'Diversified', shareType: 'X' },
  { symbol: 'CINV.N0000', ticker: 'CINV',   name: 'Ceylon Investment PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'CINV.X0000', ticker: 'CINV.X', name: 'Ceylon Investment PLC (Non-Voting)', sector: 'Diversified', shareType: 'X' },
  { symbol: 'BIL.N0000',  ticker: 'BIL',    name: 'Browns Investments PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'BRWN.N0000', ticker: 'BRWN',   name: 'Brown & Company PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'BRWN.X0000', ticker: 'BRWN.X', name: 'Brown & Company PLC (Non-Voting)', sector: 'Diversified', shareType: 'X' },
  { symbol: 'SPEN.N0000', ticker: 'SPEN',   name: 'Aitken Spence PLC', sector: 'Diversified', shareType: 'N' },
  { symbol: 'HHL.N0000',  ticker: 'HHL',    name: 'Hemas Holdings PLC', sector: 'Diversified', shareType: 'N' },

  // ── Telecom ─────────────────────────────────────────────────────────────
  { symbol: 'DIAL.N0000', ticker: 'DIAL',   name: 'Dialog Axiata PLC', sector: 'Telecom', shareType: 'N' },
  { symbol: 'SLTL.N0000', ticker: 'SLTL',   name: 'Sri Lanka Telecom PLC', sector: 'Telecom', shareType: 'N' },

  // ── Manufacturing & Industrial ──────────────────────────────────────────
  { symbol: 'ACL.N0000',  ticker: 'ACL',    name: 'ACL Cables PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'ACL.X0000',  ticker: 'ACL.X',  name: 'ACL Cables PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },
  { symbol: 'LLUB.N0000', ticker: 'LLUB',   name: 'Chevron Lubricants Lanka PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'TKYO.N0000', ticker: 'TKYO',   name: 'Tokyo Cement Company (Lanka) PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'TKYO.X0000', ticker: 'TKYO.X', name: 'Tokyo Cement Company (Lanka) PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },
  { symbol: 'DIPD.N0000', ticker: 'DIPD',   name: 'Dipped Products PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'DIPD.X0000', ticker: 'DIPD.X', name: 'Dipped Products PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },
  { symbol: 'GLAS.N0000', ticker: 'GLAS',   name: 'PGP Glass Ceylon PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'GLAS.X0000', ticker: 'GLAS.X', name: 'PGP Glass Ceylon PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },
  { symbol: 'ALUM.N0000', ticker: 'ALUM',   name: 'Alumex PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'ALUM.X0000', ticker: 'ALUM.X', name: 'Alumex PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },
  { symbol: 'LAL.N0000',  ticker: 'LAL',    name: 'Lanka Aluminium Industries PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'LAL.X0000',  ticker: 'LAL.X',  name: 'Lanka Aluminium Industries PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },
  { symbol: 'PARQ.N0000', ticker: 'PARQ',   name: 'Swisstek (Ceylon) PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'PARQ.X0000', ticker: 'PARQ.X', name: 'Swisstek (Ceylon) PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },
  { symbol: 'RCL.N0000',  ticker: 'RCL',    name: 'Royal Ceramics Lanka PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'TJL.N0000',  ticker: 'TJL',    name: 'Teejay Lanka PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'PACK.N0000', ticker: 'PACK',   name: 'Ex-pack Corrugated Cartons PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'BPL.N0000',  ticker: 'BPL',    name: 'Bogala Graphite Lanka PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'SIER.N0000', ticker: 'SIER',   name: 'Sierra Cables PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'KCAB.N0000', ticker: 'KCAB',   name: 'Kelani Cables PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'TYRE.N0000', ticker: 'TYRE',   name: 'Kelani Tyres PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'CIND.N0000', ticker: 'CIND',   name: 'Central Industries PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'BLUE.N0000', ticker: 'BLUE',   name: 'Blue Diamonds Jewellery Worldwide PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'BLUE.X0000', ticker: 'BLUE.X', name: 'Blue Diamonds Jewellery Worldwide PLC (Non-Voting)', sector: 'Manufacturing', shareType: 'X' },

  // ── Food, Beverage & Tobacco ────────────────────────────────────────────
  { symbol: 'CTC.N0000',  ticker: 'CTC',    name: 'Ceylon Tobacco Company PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'LION.N0000', ticker: 'LION',   name: 'Lion Brewery (Ceylon) PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'CARS.N0000', ticker: 'CARS',   name: 'Carsons Cumberbatch PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'NEST.N0000', ticker: 'NEST',   name: 'Nestle Lanka PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'KFOO.N0000', ticker: 'KFOO',   name: 'Keells Food Products PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'COCR.N0000', ticker: 'COCR',   name: 'Ceylon Cold Stores PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'BFL.N0000',  ticker: 'BFL',    name: 'Bairaha Farms PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'GRAN.N0000', ticker: 'GRAN',   name: 'Ceylon Grain Elevators PLC', sector: 'Beverages', shareType: 'N' },
  { symbol: 'SOY.N0000',  ticker: 'SOY',    name: 'Convenience Foods (Lanka) PLC', sector: 'Beverages', shareType: 'N' },

  // ── Insurance & Financial Services ──────────────────────────────────────
  { symbol: 'LFIN.N0000', ticker: 'LFIN',   name: 'LB Finance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'LFIN.X0000', ticker: 'LFIN.X', name: 'LB Finance PLC (Non-Voting)', sector: 'Insurance', shareType: 'X' },
  { symbol: 'PLC.N0000',  ticker: 'PLC',    name: 'People\'s Leasing & Finance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'CDB.N0000',  ticker: 'CDB',    name: 'Citizens Development Business Finance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'CDB.X0000',  ticker: 'CDB.X',  name: 'Citizens Development Business Finance PLC (Non-Voting)', sector: 'Insurance', shareType: 'X' },
  { symbol: 'LOFC.N0000', ticker: 'LOFC',   name: 'LOLC Finance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'CFIN.N0000', ticker: 'CFIN',   name: 'Central Finance Company PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'CINS.N0000', ticker: 'CINS',   name: 'Ceylinco Insurance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'CINS.X0000', ticker: 'CINS.X', name: 'Ceylinco Insurance PLC (Non-Voting)', sector: 'Insurance', shareType: 'X' },
  { symbol: 'UAL.N0000',  ticker: 'UAL',    name: 'Union Assurance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'AAIC.N0000', ticker: 'AAIC',   name: 'Softlogic Life Insurance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'HNB.A0000',  ticker: 'HNB.A',  name: 'HNB Assurance PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'ALLI.N0000', ticker: 'ALLI',   name: 'Alliance Finance Company PLC', sector: 'Insurance', shareType: 'N' },
  { symbol: 'SFL.N0000',  ticker: 'SFL',    name: 'Singer Finance (Lanka) PLC', sector: 'Insurance', shareType: 'N' },

  // ── Healthcare ──────────────────────────────────────────────────────────
  { symbol: 'LHCL.N0000', ticker: 'LHCL',   name: 'Lanka Hospitals Corporation PLC', sector: 'Healthcare', shareType: 'N' },
  { symbol: 'ASIR.N0000', ticker: 'ASIR',   name: 'Asiri Hospital Holdings PLC', sector: 'Healthcare', shareType: 'N' },
  { symbol: 'AMSL.N0000', ticker: 'AMSL',   name: 'Asiri Surgical Hospital PLC', sector: 'Healthcare', shareType: 'N' },
  { symbol: 'AMSL.X0000', ticker: 'AMSL.X', name: 'Asiri Surgical Hospital PLC (Non-Voting)', sector: 'Healthcare', shareType: 'X' },
  { symbol: 'CHL.N0000',  ticker: 'CHL',    name: 'Ceylon Hospitals PLC (Durdans)', sector: 'Healthcare', shareType: 'N' },
  { symbol: 'CHL.X0000',  ticker: 'CHL.X',  name: 'Ceylon Hospitals PLC (Durdans Non-Voting)', sector: 'Healthcare', shareType: 'X' },
  { symbol: 'NHL.N0000',  ticker: 'NHL',    name: 'Nawaloka Hospitals PLC', sector: 'Healthcare', shareType: 'N' },

  // ── Hotels & Travel ─────────────────────────────────────────────────────
  { symbol: 'TAJ.N0000',  ticker: 'TAJ',    name: 'TAL Lanka Hotels PLC (Taj Samudra)', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'AHUN.N0000', ticker: 'AHUN',   name: 'Aitken Spence Hotel Holdings PLC', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'AHUN.X0000', ticker: 'AHUN.X', name: 'Aitken Spence Hotel Holdings PLC (Non-Voting)', sector: 'Hotels & Travel', shareType: 'X' },
  { symbol: 'KHL.N0000',  ticker: 'KHL',    name: 'John Keells Hotels PLC', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'AHOT.N0000', ticker: 'AHOT',   name: 'Asian Hotels and Properties PLC', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'TRAN.N0000', ticker: 'TRAN',   name: 'Trans Asia Hotels PLC (Cinnamon Lakeside)', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'EDEN.N0000', ticker: 'EDEN',   name: 'Eden Hotel Lanka PLC', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'EDEN.X0000', ticker: 'EDEN.X', name: 'Eden Hotel Lanka PLC (Non-Voting)', sector: 'Hotels & Travel', shareType: 'X' },
  { symbol: 'RHTL.N0000', ticker: 'RHTL',   name: 'Renuka Hotels PLC', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'SERV.N0000', ticker: 'SERV',   name: 'Serendib Hotels PLC', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'SERV.X0000', ticker: 'SERV.X', name: 'Serendib Hotels PLC (Non-Voting)', sector: 'Hotels & Travel', shareType: 'X' },
  { symbol: 'CHOT.N0000', ticker: 'CHOT',   name: 'Ceylon Hotels Corporation PLC', sector: 'Hotels & Travel', shareType: 'N' },
  { symbol: 'PALM.N0000', ticker: 'PALM',   name: 'Palms Garden Hotels PLC', sector: 'Hotels & Travel', shareType: 'N' },

  // ── Plantation ──────────────────────────────────────────────────────────
  { symbol: 'WATA.N0000', ticker: 'WATA',   name: 'Watawala Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'KGAL.N0000', ticker: 'KGAL',   name: 'Kelani Valley Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'KVAL.X0000', ticker: 'KVAL.X', name: 'Kelani Valley Plantations PLC (Non-Voting)', sector: 'Plantation', shareType: 'X' },
  { symbol: 'ELP.N0000',  ticker: 'ELP',    name: 'Elpitiya Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'AGAL.N0000', ticker: 'AGAL',   name: 'Agarapatana Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'BOPL.N0000', ticker: 'BOPL',   name: 'Bogawantalawa Tea Estates PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'HOPL.N0000', ticker: 'HOPL',   name: 'Horana Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'TPL.N0000',  ticker: 'TPL',    name: 'Talawakelle Tea Estates PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'UDPL.N0000', ticker: 'UDPL',   name: 'Udapussellawa Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'HAPU.N0000', ticker: 'HAPU',   name: 'Hapugastenne Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'KOTG.N0000', ticker: 'KOTG',   name: 'Kotagala Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'MADU.N0000', ticker: 'MADU',   name: 'Madulsima Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'MASK.N0000', ticker: 'MASK',   name: 'Maskeliya Plantations PLC', sector: 'Plantation', shareType: 'N' },
  { symbol: 'NAMU.N0000', ticker: 'NAMU',   name: 'Namunnukula Plantations PLC', sector: 'Plantation', shareType: 'N' },

  // ── Construction & Engineering ──────────────────────────────────────────
  { symbol: 'AEL.N0000',  ticker: 'AEL',    name: 'Access Engineering PLC', sector: 'Construction', shareType: 'N' },
  { symbol: 'MGT.N0000',  ticker: 'MGT',    name: 'Hayleys Fabric PLC', sector: 'Manufacturing', shareType: 'N' },
  { symbol: 'DOCK.N0000', ticker: 'DOCK',   name: 'Colombo Dockyard PLC', sector: 'Construction', shareType: 'N' },

  // ── Energy & Utilities ──────────────────────────────────────────────────
  { symbol: 'LIOC.N0000', ticker: 'LIOC',   name: 'Lanka IOC PLC', sector: 'Energy', shareType: 'N' },
  { symbol: 'LVEF.N0000', ticker: 'LVEF',   name: 'LVL Energy Fund PLC', sector: 'Energy', shareType: 'N' },
  { symbol: 'VLL.N0000',  ticker: 'VLL',    name: 'Vidullanka PLC', sector: 'Energy', shareType: 'N' },
  { symbol: 'VLL.X0000',  ticker: 'VLL.X',  name: 'Vidullanka PLC (Non-Voting)', sector: 'Energy', shareType: 'X' },
  { symbol: 'WIND.N0000', ticker: 'WIND',   name: 'Windforce PLC', sector: 'Energy', shareType: 'N' },
  { symbol: 'HPFL.N0000', ticker: 'HPFL',   name: 'Lotus Hydro Power PLC', sector: 'Energy', shareType: 'N' },
  { symbol: 'PAP.N0000',  ticker: 'PAP',    name: 'Panasian Power PLC', sector: 'Energy', shareType: 'N' },
  { symbol: 'RES.N0000',  ticker: 'RES',    name: 'Resus Energy PLC', sector: 'Energy', shareType: 'N' },

  // ── Retail & Trading ────────────────────────────────────────────────────
  { symbol: 'SINS.N0000', ticker: 'SINS',   name: 'Singer (Sri Lanka) PLC', sector: 'Retail', shareType: 'N' },
  { symbol: 'ABAN.N0000', ticker: 'ABAN',   name: 'Abans PLC', sector: 'Retail', shareType: 'N' },
  { symbol: 'TESS.N0000', ticker: 'TESS',   name: 'Tess Agro PLC', sector: 'Retail', shareType: 'N' },
  { symbol: 'TESS.X0000', ticker: 'TESS.X', name: 'Tess Agro PLC (Non-Voting)', sector: 'Retail', shareType: 'X' },

  // ── Motor & Transport ───────────────────────────────────────────────────
  { symbol: 'DIMO.N0000', ticker: 'DIMO',   name: 'Diesel & Motor Engineering PLC', sector: 'Motor', shareType: 'N' },
  { symbol: 'UML.N0000',  ticker: 'UML',    name: 'United Motors Lanka PLC', sector: 'Motor', shareType: 'N' },

  // ── IT & Technology ─────────────────────────────────────────────────────
  { symbol: 'ECLK.N0000', ticker: 'ECLK',   name: 'eChannelling PLC', sector: 'IT', shareType: 'N' },

  // ── Logistics ───────────────────────────────────────────────────────────
  { symbol: 'EXPO.N0000', ticker: 'EXPO',   name: 'Expolanka Holdings PLC', sector: 'Logistics', shareType: 'N' },
]

/**
 * Builds the complete list of analyzable securities by combining:
 * 1. Base seed companies (10-year financials)
 * 2. Decade at a Glance financial records from DECADE_FINANCIALS
 * 3. Master CSE directory (including .X0000 Non-Voting shares)
 * 4. Dynamic live trades from the CSE API
 */
export function buildAnalyzableSecurities(seedCompanies = [], liveTrades = []) {
  // Map of seed companies by base ticker
  const seedByTicker = new Map()
  seedCompanies.forEach(c => {
    const base = c.ticker.split('.')[0]
    seedByTicker.set(base, c)
  })

  // Build price map from live trades / share prices
  const priceMap = new Map()
  if (liveTrades && liveTrades.length) {
    liveTrades.forEach(t => {
      const sym = t.symbol || t.stockSymbol || ''
      if (sym) {
        priceMap.set(sym, {
          price:     parseFloat(t.lastTradedPrice || t.price || t.closingPrice || 0),
          change:    parseFloat(t.change || 0),
          changePct: parseFloat(t.percentageChange || t.changePercentage || 0),
          volume:    parseInt(t.sharevolume || t.volume || 0, 10),
          name:      t.name || t.companyName || t.stockName,
          sector:    t.sector || t.industry,
        })
      }
    })
  }

  const results = []
  const seen = new Set()

  // 1. Process seed companies (Voting N shares)
  seedCompanies.forEach(c => {
    seen.add(c.symbol)
    const live = priceMap.get(c.symbol) || {}
    results.push({
      ...c,
      price: live.price || c.price,
      shareType: c.symbol.includes('.X') ? 'X' : 'N',
      shareClass: c.symbol.includes('.X') ? 'Non-Voting' : 'Voting',
      hasFullHistory: (c.financials || []).length >= 10,
      hasLive: !!live.price,
    })
  })

  // 2. Process master list, linking Decade at a Glance financials and X shares
  CSE_ALL_COMPANIES.forEach(m => {
    if (seen.has(m.symbol)) return
    seen.add(m.symbol)

    const baseTicker = m.ticker.split('.')[0]
    const parentSeed = seedByTicker.get(baseTicker)
    const decadeData = DECADE_FINANCIALS[baseTicker]
    const finSource  = parentSeed || decadeData

    const isX = m.shareType === 'X' || m.symbol.includes('.X') || m.ticker.endsWith('.X')
    const live = priceMap.get(m.symbol) || {}

    if (finSource && isX) {
      // Non-Voting (X) share inherits parent entity's 10-year financials and dividend rights
      const xDiscount = 0.82
      const basePrice = finSource.price || 50
      const xPrice = live.price || Math.round((basePrice * xDiscount) * 10) / 10
      const lastFin = finSource.financials?.slice(-1)[0]
      const dps = lastFin?.dividend || (basePrice * (finSource.divYield || 0)) / 100
      const eps = finSource.eps || lastFin?.eps

      results.push({
        ...m,
        financials: finSource.financials || [],
        description: finSource.description || `${m.name} non-voting ordinary shares.`,
        ownerGroup: finSource.ownerGroup || 'CSE Listed',
        price: xPrice,
        pe: eps > 0 && xPrice > 0 ? +(xPrice / eps).toFixed(1) : (finSource.pe ? +(finSource.pe * xDiscount).toFixed(1) : null),
        eps: eps,
        divYield: xPrice > 0 && dps > 0 ? +((dps / xPrice) * 100).toFixed(1) : (finSource.divYield ? +(finSource.divYield / xDiscount).toFixed(1) : 0),
        de: finSource.de,
        icr: finSource.icr,
        shareType: 'X',
        shareClass: 'Non-Voting',
        hasFullHistory: (finSource.financials || []).length >= 10,
        hasLive: !!live.price,
        parentTicker: baseTicker,
      })
    } else if (finSource) {
      // Voting (N) share with Decade at a Glance / Seed financials
      const lastFin = finSource.financials?.slice(-1)[0]
      const price = live.price || finSource.price || 50
      const eps = finSource.eps || lastFin?.eps
      const dps = lastFin?.dividend || (price * (finSource.divYield || 0)) / 100

      results.push({
        ...m,
        financials: finSource.financials || [],
        description: finSource.description || `${m.name} listed on the Colombo Stock Exchange.`,
        ownerGroup: finSource.ownerGroup || 'CSE Listed',
        price: price,
        pe: eps > 0 && price > 0 ? +(price / eps).toFixed(1) : finSource.pe,
        eps: eps,
        divYield: price > 0 && dps > 0 ? +((dps / price) * 100).toFixed(1) : finSource.divYield,
        de: finSource.de,
        icr: finSource.icr,
        shareType: 'N',
        shareClass: 'Voting',
        hasFullHistory: (finSource.financials || []).length >= 10,
        hasLive: !!live.price,
      })
    } else {
      // Listed company with live quote
      results.push({
        symbol: m.symbol,
        ticker: m.ticker,
        name: live.name || m.name,
        sector: m.sector || live.sector || 'Other',
        ownerGroup: 'CSE Listed',
        price: live.price || 0,
        pe: null,
        eps: null,
        divYield: 0,
        de: null,
        icr: null,
        financials: [],
        shareType: isX ? 'X' : 'N',
        shareClass: isX ? 'Non-Voting' : 'Voting',
        hasFullHistory: false,
        hasLive: !!live.price,
      })
    }
  })

  // 3. Dynamically append any additional securities from the live feed
  if (liveTrades && liveTrades.length) {
    liveTrades.forEach(t => {
      const sym = t.symbol || t.stockSymbol || ''
      if (!sym || seen.has(sym)) return
      seen.add(sym)

      const isX = sym.includes('.X')
      const baseTicker = sym.split('.')[0]
      const parentSeed = seedByTicker.get(baseTicker) || DECADE_FINANCIALS[baseTicker]
      const price = parseFloat(t.lastTradedPrice || t.price || t.closingPrice || 0)

      if (parentSeed && isX) {
        results.push({
          ...parentSeed,
          symbol: sym,
          ticker: `${baseTicker}.X`,
          name: t.name || t.companyName || `${parentSeed.name || baseTicker} (Non-Voting)`,
          price: price > 0 ? price : Math.round((parentSeed.price || 50) * 0.82),
          shareType: 'X',
          shareClass: 'Non-Voting',
          hasFullHistory: (parentSeed.financials || []).length >= 10,
          hasLive: price > 0,
          parentTicker: baseTicker,
        })
      } else if (parentSeed) {
        results.push({
          ...parentSeed,
          symbol: sym,
          ticker: baseTicker,
          name: t.name || t.companyName || parentSeed.name || baseTicker,
          price: price > 0 ? price : (parentSeed.price || 50),
          shareType: 'N',
          shareClass: 'Voting',
          hasFullHistory: (parentSeed.financials || []).length >= 10,
          hasLive: price > 0,
        })
      } else {
        results.push({
          symbol: sym,
          ticker: isX ? `${baseTicker}.X` : baseTicker,
          name: t.name || t.companyName || t.stockName || sym,
          sector: t.sector || t.industry || 'Listed',
          price: price,
          change: parseFloat(t.change || 0),
          changePct: parseFloat(t.percentageChange || 0),
          volume: parseInt(t.volume || 0, 10),
          pe: null,
          eps: null,
          divYield: 0,
          financials: [],
          shareType: isX ? 'X' : 'N',
          shareClass: isX ? 'Non-Voting' : 'Voting',
          hasFullHistory: false,
          hasLive: price > 0,
        })
      }
    })
  }

  const livePrices = livePriceMap(liveTrades)
  return results.map(r => ({ ...r, dataIssue: getDataIssue(r.symbol, livePrices) }))
}
