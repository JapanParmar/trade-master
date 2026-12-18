import React from "react";

export interface TerminalLoaderProps {
    /** Main bold heading shown below the animated equalizer */
    title?: string;
    /** Monospace subtitle describing what is loading */
    subtitle?: string;
    /** Layout variant: full panel, frosted overlay, or compact inline badge */
    variant?: "panel" | "overlay" | "inline";
    /** Optional extra className */
    className?: string;
}

const BARS = [
    { delay: "0ms", height: "h-4", tone: "bg-emerald-500 dark:bg-emerald-400" },
    { delay: "130ms", height: "h-7", tone: "bg-emerald-600 dark:bg-emerald-300" },
    { delay: "260ms", height: "h-5", tone: "bg-teal-500 dark:bg-teal-400" },
    { delay: "390ms", height: "h-8", tone: "bg-emerald-500 dark:bg-emerald-400" },
    { delay: "520ms", height: "h-4", tone: "bg-amber-500 dark:bg-amber-400" },
];

export default function TerminalLoader({
    title = "Syncing Market Feed",
    subtitle = "205 NSE F&O Equities · Yahoo Finance Stream",
    variant = "panel",
    className = "",
}: TerminalLoaderProps) {
    if (variant === "inline") {
        return (
            <div
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-[#242e42] dark:bg-[#131823] ${className}`}
            >
                <div className="flex h-4 items-end gap-[2.5px]" aria-hidden="true">
                    {BARS.slice(0, 4).map((bar, idx) => (
                        <span
                            key={idx}
                            style={{ animationDelay: bar.delay }}
                            className={`quant-loader-bar w-[3px] rounded-full ${
                                idx === 1 ? "h-4" : idx === 3 ? "h-3.5" : "h-2.5"
                            } ${bar.tone}`}
                        />
                    ))}
                </div>
                <span className="font-mono text-[11px] font-extrabold tracking-tight text-slate-800 dark:text-slate-200">
                    {title}
                </span>
            </div>
        );
    }

    const innerContent = (
        <div className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-slate-200/90 bg-white/95 px-6 py-6 text-center shadow-xl backdrop-blur-md dark:border-[#263044] dark:bg-[#0f141e]/95">
            {/* Equalizer / Candlestick Pulse Mark */}
            <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 shadow-inner dark:border-[#242e42] dark:bg-[#141a26]">
                <div className="flex h-8 items-end gap-1" aria-hidden="true">
                    {BARS.map((bar, idx) => (
                        <span
                            key={idx}
                            style={{ animationDelay: bar.delay }}
                            className={`quant-loader-bar w-1.5 rounded-full ${bar.height} ${bar.tone}`}
                        />
                    ))}
                </div>
                <span
                    className="absolute -right-1 -top-1 flex h-3 w-3"
                    aria-hidden="true"
                >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
                </span>
            </div>

            <div className="font-display text-sm font-extrabold tracking-tight text-slate-950 sm:text-base dark:text-white">
                {title}
            </div>

            {subtitle && (
                <div className="mt-1 font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {subtitle}
                </div>
            )}

            {/* Sweeping Progress Bar */}
            <div
                className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-[#1c2434]"
                aria-hidden="true"
            >
                <div className="quant-loader-sweep h-full w-2/5 rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />
            </div>
        </div>
    );

    if (variant === "overlay") {
        return (
            <div
                role="status"
                aria-live="polite"
                className={`absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-white/65 p-4 backdrop-blur-[3px] dark:bg-[#07090d]/70 ${className}`}
            >
                {innerContent}
            </div>
        );
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex h-full min-h-[320px] w-full items-center justify-center p-4 ${className}`}
        >
            {innerContent}
        </div>
    );
}
