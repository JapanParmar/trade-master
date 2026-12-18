/**
 * Yahoo Finance free WebSocket (wss://streamer.finance.yahoo.com) + REST v8 chart
 * integration helpers for live NSE Money Flow visualization.
 */

import type { SectorFlowItem, StockFlowItem } from "@/lib/moneyFlowTypes";

export interface NseUniverseEntry {
    /** Yahoo Finance symbol with .NS suffix (e.g. "HDFCBANK.NS") */
    yahooSymbol: string;
    /** Clean NSE ticker shown on chart (e.g. "HDFCBANK") */
    symbol: string;
    sectorId: string;
    sectorName: string;
    /** True when listed in NSE F&O segment (defaults to true) */
    isFnO?: boolean;
}

export interface YahooQuoteSnapshot {
    yahooSymbol: string;
    symbol: string;
    /** Live company name returned by Yahoo Finance `meta.longName` / `meta.shortName` */
    name?: string;
    sectorId: string;
    sectorName: string;
    isFnO?: boolean;
    price: number;
    previousClose: number;
    change: number;
    changePercent: number;
    dayVolume: number;
    avgVolume20d: number;
    /** Optional intraday OHLC & prior-session extremes for price structure detection */
    open?: number;
    high?: number;
    low?: number;
    prevHigh?: number;
    prevLow?: number;
    /** 20-session swing bounds & moving average computed from 1mo daily bars */
    high20d?: number;
    low20d?: number;
    sma20?: number;
    /** Live buy/sell turnover accumulated from WebSocket tick deltas (₹ Crores) */
    liveBuyCr: number;
    liveSellCr: number;
    lastUpdatedMs: number;
}

export interface NiftyBenchmarkSnapshot {
    symbol: string;
    price: number;
    previousClose: number;
    change: number;
    changePercent: number;
    lastUpdatedMs: number;
}

export interface DecodedYahooPricing {
    id?: string;
    price?: number;
    time?: number;
    changePercent?: number;
    dayVolume?: number;
    change?: number;
    previousClose?: number;
    lastSize?: number;
}

/**
 * Representative liquid NSE equities grouped across the 23 sectors.
 * Covers major Nifty / Midcap names including all reference stocks.
 */
export const NSE_FLOW_UNIVERSE: NseUniverseEntry[] = [
    // Bank (10)
    { yahooSymbol: "HDFCBANK.NS", symbol: "HDFCBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "ICICIBANK.NS", symbol: "ICICIBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "AXISBANK.NS", symbol: "AXISBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "KOTAKBANK.NS", symbol: "KOTAKBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "INDUSINDBK.NS", symbol: "INDUSINDBK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "FEDERALBNK.NS", symbol: "FEDERALBNK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "IDFCFIRSTB.NS", symbol: "IDFCFIRSTB", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "BANDHANBNK.NS", symbol: "BANDHANBNK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "AUBANK.NS", symbol: "AUBANK", sectorId: "bank", sectorName: "Bank" },
    { yahooSymbol: "RBLBANK.NS", symbol: "RBLBANK", sectorId: "bank", sectorName: "Bank" },

    // Pharma (13)
    { yahooSymbol: "DIVISLAB.NS", symbol: "DIVISLAB", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "SUNPHARMA.NS", symbol: "SUNPHARMA", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "LAURUSLABS.NS", symbol: "LAURUSLABS", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "SAILIFE.NS", symbol: "SAILIFE", sectorId: "pharma", sectorName: "Pharma", isFnO: false },
    { yahooSymbol: "CIPLA.NS", symbol: "CIPLA", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "DRREDDY.NS", symbol: "DRREDDY", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "LUPIN.NS", symbol: "LUPIN", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "AUROPHARMA.NS", symbol: "AUROPHARMA", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "TORNTPHARM.NS", symbol: "TORNTPHARM", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "BIOCON.NS", symbol: "BIOCON", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "ALKEM.NS", symbol: "ALKEM", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "GLENMARK.NS", symbol: "GLENMARK", sectorId: "pharma", sectorName: "Pharma" },
    { yahooSymbol: "ZYDUSLIFE.NS", symbol: "ZYDUSLIFE", sectorId: "pharma", sectorName: "Pharma" },

    // PSU Bank (7)
    { yahooSymbol: "SBIN.NS", symbol: "SBIN", sectorId: "psu-bank", sectorName: "PSU Bank" },
    { yahooSymbol: "BANKBARODA.NS", symbol: "BANKBARODA", sectorId: "psu-bank", sectorName: "PSU Bank" },
    { yahooSymbol: "PNB.NS", symbol: "PNB", sectorId: "psu-bank", sectorName: "PSU Bank" },
    { yahooSymbol: "CANBK.NS", symbol: "CANBK", sectorId: "psu-bank", sectorName: "PSU Bank" },
    { yahooSymbol: "UNIONBANK.NS", symbol: "UNIONBANK", sectorId: "psu-bank", sectorName: "PSU Bank" },
    { yahooSymbol: "BANKINDIA.NS", symbol: "BANKINDIA", sectorId: "psu-bank", sectorName: "PSU Bank" },
    { yahooSymbol: "INDIANB.NS", symbol: "INDIANB", sectorId: "psu-bank", sectorName: "PSU Bank" },

    // Auto (13)
    { yahooSymbol: "MARUTI.NS", symbol: "MARUTI", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "M&M.NS", symbol: "M&M", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "TMPV.NS", symbol: "TMPV", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "BAJAJ-AUTO.NS", symbol: "BAJAJ-AUTO", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "EICHERMOT.NS", symbol: "EICHERMOT", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "TVSMOTOR.NS", symbol: "TVSMOTOR", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "HEROMOTOCO.NS", symbol: "HEROMOTOCO", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "ASHOKLEY.NS", symbol: "ASHOKLEY", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "BHARATFORG.NS", symbol: "BHARATFORG", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "MOTHERSON.NS", symbol: "MOTHERSON", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "EXIDEIND.NS", symbol: "EXIDEIND", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "BALKRISIND.NS", symbol: "BALKRISIND", sectorId: "auto", sectorName: "Auto" },
    { yahooSymbol: "SONACOMS.NS", symbol: "SONACOMS", sectorId: "auto", sectorName: "Auto" },

    // Infra (8)
    { yahooSymbol: "LT.NS", symbol: "LT", sectorId: "infra", sectorName: "Infra" },
    { yahooSymbol: "ADANIENT.NS", symbol: "ADANIENT", sectorId: "infra", sectorName: "Infra" },
    { yahooSymbol: "ADANIPORTS.NS", symbol: "ADANIPORTS", sectorId: "infra", sectorName: "Infra" },
    { yahooSymbol: "RVNL.NS", symbol: "RVNL", sectorId: "infra", sectorName: "Infra" },
    { yahooSymbol: "GMRAIRPORT.NS", symbol: "GMRAIRPORT", sectorId: "infra", sectorName: "Infra" },
    { yahooSymbol: "IRB.NS", symbol: "IRB", sectorId: "infra", sectorName: "Infra" },
    { yahooSymbol: "NBCC.NS", symbol: "NBCC", sectorId: "infra", sectorName: "Infra" },
    { yahooSymbol: "NCC.NS", symbol: "NCC", sectorId: "infra", sectorName: "Infra" },

    // Consumer (10)
    { yahooSymbol: "TITAN.NS", symbol: "TITAN", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "TRENT.NS", symbol: "TRENT", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "DMART.NS", symbol: "DMART", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "HAVELLS.NS", symbol: "HAVELLS", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "DIXON.NS", symbol: "DIXON", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "VOLTAS.NS", symbol: "VOLTAS", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "CROMPTON.NS", symbol: "CROMPTON", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "PAGEIND.NS", symbol: "PAGEIND", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "KALYANKJIL.NS", symbol: "KALYANKJIL", sectorId: "consumer", sectorName: "Consumer" },
    { yahooSymbol: "JUBLFOOD.NS", symbol: "JUBLFOOD", sectorId: "consumer", sectorName: "Consumer" },

    // Defence (7)
    { yahooSymbol: "DATAPATTNS.NS", symbol: "DATAPATTNS", sectorId: "defence", sectorName: "Defence", isFnO: false },
    { yahooSymbol: "HAL.NS", symbol: "HAL", sectorId: "defence", sectorName: "Defence" },
    { yahooSymbol: "BEL.NS", symbol: "BEL", sectorId: "defence", sectorName: "Defence" },
    { yahooSymbol: "MAZDOCK.NS", symbol: "MAZDOCK", sectorId: "defence", sectorName: "Defence" },
    { yahooSymbol: "BDL.NS", symbol: "BDL", sectorId: "defence", sectorName: "Defence" },
    { yahooSymbol: "COCHINSHIP.NS", symbol: "COCHINSHIP", sectorId: "defence", sectorName: "Defence", isFnO: false },
    { yahooSymbol: "SOLARINDS.NS", symbol: "SOLARINDS", sectorId: "defence", sectorName: "Defence" },

    // NBFC (13)
    { yahooSymbol: "BAJFINANCE.NS", symbol: "BAJFINANCE", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "JIOFIN.NS", symbol: "JIOFIN", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "BAJAJFINSV.NS", symbol: "BAJAJFINSV", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "PFC.NS", symbol: "PFC", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "RECLTD.NS", symbol: "RECLTD", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "CHOLAFIN.NS", symbol: "CHOLAFIN", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "SHRIRAMFIN.NS", symbol: "SHRIRAMFIN", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "MUTHOOTFIN.NS", symbol: "MUTHOOTFIN", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "LICHSGFIN.NS", symbol: "LICHSGFIN", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "SBICARD.NS", symbol: "SBICARD", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "MANAPPURAM.NS", symbol: "MANAPPURAM", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "ABCAPITAL.NS", symbol: "ABCAPITAL", sectorId: "nbfc", sectorName: "NBFC" },
    { yahooSymbol: "IRFC.NS", symbol: "IRFC", sectorId: "nbfc", sectorName: "NBFC" },

    // Oil & gas (10)
    { yahooSymbol: "RELIANCE.NS", symbol: "RELIANCE", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "ONGC.NS", symbol: "ONGC", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "BPCL.NS", symbol: "BPCL", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "IOC.NS", symbol: "IOC", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "GAIL.NS", symbol: "GAIL", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "PETRONET.NS", symbol: "PETRONET", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "IGL.NS", symbol: "IGL", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "MGL.NS", symbol: "MGL", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "OIL.NS", symbol: "OIL", sectorId: "oil-gas", sectorName: "Oil & gas" },
    { yahooSymbol: "HINDPETRO.NS", symbol: "HINDPETRO", sectorId: "oil-gas", sectorName: "Oil & gas" },

    // Cap mkts (8)
    { yahooSymbol: "BSE.NS", symbol: "BSE", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "CDSL.NS", symbol: "CDSL", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "MCX.NS", symbol: "MCX", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "ANGELONE.NS", symbol: "ANGELONE", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "KFINTECH.NS", symbol: "KFINTECH", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "MOTILALOFS.NS", symbol: "MOTILALOFS", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "CAMS.NS", symbol: "CAMS", sectorId: "cap-mkts", sectorName: "Cap mkts" },
    { yahooSymbol: "360ONE.NS", symbol: "360ONE", sectorId: "cap-mkts", sectorName: "Cap mkts" },

    // Power (10)
    { yahooSymbol: "NTPC.NS", symbol: "NTPC", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "POWERGRID.NS", symbol: "POWERGRID", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "TATAPOWER.NS", symbol: "TATAPOWER", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "ADANIPOWER.NS", symbol: "ADANIPOWER", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "NHPC.NS", symbol: "NHPC", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "IEX.NS", symbol: "IEX", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "SJVN.NS", symbol: "SJVN", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "TORNTPOWER.NS", symbol: "TORNTPOWER", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "JSWENERGY.NS", symbol: "JSWENERGY", sectorId: "power", sectorName: "Power" },
    { yahooSymbol: "SUZLON.NS", symbol: "SUZLON", sectorId: "power", sectorName: "Power" },

    // Realty (7)
    { yahooSymbol: "DLF.NS", symbol: "DLF", sectorId: "realty", sectorName: "Realty" },
    { yahooSymbol: "GODREJPROP.NS", symbol: "GODREJPROP", sectorId: "realty", sectorName: "Realty" },
    { yahooSymbol: "OBEROIRLTY.NS", symbol: "OBEROIRLTY", sectorId: "realty", sectorName: "Realty" },
    { yahooSymbol: "LODHA.NS", symbol: "LODHA", sectorId: "realty", sectorName: "Realty" },
    { yahooSymbol: "PRESTIGE.NS", symbol: "PRESTIGE", sectorId: "realty", sectorName: "Realty" },
    { yahooSymbol: "PHOENIXLTD.NS", symbol: "PHOENIXLTD", sectorId: "realty", sectorName: "Realty" },
    { yahooSymbol: "BRIGADE.NS", symbol: "BRIGADE", sectorId: "realty", sectorName: "Realty" },

    // Chem (9)
    { yahooSymbol: "PIDILITIND.NS", symbol: "PIDILITIND", sectorId: "chem", sectorName: "Chem" },
    { yahooSymbol: "SRF.NS", symbol: "SRF", sectorId: "chem", sectorName: "Chem" },
    { yahooSymbol: "PIIND.NS", symbol: "PIIND", sectorId: "chem", sectorName: "Chem" },
    { yahooSymbol: "UPL.NS", symbol: "UPL", sectorId: "chem", sectorName: "Chem" },
    { yahooSymbol: "DEEPAKNTR.NS", symbol: "DEEPAKNTR", sectorId: "chem", sectorName: "Chem", isFnO: false },
    { yahooSymbol: "NAVINFLUOR.NS", symbol: "NAVINFLUOR", sectorId: "chem", sectorName: "Chem" },
    { yahooSymbol: "AARTIIND.NS", symbol: "AARTIIND", sectorId: "chem", sectorName: "Chem" },
    { yahooSymbol: "TATACHEM.NS", symbol: "TATACHEM", sectorId: "chem", sectorName: "Chem" },
    { yahooSymbol: "CHAMBLFERT.NS", symbol: "CHAMBLFERT", sectorId: "chem", sectorName: "Chem" },

    // FMCG (11)
    { yahooSymbol: "ITC.NS", symbol: "ITC", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "HINDUNILVR.NS", symbol: "HINDUNILVR", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "NESTLEIND.NS", symbol: "NESTLEIND", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "BRITANNIA.NS", symbol: "BRITANNIA", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "TATACONSUM.NS", symbol: "TATACONSUM", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "VBL.NS", symbol: "VBL", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "MARICO.NS", symbol: "MARICO", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "DABUR.NS", symbol: "DABUR", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "GODREJCP.NS", symbol: "GODREJCP", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "COLPAL.NS", symbol: "COLPAL", sectorId: "fmcg", sectorName: "FMCG" },
    { yahooSymbol: "UNITDSPR.NS", symbol: "UNITDSPR", sectorId: "fmcg", sectorName: "FMCG" },

    // Insurance (6)
    { yahooSymbol: "SBILIFE.NS", symbol: "SBILIFE", sectorId: "insurance", sectorName: "Insurance" },
    { yahooSymbol: "HDFCLIFE.NS", symbol: "HDFCLIFE", sectorId: "insurance", sectorName: "Insurance" },
    { yahooSymbol: "ICICIPRULI.NS", symbol: "ICICIPRULI", sectorId: "insurance", sectorName: "Insurance" },
    { yahooSymbol: "LICI.NS", symbol: "LICI", sectorId: "insurance", sectorName: "Insurance" },
    { yahooSymbol: "ICICIGI.NS", symbol: "ICICIGI", sectorId: "insurance", sectorName: "Insurance" },
    { yahooSymbol: "MFSL.NS", symbol: "MFSL", sectorId: "insurance", sectorName: "Insurance" },

    // New-age (6)
    { yahooSymbol: "ETERNAL.NS", symbol: "ETERNAL", sectorId: "new-age", sectorName: "New-age" },
    { yahooSymbol: "PAYTM.NS", symbol: "PAYTM", sectorId: "new-age", sectorName: "New-age" },
    { yahooSymbol: "NAUKRI.NS", symbol: "NAUKRI", sectorId: "new-age", sectorName: "New-age" },
    { yahooSymbol: "POLICYBZR.NS", symbol: "POLICYBZR", sectorId: "new-age", sectorName: "New-age" },
    { yahooSymbol: "NYKAA.NS", symbol: "NYKAA", sectorId: "new-age", sectorName: "New-age" },
    { yahooSymbol: "SWIGGY.NS", symbol: "SWIGGY", sectorId: "new-age", sectorName: "New-age" },

    // Others (6)
    { yahooSymbol: "INDIGO.NS", symbol: "INDIGO", sectorId: "others", sectorName: "Others" },
    { yahooSymbol: "APOLLOHOSP.NS", symbol: "APOLLOHOSP", sectorId: "others", sectorName: "Others" },
    { yahooSymbol: "ASIANPAINT.NS", symbol: "ASIANPAINT", sectorId: "others", sectorName: "Others" },
    { yahooSymbol: "IRCTC.NS", symbol: "IRCTC", sectorId: "others", sectorName: "Others" },
    { yahooSymbol: "MAXHEALTH.NS", symbol: "MAXHEALTH", sectorId: "others", sectorName: "Others" },
    { yahooSymbol: "FORTIS.NS", symbol: "FORTIS", sectorId: "others", sectorName: "Others" },

    // Logistics (3)
    { yahooSymbol: "DELHIVERY.NS", symbol: "DELHIVERY", sectorId: "logistics", sectorName: "Logistics" },
    { yahooSymbol: "CONCOR.NS", symbol: "CONCOR", sectorId: "logistics", sectorName: "Logistics" },
    { yahooSymbol: "BLUEDART.NS", symbol: "BLUEDART", sectorId: "logistics", sectorName: "Logistics", isFnO: false },

    // Metal (10)
    { yahooSymbol: "TATASTEEL.NS", symbol: "TATASTEEL", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "JSWSTEEL.NS", symbol: "JSWSTEEL", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "COALINDIA.NS", symbol: "COALINDIA", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "HINDALCO.NS", symbol: "HINDALCO", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "VEDL.NS", symbol: "VEDL", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "NMDC.NS", symbol: "NMDC", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "HINDZINC.NS", symbol: "HINDZINC", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "NATIONALUM.NS", symbol: "NATIONALUM", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "SAIL.NS", symbol: "SAIL", sectorId: "metal", sectorName: "Metal" },
    { yahooSymbol: "JINDALSTEL.NS", symbol: "JINDALSTEL", sectorId: "metal", sectorName: "Metal" },

    // Telecom (4)
    { yahooSymbol: "BHARTIARTL.NS", symbol: "BHARTIARTL", sectorId: "telecom", sectorName: "Telecom" },
    { yahooSymbol: "INDUSTOWER.NS", symbol: "INDUSTOWER", sectorId: "telecom", sectorName: "Telecom" },
    { yahooSymbol: "IDEA.NS", symbol: "IDEA", sectorId: "telecom", sectorName: "Telecom" },
    { yahooSymbol: "TATACOMM.NS", symbol: "TATACOMM", sectorId: "telecom", sectorName: "Telecom", isFnO: false },

    // Cement (7)
    { yahooSymbol: "ULTRACEMCO.NS", symbol: "ULTRACEMCO", sectorId: "cement", sectorName: "Cement" },
    { yahooSymbol: "GRASIM.NS", symbol: "GRASIM", sectorId: "cement", sectorName: "Cement" },
    { yahooSymbol: "AMBUJACEM.NS", symbol: "AMBUJACEM", sectorId: "cement", sectorName: "Cement" },
    { yahooSymbol: "SHREECEM.NS", symbol: "SHREECEM", sectorId: "cement", sectorName: "Cement" },
    { yahooSymbol: "ACC.NS", symbol: "ACC", sectorId: "cement", sectorName: "Cement" },
    { yahooSymbol: "DALBHARAT.NS", symbol: "DALBHARAT", sectorId: "cement", sectorName: "Cement" },
    { yahooSymbol: "JKCEMENT.NS", symbol: "JKCEMENT", sectorId: "cement", sectorName: "Cement" },

    // IT (12)
    { yahooSymbol: "INFY.NS", symbol: "INFY", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "HCLTECH.NS", symbol: "HCLTECH", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "TCS.NS", symbol: "TCS", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "WIPRO.NS", symbol: "WIPRO", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "TECHM.NS", symbol: "TECHM", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "LTM.NS", symbol: "LTM", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "PERSISTENT.NS", symbol: "PERSISTENT", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "COFORGE.NS", symbol: "COFORGE", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "MPHASIS.NS", symbol: "MPHASIS", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "KPITTECH.NS", symbol: "KPITTECH", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "TATAELXSI.NS", symbol: "TATAELXSI", sectorId: "it", sectorName: "IT" },
    { yahooSymbol: "OFSS.NS", symbol: "OFSS", sectorId: "it", sectorName: "IT" },

    // Cap goods (11)
    { yahooSymbol: "FINCABLES.NS", symbol: "FINCABLES", sectorId: "cap-goods", sectorName: "Cap goods", isFnO: false },
    { yahooSymbol: "TDPOWERSYS.NS", symbol: "TDPOWERSYS", sectorId: "cap-goods", sectorName: "Cap goods", isFnO: false },
    { yahooSymbol: "SIEMENS.NS", symbol: "SIEMENS", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "ABB.NS", symbol: "ABB", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "CGPOWER.NS", symbol: "CGPOWER", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "BHEL.NS", symbol: "BHEL", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "CUMMINSIND.NS", symbol: "CUMMINSIND", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "THERMAX.NS", symbol: "THERMAX", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "POLYCAB.NS", symbol: "POLYCAB", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "KEI.NS", symbol: "KEI", sectorId: "cap-goods", sectorName: "Cap goods" },
    { yahooSymbol: "SUPREMEIND.NS", symbol: "SUPREMEIND", sectorId: "cap-goods", sectorName: "Cap goods" },
];

export const NSE_UNIVERSE_BY_YAHOO = new Map<string, NseUniverseEntry>(
    NSE_FLOW_UNIVERSE.map((entry) => [entry.yahooSymbol, entry])
);

/* -------------------------------------------------------------------------- */
/*                    Zero-Dependency Yahoo Protobuf Decoder                  */
/* -------------------------------------------------------------------------- */

function decodeBase64ToBytes(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function readVarintNumber(
    bytes: Uint8Array,
    offset: number
): { value: number; nextOffset: number } {
    let result = 0;
    let multiplier = 1;
    let pos = offset;

    while (pos < bytes.length) {
        const byte = bytes[pos++];
        result += (byte & 0x7f) * multiplier;
        if ((byte & 0x80) === 0) break;
        multiplier *= 128;
    }

    return { value: result, nextOffset: pos };
}

function decodeZigZag(n: number): number {
    return n % 2 === 0 ? n / 2 : -((n + 1) / 2);
}

/**
 * Extracts the base64 protobuf payload from a Yahoo Finance WebSocket frame.
 * `wss://streamer.finance.yahoo.com` normally sends a raw base64 string directly,
 * though some proxies/wrappers send JSON `{ "message": "<base64>" }`.
 */
export function extractYahooWsPayload(rawData: unknown): string | null {
    if (typeof rawData !== "string") return null;
    const trimmed = rawData.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith("{")) {
        try {
            const parsed = JSON.parse(trimmed) as { message?: unknown };
            return typeof parsed.message === "string" ? parsed.message : null;
        } catch {
            return null;
        }
    }

    return trimmed;
}

/**
 * Decodes a base64-encoded `quotefeeder.PricingData` message emitted by
 * `wss://streamer.finance.yahoo.com`.
 */
export function decodeYahooPricingData(
    base64Payload: string
): DecodedYahooPricing | null {
    try {
        const bytes = decodeBase64ToBytes(base64Payload);
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const textDecoder = new TextDecoder();
        const out: DecodedYahooPricing = {};

        let pos = 0;
        while (pos < bytes.length) {
            const tagRes = readVarintNumber(bytes, pos);
            pos = tagRes.nextOffset;

            const fieldNumber = Math.floor(tagRes.value / 8);
            const wireType = tagRes.value % 8;

            if (wireType === 0) {
                // Varint / sint64
                const valRes = readVarintNumber(bytes, pos);
                pos = valRes.nextOffset;
                if (fieldNumber === 3) out.time = decodeZigZag(valRes.value);
                else if (fieldNumber === 9) out.dayVolume = decodeZigZag(valRes.value);
                else if (fieldNumber === 22) out.lastSize = decodeZigZag(valRes.value);
            } else if (wireType === 1) {
                // 64-bit fixed
                pos += 8;
            } else if (wireType === 2) {
                // Length-delimited (string / bytes)
                const lenRes = readVarintNumber(bytes, pos);
                const len = lenRes.value;
                pos = lenRes.nextOffset;
                const slice = bytes.subarray(pos, pos + len);
                pos += len;
                if (fieldNumber === 1) out.id = textDecoder.decode(slice);
            } else if (wireType === 5) {
                // 32-bit float (little-endian)
                if (pos + 4 > bytes.length) break;
                const f = view.getFloat32(pos, true);
                pos += 4;
                if (fieldNumber === 2) out.price = Number(f.toFixed(2));
                else if (fieldNumber === 8) out.changePercent = Number(f.toFixed(2));
                else if (fieldNumber === 12) out.change = Number(f.toFixed(2));
                else if (fieldNumber === 16) out.previousClose = Number(f.toFixed(2));
            } else {
                // Unsupported wire type — stop safely
                break;
            }
        }

        return out.id ? out : null;
    } catch {
        return null;
    }
}

/* -------------------------------------------------------------------------- */
/*                      Quote-to-MoneyFlow Transformation                     */
/* -------------------------------------------------------------------------- */

function clamp(v: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, v));
}

/**
 * Converts live Yahoo Finance NSE quote snapshots into the exact props
 * expected by <MoneyFlowChart />.
 */
export function computeMoneyFlowFromQuotes(
    quotes: Iterable<YahooQuoteSnapshot>
): {
    sectors: SectorFlowItem[];
    stocks: StockFlowItem[];
    totalInflow: number;
    totalOutflow: number;
} {
    const sectorAgg = new Map<
        string,
        {
            id: string;
            name: string;
            inflow: number;
            outflow: number;
            rvolSum: number;
            count: number;
            surge: boolean;
        }
    >();

    // Initialize all 23 sectors so ordering stays clean even if a sector is quiet
    for (const entry of NSE_FLOW_UNIVERSE) {
        if (!sectorAgg.has(entry.sectorId)) {
            sectorAgg.set(entry.sectorId, {
                id: entry.sectorId,
                name: entry.sectorName,
                inflow: 0,
                outflow: 0,
                rvolSum: 0,
                count: 0,
                surge: false,
            });
        }
    }

    const allStocks: StockFlowItem[] = [];
    let totalInflow = 0;
    let totalOutflow = 0;

    for (const q of quotes) {
        if (!q.price || q.price <= 0) continue;

        // Session traded value in ₹ Crores
        const sessionTurnoverCr = (q.price * Math.max(0, q.dayVolume)) / 1e7;
        const rvol = q.dayVolume / Math.max(1, q.avgVolume20d);
        const intensity = clamp(rvol / 2.6, 0.18, 1.0);
        const isSurge = rvol >= 1.75 || Math.abs(q.changePercent) >= 2.25;

        // Estimate directional buy vs sell split from price change + live tick deltas
        const directionalBias = clamp(0.5 + q.changePercent / 5.5, 0.08, 0.92);
        const baseInflowCr = sessionTurnoverCr * directionalBias;
        const baseOutflowCr = sessionTurnoverCr * (1 - directionalBias);

        const stockInflowCr = baseInflowCr + q.liveBuyCr;
        const stockOutflowCr = baseOutflowCr + q.liveSellCr;
        const netCr = stockInflowCr - stockOutflowCr;

        totalInflow += stockInflowCr;
        totalOutflow += stockOutflowCr;

        allStocks.push({
            symbol: q.symbol,
            sectorId: q.sectorId,
            direction: netCr >= 0 ? "inflow" : "outflow",
            value: Math.max(1, Math.round(Math.abs(netCr))),
            surge: isSurge,
            intensity,
        });

        const sec = sectorAgg.get(q.sectorId);
        if (sec) {
            sec.inflow += stockInflowCr;
            sec.outflow += stockOutflowCr;
            sec.rvolSum += rvol;
            sec.count += 1;
            sec.surge = sec.surge || isSurge;
        }
    }

    // Sort sectors from strongest net inflow at top to strongest net outflow at bottom
    const sectors: SectorFlowItem[] = Array.from(sectorAgg.values())
        .map((s) => ({
            id: s.id,
            name: s.name,
            inflow: Math.round(s.inflow),
            outflow: Math.round(s.outflow),
            surge: s.surge,
            intensity:
                s.count > 0 ? clamp(s.rvolSum / s.count / 2.6, 0.18, 1.0) : 0.2,
        }))
        .sort((a, b) => b.inflow - b.outflow - (a.inflow - a.outflow));

    const topInflowStocks = allStocks
        .filter((s) => s.direction === "inflow")
        .sort((a, b) => b.value - a.value)
        .slice(0, 12);

    const topOutflowStocks = allStocks
        .filter((s) => s.direction === "outflow")
        .sort((a, b) => b.value - a.value)
        .slice(0, 12);

    return {
        sectors,
        stocks: [...topInflowStocks, ...topOutflowStocks],
        totalInflow: Math.round(totalInflow),
        totalOutflow: Math.round(totalOutflow),
    };
}