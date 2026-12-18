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
 * Color-coded Confluence Score badge:
 * - 80+   : Emerald Green (High Conviction)
 * - 60–79 : Amber Yellow (Moderate Confluence)
 * - < 60  : Slate Gray (Low Confluence / Watch)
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
                  pill: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300",
                  dot: "bg-emerald-500",
                  bar: "bg-emerald-500",
              }
            : score >= 60
              ? {
                    label: "MOD",
                    pill: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300",
                    dot: "bg-amber-500",
                    bar: "bg-amber-500",
                }
              : {
                    label: "LOW",
                    pill: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600/50 dark:bg-slate-700/30 dark:text-slate-300",
                    dot: "bg-slate-400",
                    bar: "bg-slate-400",
                };

    const sizeCls =
        size === "lg"
            ? "px-3 py-1.5 text-base gap-2"
            : size === "sm"
              ? "px-2 py-0.5 text-xs gap-1.5"
              : "px-2.5 py-1 text-sm gap-1.5";

    return (
        <div className="group/score relative inline-flex items-center">
            <span
                className={`inline-flex items-center rounded-lg border font-mono font-extrabold tabular-nums transition-transform group-hover/score:scale-[1.03] ${tier.pill} ${sizeCls}`}
            >
                <span className={`h-2 w-2 rounded-full ${tier.dot}`} />
                <span>{score}</span>
                {showTierLabel && (
                    <span className="text-[10px] font-bold tracking-wider opacity-80">
                        {tier.label}
                    </span>
                )}
            </span>

            {/* Hover Tooltip with 5-Factor Contribution Breakdown */}
            {factors && factors.length > 0 && (
                <div
                    role="tooltip"
                    className="pointer-events-none invisible absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 opacity-0 shadow-xl transition-all duration-150 group-hover/score:visible group-hover/score:opacity-100 dark:border-[#2a354b] dark:bg-[#0f141e]"
                >
                    <div className="mb-2 flex items-center justify-between border-b border-slate-200/80 pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:border-[#232c3f] dark:text-slate-300">
                        <span>Score Attribution</span>
                        <span className="font-mono text-slate-950 dark:text-white">
                            {score} / 100
                        </span>
                    </div>
                    <div className="space-y-1.5">
                        {factors.map((f) => (
                            <div key={f.key} className="space-y-0.5">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                                        {f.label}{" "}
                                        <span className="text-slate-400">
                                            ({f.weightPct}%)
                                        </span>
                                    </span>
                                    <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                                        +{f.weightedPoints.toFixed(1)}
                                    </span>
                                </div>
                                <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1e2636]">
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
