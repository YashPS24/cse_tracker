import { SEED_COMPANIES } from './seedCompanies.js'
import { DECADE_FINANCIALS } from './decadeFinancials.js'

/**
 * Data-quality flags for the built-in company figures.
 *
 * The lists below come from checking every security against the CSE on 28 Dec 2026. Flagged companies are kept
 * out of the Market Analysis ranking, because mixing wrong or outdated figures with real prices gives
 * meaningless yields and P/E ratios. A company without a flag passed a rough price check only: its
 * financials have not been verified against annual reports.
 *
 * To clear a flag, correct the company's figures and its built-in `price` (price flags then clear by
 * themselves), or fix the symbol/name and remove it from the list here.
 */
export const DATA_CHECKED_ON = '28 Dec 2026'

// A built-in price this many times above or below the real one means the per-share figures can't be trusted
const MAX_PRICE_RATIO = 2

// The CSE has no security with this symbol
const NOT_FOUND = new Set([
  'SAMP.X0000', 'DFCC.X0000', 'UBNK.N0000', 'RICH.X0000', 'SOFT.N0000', 'RENU.X0000',
  'CINV.X0000', 'BRWN.X0000', 'ACL.X0000', 'DIPD.X0000', 'GLAS.X0000', 'ALUM.X0000',
  'LAL.N0000', 'LAL.X0000', 'PARQ.X0000', 'BPL.N0000', 'SIER.N0000', 'KFOO.N0000',
  'LFIN.X0000', 'HNB.A0000', 'AMSL.X0000', 'AHUN.X0000', 'AHOT.N0000', 'EDEN.X0000',
  'SERV.X0000', 'KVAL.X0000', 'ELP.N0000', 'KOTG.N0000', 'RES.N0000', 'ECLK.N0000',
])

// The symbol is real but belongs to another company
const WRONG_COMPANY = {
  'RENU.N0000': "Renuka City Hotels PLC",
  'COCR.N0000': "Commercial Credit And Finance PLC",
  'SFL.N0000': "Sinhaputhra Finance PLC",
  'RHTL.N0000': "The Fortress Resorts PLC",
  'SERV.N0000': "The Kingsbury PLC",
  'KGAL.N0000': "Kegalle Plantations PLC",
  'AGAL.N0000': "Agalawatte Plantations PLC",
}

// Listed, but the CSE gives no current price to check against
const NO_PRICE = new Set([
  'EXPO.N0000', 'BLUE.N0000', 'BLUE.X0000', 'NEST.N0000',
])

// Ticker → the built-in price that failed the check
const PRICE_MISMATCH = {
  JKH: 188, DIAL: 14.8, CTC: 880, MELS: 82, DIST: 18.5, NTB: 125,
  PABC: 24.2, ABL: 2.6, HAYL: 102.5, SUN: 62, HHL: 82, GLAS: 28.5,
  PARQ: 26, KCAB: 285, CARS: 310, BFL: 168, GRAN: 182, LFIN: 68,
  CDB: 210, ALLI: 108, CHL: 145, NAMU: 380, AEL: 26, VLL: 8.2,
  PAP: 3.8, ABAN: 172, DIMO: 580, UML: 78,
}

const seedPrice = new Map(SEED_COMPANIES.map(c => [c.ticker.split('.')[0], c.price]))

/** Symbol → live price, for getDataIssue */
export function livePriceMap(liveTrades = []) {
  return new Map((liveTrades || []).map(t => [t.symbol || t.stockSymbol, parseFloat(t.lastTradedPrice || t.price || t.closingPrice || 0)]))
}

/**
 * Returns null, or { type, label, detail } when a company's built-in figures shouldn't be trusted.
 * Voting (N) and non-voting (X) shares use the same financials, so both are judged by the voting share's price.
 */
export function getDataIssue(symbol, livePrices = new Map()) {
  if (!symbol) return null
  const base = symbol.split('.')[0]

  if (NOT_FOUND.has(symbol)) {
    return { type: 'notFound', label: 'Unknown symbol', detail: `The CSE has no security with the symbol ${symbol}.` }
  }
  if (WRONG_COMPANY[symbol]) {
    return { type: 'wrongCompany', label: 'Wrong company', detail: `On the CSE, ${symbol} is ${WRONG_COMPANY[symbol]}, so the name and figures here don't belong to it.` }
  }

  const builtIn = seedPrice.get(base) ?? DECADE_FINANCIALS[base]?.price
  if (!(builtIn > 0)) return null
  const live = livePrices.get(`${base}.N0000`)
  if (live > 0) {
    const ratio = live > builtIn ? live / builtIn : builtIn / live
    return ratio > MAX_PRICE_RATIO
      ? { type: 'price', label: 'Outdated figures', detail: `The built-in price for ${base} (LKR ${builtIn}) is ${ratio.toFixed(1)}× ${live > builtIn ? 'below' : 'above'} the real price (LKR ${live.toFixed(2)}). The per-share figures are probably outdated, for example from before a share split.` }
      : null
  }
  if (NO_PRICE.has(symbol)) {
    return { type: 'noPrice', label: 'No current price', detail: `The CSE gave no current price for ${symbol}. It may be suspended or no longer trading.` }
  }
  if (PRICE_MISMATCH[base] === builtIn) {
    return { type: 'price', label: 'Outdated figures', detail: `When checked on ${DATA_CHECKED_ON}, the built-in price for ${base} (LKR ${builtIn}) was more than ${MAX_PRICE_RATIO}× away from the real price. The per-share figures are probably outdated.` }
  }
  return null
}
