"use client";

import React from "react";
import type { FactorBreakdown } from "@/lib/scannerScoring";

export interface ScoreBadgeProps {
    score: number;
    factors?: FactorBreakdown[];
    size?: "sm" | "md" | "lg";
    showTierLabel?: boolean;
}

/**
 * Confluence Score pill badge:
 * - 80+   : High Conviction
 * - 60–79 : Moderate Confluence
 * - < 60  : Watch
 */
export default function ScoreBadge({
    score,
    factors,
    size = "md",
    showTierLabel = false,
}: ScoreBadgeProps) {
    const tier =
        score >= 80
            ? {
                  label: "HIGH",
                  pill: "border-[#070709] bg-[#070709] text-white dark:border-white dark:bg-white dark:text-[#070709]",
                  dot: "bg-[#2597d0]",
                  bar: "bg-[#2597d0]",
              }
            : score >= 60
              ? {
                    label: "MOD",
                    pill: "border-[#2597d0]/50 bg-[#d7e6f5]/60 text-[#070709] dark:border-[#2597d0]/40 dark:bg-[#2597d0]/15 dark:text-sky-300",
                    dot: "bg-[#2597d0]",
                    bar: "bg-[#2597d0]",
                }
              : {
                    label: "LOW",
                    pill: "border-[#bebecc] bg-[#f5f5f5] text-[#60606c] dark:border-slate-600/50 dark:bg-slate-700/30 dark:text-slate-300",
                    dot: "bg-[#8b8b8b]",
                    bar: "bg-[#8b8b8b]",
                };

    const sizeCls =
        size === "lg"
            ? "px-3.5 py-1.5 text-sm gap-2"
            : size === "sm"
              ? "px-2.5 py-0.5 text-xs gap-1.5"
              : "px-3 py-1 text-xs gap-1.5";

    return (
        <div className="group/score relative inline-flex items-center">
            <span
                className={`inline-flex items-center rounded-full border font-mono font-semibold tabular-nums transition-transform group-hover/score:scale-[1.03] ${tier.pill} ${sizeCls}`}
            >
                <span className={`h-1.5 w-1.5 rounded-full ${tier.dot}`} />
                <span>{score}</span>
                {showTierLabel && (
                    <span className="text-[10px] font-medium tracking-wider opacity-80">
                        {tier.label}
                    </span>
                )}
            </span>

            {factors && factors.length > 0 && (
                <div
                    role="tooltip"
                    className="pointer-events-none invisible absolute right-0 top-full z-50 mt-2 w-64 rounded-[14px] border border-[#e5e5ed] bg-white p-3.5 opacity-0 shadow-[var(--shadow-xl)] transition-all duration-150 group-hover/score:visible group-hover/score:opacity-100 dark:border-[#2a354b] dark:bg-[#0f141e]"
                >
                    <div className="mb-2 flex items-center justify-between border-b border-[#e5e5ed] pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#60606c] dark:border-[#232c3f] dark:text-slate-300">
                        <span>Score Attribution</span>
                        <span className="font-mono text-[#070709] dark:text-white">
                            {score} / 100
                        </span>
                    </div>
                    <div className="space-y-1.5">
                        {factors.map((f) => (
                            <div key={f.key} className="space-y-0.5 text-[11px]">
                                <div className="flex items-center justify-between">
                                    <span className="font-medium text-[#60606c] dark:text-slate-300">
                                        {f.label}
                                    </span>
                                    <span className="font-mono font-semibold text-[#070709] tabular-nums dark:text-white">
                                        +{f.weightedPoints.toFixed(1)}
                                    </span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-[#f5f5f5] dark:bg-[#1c2434]">
                                    <div
                                        style={{ width: `${f.rawScore}%` }}
                                        className={`h-full rounded-full ${tier.bar}`}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
