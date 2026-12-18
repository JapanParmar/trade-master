"use client";

import React, {
    useCallback,
    useMemo,
    useState,
    useSyncExternalStore,
} from "react";
import CustomLookupBar from "@/components/CustomLookupBar";
import Filters from "@/components/scanner/Filters";
import ScannerSkeleton from "@/components/scanner/ScannerSkeleton";
import ScannerTable, { type SortField } from "@/components/scanner/ScannerTable";
import StockCard from "@/components/scanner/StockCard";
import StockDetailModal from "@/components/scanner/StockDetailModal";
import {
    SCANNER_WEIGHTS,
    buildLiveScannerInputs,
    calculateConfluenceScore,
    type ScannerFilters,
    type ScoredScannerStock,
} from "@/lib/scannerScoring";
import { useLiveNseFeed } from "@/lib/useLiveNseFeed";

type ViewMode = "table" | "cards";

const WATCHLIST_STORAGE_KEY = "trademaster-scanner-watchlist";
const EMPTY_WATCHLIST: string[] = [];
const watchlistListeners = new Set<() => void>();
let cachedWatchlistRaw: string | null = null;
let cachedWatchlistArr: string[] = EMPTY_WATCHLIST;

function readWatchlistSnapshot(): string[] {
    if (typeof window === "undefined") return EMPTY_WATCHLIST;
    try {
        const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
        if (raw === cachedWatchlistRaw) return cachedWatchlistArr;
        cachedWatchlistRaw = raw;
        if (!raw) {
            cachedWatchlistArr = EMPTY_WATCHLIST;
            return cachedWatchlistArr;
        }
        const parsed = JSON.parse(raw);
        cachedWatchlistArr = Array.isArray(parsed)
            ? parsed.filter((item): item is string => typeof item === "string")
            : EMPTY_WATCHLIST;
        return cachedWatchlistArr;
    } catch {
        return EMPTY_WATCHLIST;
    }
}

function getServerWatchlistSnapshot(): string[] {
    return EMPTY_WATCHLIST;
}

function subscribeWatchlist(listener: () => void): () => void {
    watchlistListeners.add(listener);
    const onStorage = (e: StorageEvent) => {
        if (e.key === WATCHLIST_STORAGE_KEY) {
            listener();
        }
    };
    if (typeof window !== "undefined") {
        window.addEventListener("storage", onStorage);
    }
    return () => {
        watchlistListeners.delete(listener);
        if (typeof window !== "undefined") {
            window.removeEventListener("storage", onStorage);
        }
    };
}

function writeWatchlist(next: string[]) {
    try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(WATCHLIST_STORAGE_KEY, serialized);
        cachedWatchlistRaw = serialized;
        cachedWatchlistArr = next;
    } catch {
        // Ignore storage write errors
    }
    for (const listener of watchlistListeners) {
        listener();
    }
}

const DEFAULT_FILTERS: ScannerFilters = {
    direction: "Both",
    minScore: 65,
    sector: "ALL",
    minVolumeExpansion: 0,
    oiBuildup: "ALL",
    marketCap: "ALL",
    fnoOnly: false,
    watchlistOnly: false,
    searchQuery: "",
};

function formatIstTime(ms: number | null): string {
    if (!ms) return "Syncing...";
    return `${new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    }).format(new Date(ms))} IST`;
}

export default function HighProbabilityScanner() {
    const feed = useLiveNseFeed();
    const [viewMode, setViewMode] = useState<ViewMode>("table");
    const [filters, setFilters] = useState<ScannerFilters>(DEFAULT_FILTERS);
    const [sortField, setSortField] = useState<SortField>("confluenceScore");
    const [sortAsc, setSortAsc] = useState(false);

    const watchlistSymbols = useSyncExternalStore(
        subscribeWatchlist,
        readWatchlistSnapshot,
        getServerWatchlistSnapshot
    );
    const [selectedStockSymbol, setSelectedStockSymbol] = useState<string | null>(
        null
    );

    const watchlistSet = useMemo(
        () => new Set(watchlistSymbols),
        [watchlistSymbols]
    );

    const toggleWatchlist = useCallback((symbol: string) => {
        const current = readWatchlistSnapshot();
        const exists = current.includes(symbol);
        const next = exists
            ? current.filter((s) => s !== symbol)
            : [...current, symbol];
        writeWatchlist(next);
    }, []);

    const niftyChangePct = feed.nifty?.changePercent ?? 0;

    // Score the live NSE universe
    const allScoredStocks = useMemo<ScoredScannerStock[]>(() => {
        if (feed.quotes.length === 0) return [];
        const inputs = buildLiveScannerInputs(feed.quotes, niftyChangePct);
        return inputs
            .map((input) => calculateConfluenceScore(input))
            .sort((a, b) => b.confluenceScore - a.confluenceScore);
    }, [feed.quotes, niftyChangePct]);

    const availableSectors = useMemo(() => {
        const set = new Set(allScoredStocks.map((s) => s.sectorName));
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [allScoredStocks]);

    const filteredStocks = useMemo<ScoredScannerStock[]>(() => {
        const q = filters.searchQuery.trim().toLowerCase();

        const matched = allScoredStocks.filter((stock) => {
            if (stock.confluenceScore < filters.minScore) return false;
            if (
                filters.direction !== "Both" &&
                stock.direction !== filters.direction
            ) {
                return false;
            }
            if (filters.sector !== "ALL" && stock.sectorName !== filters.sector) {
                return false;
            }
            if (stock.volumeExpansion < filters.minVolumeExpansion) {
                return false;
            }
            if (
                filters.oiBuildup !== "ALL" &&
                stock.oiBuildup !== filters.oiBuildup
            ) {
                return false;
            }
            if (
                filters.marketCap !== "ALL" &&
                stock.marketCapTier !== filters.marketCap
            ) {
                return false;
            }
            if (filters.fnoOnly && !stock.isFnO) return false;
            if (filters.watchlistOnly && !watchlistSet.has(stock.symbol)) {
                return false;
            }
            if (
                q &&
                !stock.symbol.toLowerCase().includes(q) &&
                !stock.name.toLowerCase().includes(q) &&
                !stock.sectorName.toLowerCase().includes(q)
            ) {
                return false;
            }
            return true;
        });

        const sorted = [...matched].sort((a, b) => {
            const diff = a[sortField] - b[sortField];
            if (diff !== 0) return sortAsc ? diff : -diff;
            return b.confluenceScore - a.confluenceScore;
        });

        return sorted.map((stock, idx) => ({
            ...stock,
            rank: idx + 1,
        }));
    }, [allScoredStocks, filters, sortField, sortAsc, watchlistSet]);

    const summaryMetrics = useMemo(() => {
        const totalScanned = allScoredStocks.length;
        const setups65Plus = allScoredStocks.filter(
            (s) => s.confluenceScore >= 65
        ).length;
        const highConviction = allScoredStocks.filter(
            (s) => s.confluenceScore >= 80
        ).length;
        const longCount = filteredStocks.filter((s) => s.direction === "Long").length;
        const shortCount = filteredStocks.filter(
            (s) => s.direction === "Short"
        ).length;
        const totalFiltered = Math.max(1, longCount + shortCount);
        const longPct = Math.round((longCount / totalFiltered) * 100);

        return {
            totalScanned,
            setups65Plus,
            highConviction,
            longCount,
            shortCount,
            longPct,
        };
    }, [allScoredStocks, filteredStocks]);

    const handleSort = useCallback(
        (field: SortField) => {
            if (sortField === field) {
                setSortAsc((prev) => !prev);
            } else {
                setSortField(field);
                setSortAsc(false);
            }
        },
        [sortField]
    );

    const selectedStock = useMemo(
        () =>
            selectedStockSymbol
                ? filteredStocks.find((s) => s.symbol === selectedStockSymbol) ??
                  allScoredStocks.find((s) => s.symbol === selectedStockSymbol) ??
                  null
                : null,
        [selectedStockSymbol, filteredStocks, allScoredStocks]
    );

    const isLiveConnected = feed.quotes.length > 0;

    return (
        <div className="space-y-5">
            {/* Institutional Header + Live Controls */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between dark:border-[#222b3c] dark:bg-[#0d1118]">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                            Intraday Confluence Engine
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-bold ${
                                isLiveConnected
                                    ? feed.wsStatus === "connected"
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                                        : "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300"
                                    : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
                            }`}
                        >
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                    isLiveConnected
                                        ? feed.wsStatus === "connected"
                                            ? "bg-emerald-500 animate-pulse"
                                            : "bg-sky-500 animate-pulse"
                                        : "bg-rose-500"
                                }`}
                            />
                            {isLiveConnected
                                ? feed.wsStatus === "connected"
                                    ? `YAHOO WS · ${feed.tickCount} ticks`
                                    : "LIVE SNAPSHOT"
                                : feed.isInitialLoading
                                  ? "CONNECTING..."
                                  : "FEED OFFLINE"}
                        </span>
                        <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                            {formatIstTime(feed.lastUpdatedMs)}
                        </span>
                    </div>

                    <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                        High Probability Scanner
                    </h1>

                    <p className="text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                        Live multi-factor scoring:{" "}
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                            RS {SCANNER_WEIGHTS.relativeStrength * 100}% · Vol{" "}
                            {SCANNER_WEIGHTS.volumeExpansion * 100}% · OI{" "}
                            {SCANNER_WEIGHTS.oiBuildup * 100}% · Structure{" "}
                            {SCANNER_WEIGHTS.priceStructure * 100}% · Sector{" "}
                            {SCANNER_WEIGHTS.sectorStrength * 100}%
                        </span>
                    </p>
                </div>

                {/* Right Controls: Nifty Benchmark, View Toggle, Refresh */}
                <div className="flex flex-wrap items-center gap-2.5">
                    {feed.nifty && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-[#222c40] dark:bg-[#131823]">
                            <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                Nifty 50 Benchmark
                            </div>
                            <div className="flex items-baseline gap-2 font-mono text-xs font-extrabold tabular-nums">
                                <span className="text-slate-950 dark:text-white">
                                    {new Intl.NumberFormat("en-IN", {
                                        maximumFractionDigits: 2,
                                    }).format(feed.nifty.price)}
                                </span>
                                <span
                                    className={
                                        feed.nifty.changePercent >= 0
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : "text-rose-600 dark:text-rose-400"
                                    }
                                >
                                    {feed.nifty.changePercent >= 0 ? "+" : ""}
                                    {feed.nifty.changePercent.toFixed(2)}%
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Table / Cards View Toggle */}
                    <div
                        role="group"
                        aria-label="View mode"
                        className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#242e42] dark:bg-[#131822]"
                    >
                        <button
                            type="button"
                            onClick={() => setViewMode("table")}
                            className={`h-full rounded-lg px-2.5 text-xs font-extrabold transition-all ${
                                viewMode === "table"
                                    ? "bg-white text-slate-950 shadow-xs dark:bg-[#232c3f] dark:text-white"
                                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                            }`}
                        >
                            Table
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("cards")}
                            className={`h-full rounded-lg px-2.5 text-xs font-extrabold transition-all ${
                                viewMode === "cards"
                                    ? "bg-white text-slate-950 shadow-xs dark:bg-[#232c3f] dark:text-white"
                                    : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                            }`}
                        >
                            Cards
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => void feed.refresh()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-800 transition-colors hover:bg-slate-50 dark:border-[#263044] dark:bg-[#131823] dark:text-slate-100 dark:hover:bg-[#1b2230]"
                    >
                        <span>↻</span>
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                </div>
            </section>

            {/* Loading, Error, or Live Results */}
            {feed.isInitialLoading ? (
                <ScannerSkeleton viewMode={viewMode} />
            ) : feed.hasError && feed.quotes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-300/60 bg-white px-6 py-14 text-center dark:border-rose-500/30 dark:bg-[#0d1118]">
                    <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                        Unable to Reach Live Yahoo Finance Feed
                    </h2>
                    <p className="mt-1 max-w-md text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                        Check your network connection and retry to stream live NSE stock quotes.
                    </p>
                    <button
                        type="button"
                        onClick={() => void feed.refresh()}
                        className="mt-4 rounded-xl bg-slate-950 px-4 py-2 text-xs font-extrabold text-white dark:bg-emerald-500 dark:text-slate-950"
                    >
                        Retry Live Feed
                    </button>
                </div>
            ) : (
                <>
                    {/* Top Summary KPI Bar */}
                    <section
                        aria-label="Scanner summary metrics"
                        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
                    >
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Total Stocks Scanned
                            </div>
                            <div className="mt-1.5 flex items-baseline gap-2">
                                <span className="font-mono text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white">
                                    {summaryMetrics.totalScanned}
                                </span>
                                <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                                    ({filteredStocks.length} shown)
                                </span>
                            </div>
                            <div className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                {summaryMetrics.setups65Plus} setups scoring ≥ 65
                            </div>
                        </div>

                        <div className="rounded-2xl border border-emerald-200/90 bg-white p-4 shadow-sm dark:border-emerald-500/25 dark:bg-[#0d1118]">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                High Conviction (80+)
                            </div>
                            <div className="mt-1.5 flex items-baseline gap-2">
                                <span className="font-mono text-2xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
                                    {summaryMetrics.highConviction}
                                </span>
                                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                    A+ TIER
                                </span>
                            </div>
                            <div className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                Multi-factor institutional alignment
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="flex items-center justify-between text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                <span>Long vs Short Bias</span>
                                <span className="font-mono text-slate-700 dark:text-slate-300">
                                    {summaryMetrics.longPct}% BULL
                                </span>
                            </div>
                            <div className="mt-1.5 flex items-baseline gap-3 font-mono text-xl font-extrabold tabular-nums">
                                <span className="text-emerald-700 dark:text-emerald-400">
                                    ▲ {summaryMetrics.longCount}
                                </span>
                                <span className="text-slate-300 dark:text-slate-700">/</span>
                                <span className="text-rose-600 dark:text-rose-400">
                                    ▼ {summaryMetrics.shortCount}
                                </span>
                            </div>
                            <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-rose-500/30">
                                <div
                                    style={{ width: `${summaryMetrics.longPct}%` }}
                                    className="h-full bg-emerald-500 transition-all duration-300"
                                />
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
                            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Top Ranked Setup
                            </div>
                            {filteredStocks[0] ? (
                                <>
                                    <div className="mt-1.5 flex items-center justify-between gap-2">
                                        <span className="font-display truncate text-lg font-extrabold text-slate-950 dark:text-white">
                                            {filteredStocks[0].symbol}
                                        </span>
                                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                                            {filteredStocks[0].confluenceScore}
                                        </span>
                                    </div>
                                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                        {filteredStocks[0].direction} ·{" "}
                                        {filteredStocks[0].structureStatus} ·{" "}
                                        {filteredStocks[0].volumeExpansion.toFixed(2)}x Vol
                                    </div>
                                </>
                            ) : (
                                <div className="mt-2 text-xs font-semibold text-slate-400">
                                    No setups match active filters
                                </div>
                            )}
                        </div>
                    </section>

                    <Filters
                        filters={filters}
                        sectors={availableSectors}
                        watchlistCount={watchlistSymbols.length}
                        onChange={setFilters}
                        onReset={() => setFilters(DEFAULT_FILTERS)}
                    />

                    <CustomLookupBar
                        customSymbols={feed.customSymbols}
                        onAdd={feed.addCustomSymbol}
                        onRemove={feed.removeCustomSymbol}
                        onAddedSuccess={(sym) => setSelectedStockSymbol(sym)}
                    />

                    {filteredStocks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-[#273247] dark:bg-[#0d1118]">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl dark:border-[#263147] dark:bg-[#131823]">
                                ⌖
                            </div>
                            <h2 className="font-display mt-3 text-lg font-extrabold text-slate-950 dark:text-white">
                                No Stocks Match Your Confluence Criteria
                            </h2>
                            <p className="mt-1 max-w-md text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                                Try lowering the Minimum Score threshold below{" "}
                                <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                                    {filters.minScore}
                                </span>
                                , loosening Volume Expansion, or resetting sector/OI filters.
                            </p>
                            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                                {filters.minScore > 0 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFilters((prev) => ({
                                                ...prev,
                                                minScore: 0,
                                            }))
                                        }
                                        className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-extrabold text-slate-800 transition-colors hover:bg-slate-100 dark:border-[#283349] dark:bg-[#141a26] dark:text-slate-200 dark:hover:bg-[#1c2434]"
                                    >
                                        Show All Scores (0+)
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setFilters(DEFAULT_FILTERS)}
                                    className="rounded-xl bg-slate-950 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                                >
                                    Reset to Default (65+)
                                </button>
                            </div>
                        </div>
                    ) : viewMode === "table" ? (
                        <ScannerTable
                            stocks={filteredStocks}
                            watchlist={watchlistSet}
                            sortField={sortField}
                            sortAsc={sortAsc}
                            onSort={handleSort}
                            onToggleWatchlist={toggleWatchlist}
                            onViewChart={(st) => setSelectedStockSymbol(st.symbol)}
                        />
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {filteredStocks.map((stock) => (
                                <StockCard
                                    key={stock.symbol}
                                    stock={stock}
                                    isWatched={watchlistSet.has(stock.symbol)}
                                    onToggleWatchlist={toggleWatchlist}
                                    onViewChart={(st) =>
                                        setSelectedStockSymbol(st.symbol)
                                    }
                                />
                            ))}
                        </div>
                    )}
                </>
            )}

            <StockDetailModal
                stock={selectedStock}
                isWatched={
                    selectedStock ? watchlistSet.has(selectedStock.symbol) : false
                }
                onClose={() => setSelectedStockSymbol(null)}
                onToggleWatchlist={toggleWatchlist}
            />
        </div>
    );
}
