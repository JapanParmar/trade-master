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
                message: res.error ?? "Unable to locate NSE ticker.",
            });
            return;
        }

        setTickerInput("");
        if (res.symbol) {
            setFeedback({
                tone: "ok",
                message: `${res.symbol}.NS added to live stream.`,
            });
            onAddedSuccess?.(res.symbol);
        }
    };

    return (
        <div className="letters-card px-5 py-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <form
                    onSubmit={(e) => void handleSubmit(e)}
                    className="flex flex-wrap items-center gap-2.5"
                >
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#070709]/15 bg-[#f5f5f5] px-3 py-1 text-[12px] font-medium text-[#070709] dark:border-[#253044] dark:bg-[#131823] dark:text-slate-200">
                        <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 text-[#2597d0]" aria-hidden="true">
                            <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.6" />
                            <path d="M10.5 10.5L13.5 13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                        <span>Lookup .NS</span>
                    </span>

                    <div className="flex items-center overflow-hidden rounded-[12px] border border-dashed border-[#bebecc] bg-white transition-colors focus-within:border-solid focus-within:border-[#070709] hover:border-[#8b8b8b] dark:border-[#253044] dark:bg-[#131823] dark:focus-within:border-slate-300">
                        <input
                            type="text"
                            value={tickerInput}
                            onChange={(e) => setTickerInput(e.target.value)}
                            placeholder="Add any NSE symbol (e.g. RAILTEL, YESBANK)"
                            aria-label="On-demand NSE symbol lookup"
                            className="h-9 w-60 bg-transparent px-3 font-mono text-xs font-semibold uppercase text-[#070709] placeholder:normal-case placeholder:font-sans placeholder:font-normal placeholder:text-[#8b8b8b] focus:outline-none dark:text-white"
                        />
                        <span className="border-l border-[#e5e5ed] px-2.5 font-mono text-[11px] font-medium text-[#8b8b8b] dark:border-[#253044]">
                            .NS
                        </span>
                    </div>

                    <button
                        type="submit"
                        disabled={busy || !tickerInput.trim()}
                        className="letters-pill-cta h-9 px-4 text-[13px] disabled:opacity-45"
                    >
                        {busy ? "Fetching..." : "+ Add Ticker"}
                    </button>

                    {feedback && (
                        <span
                            className={`text-xs font-medium ${
                                feedback.tone === "error"
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-[#070709] dark:text-emerald-300"
                            }`}
                        >
                            {feedback.message}
                        </span>
                    )}
                </form>

                {customSymbols.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-[#8b8b8b]">
                            Added:
                        </span>
                        {customSymbols.map((sym) => (
                            <span
                                key={sym}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#070709]/20 bg-[#f5f5f5] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#070709] dark:border-[#2c364b] dark:bg-[#141a26] dark:text-slate-200"
                            >
                                <span className="h-1.5 w-1.5 rounded-full bg-[#2597d0]" />
                                <span>{sym}</span>
                                <button
                                    type="button"
                                    onClick={() => onRemove(sym)}
                                    aria-label={`Remove ${sym}`}
                                    className="text-[#8b8b8b] transition-colors hover:text-rose-600 dark:hover:text-rose-400"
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
