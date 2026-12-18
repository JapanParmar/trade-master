"use client";

import React, { useState } from "react";

export interface CustomLookupBarProps {
    customSymbols: string[];
    onAdd: (
        rawSymbol: string
    ) => Promise<{ ok: boolean; symbol?: string; error?: string }>;
    onRemove: (symbol: string) => void;
    onAddedSuccess?: (symbol: string) => void;
}

/**
 * On-demand `.NS` lookup bar that lets traders fetch and stream any NSE stock
 * outside the core 205-ticker F&O universe directly from Yahoo Finance.
 */
export default function CustomLookupBar({
    customSymbols,
    onAdd,
    onRemove,
    onAddedSuccess,
}: CustomLookupBarProps) {
    const [tickerInput, setTickerInput] = useState("");
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<{
        tone: "error" | "ok";
        message: string;
    } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = tickerInput.trim();
        if (!trimmed || busy) return;

        setBusy(true);
        setFeedback(null);
        const res = await onAdd(trimmed);
        setBusy(false);

        if (!res.ok) {
            setFeedback({
                tone: "error",
                message: res.error ?? "Unable to find symbol.",
            });
            return;
        }

        setTickerInput("");
        if (res.symbol) {
            setFeedback({
                tone: "ok",
                message: `Added ${res.symbol}.NS to live stream.`,
            });
            onAddedSuccess?.(res.symbol);
        }
    };

    return (
        <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm dark:border-[#222b3c] dark:bg-[#0d1118]">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <form
                    onSubmit={(e) => void handleSubmit(e)}
                    className="flex flex-wrap items-center gap-2"
                >
                    <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        On-Demand .NS Lookup
                    </span>
                    <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 focus-within:border-emerald-500 dark:border-[#253044] dark:bg-[#131823]">
                        <input
                            type="text"
                            value={tickerInput}
                            onChange={(e) => setTickerInput(e.target.value)}
                            placeholder="Any NSE symbol (e.g. RAILTEL, YESBANK)"
                            aria-label="On-demand NSE symbol lookup"
                            className="h-8 w-56 bg-transparent px-3 font-mono text-xs font-bold uppercase text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:outline-none dark:text-white"
                        />
                        <span className="border-l border-slate-200 px-2 font-mono text-[10.5px] font-bold text-slate-400 dark:border-[#253044]">
                            .NS
                        </span>
                    </div>
                    <button
                        type="submit"
                        disabled={busy || !tickerInput.trim()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-slate-950 px-3 text-xs font-extrabold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                    >
                        {busy ? "Fetching..." : "+ Add Live"}
                    </button>

                    {feedback && (
                        <span
                            className={`text-xs font-semibold ${
                                feedback.tone === "error"
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-emerald-700 dark:text-emerald-400"
                            }`}
                        >
                            {feedback.message}
                        </span>
                    )}
                </form>

                {customSymbols.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                            Custom:
                        </span>
                        {customSymbols.map((sym) => (
                            <span
                                key={sym}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/70 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                            >
                                <span>{sym}</span>
                                <button
                                    type="button"
                                    onClick={() => onRemove(sym)}
                                    aria-label={`Remove ${sym}`}
                                    className="text-emerald-700/70 hover:text-rose-600 dark:text-emerald-300/70 dark:hover:text-rose-400"
                                >
                                    ✕
                                </button>
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
