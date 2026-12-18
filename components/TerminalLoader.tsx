import React from "react";

export interface TerminalLoaderProps {
    /** Main heading shown below the animated waveform */
    title?: string;
    /** Subtitle describing what is loading */
    subtitle?: string;
    /** Layout variant: full panel, frosted overlay, or compact inline badge */
    variant?: "panel" | "overlay" | "inline";
    /** Optional extra className */
    className?: string;
}

const BARS = [
    { delay: "0ms", height: "h-4" },
    { delay: "120ms", height: "h-7" },
    { delay: "240ms", height: "h-5" },
    { delay: "360ms", height: "h-8" },
    { delay: "480ms", height: "h-4" },
];

export default function TerminalLoader({
    title = "Syncing NSE Market Feed",
    subtitle = "205 NSE Equities · Live Yahoo Finance Stream",
    variant = "panel",
    className = "",
}: TerminalLoaderProps) {
    if (variant === "inline") {
        return (
            <div
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-2.5 rounded-full border border-[#bebecc] bg-white px-3.5 py-1.5 text-xs dark:border-[#242e42] dark:bg-[#131823] ${className}`}
            >
                <div className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
                    {BARS.slice(0, 4).map((bar, idx) => (
                        <span
                            key={idx}
                            style={{ animationDelay: bar.delay }}
                            className={`quant-loader-bar w-[2.5px] rounded-full bg-[#2597d0] ${
                                idx === 1 ? "h-3.5" : idx === 3 ? "h-3" : "h-2"
                            }`}
                        />
                    ))}
                </div>
                <span className="font-display text-[12px] font-medium tracking-[-0.01em] text-[#070709] dark:text-slate-200">
                    {title}
                </span>
            </div>
        );
    }

    const innerContent = (
        <div className="letters-card flex w-full max-w-xs flex-col items-center px-7 py-7 text-center">
            {/* Surgical Blue Waveform Mark */}
            <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e5e5ed] bg-[#f5f5f5] dark:border-[#242e42] dark:bg-[#141a26]">
                <div className="flex h-8 items-end gap-1" aria-hidden="true">
                    {BARS.map((bar, idx) => (
                        <span
                            key={idx}
                            style={{ animationDelay: bar.delay }}
                            className={`quant-loader-bar w-1.5 rounded-full bg-[#2597d0] ${bar.height}`}
                        />
                    ))}
                </div>
                <span
                    className="absolute -right-1 -top-1 flex h-2.5 w-2.5"
                    aria-hidden="true"
                >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2597d0] opacity-70" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#2597d0]" />
                </span>
            </div>

            <div className="font-display text-[16px] font-semibold tracking-[-0.02em] text-[#070709] dark:text-white">
                {title}
            </div>

            {subtitle && (
                <div className="mt-1 text-[13px] font-normal text-[#60606c] dark:text-slate-400">
                    {subtitle}
                </div>
            )}

            {/* Minimal Sweeping Progress Track */}
            <div
                className="mt-5 h-1 w-full overflow-hidden rounded-full bg-[#d7e6f5]/60 dark:bg-[#1c2434]"
                aria-hidden="true"
            >
                <div className="quant-loader-sweep h-full w-2/5 rounded-full bg-[#2597d0]" />
            </div>
        </div>
    );

    if (variant === "overlay") {
        return (
            <div
                role="status"
                aria-live="polite"
                className={`absolute inset-0 z-20 flex items-center justify-center rounded-[18px] bg-white/75 p-4 backdrop-blur-[3px] dark:bg-[#07090d]/70 ${className}`}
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
