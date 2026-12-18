"use client";

import React from "react";

export default function DeskEmptyState({
    title = "No matching setups found",
    description = "Adjust your active filters or lower thresholds to view more market opportunities.",
    onReset,
}: {
    title?: string;
    description?: string;
    onReset?: () => void;
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-[#263147] dark:bg-[#0d1118]">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-lg text-slate-600 dark:border-[#263147] dark:bg-[#131823] dark:text-slate-300">
                ⌖
            </div>
            <h3 className="font-display mt-3 text-base font-extrabold text-slate-950 dark:text-white">
                {title}
            </h3>
            <p className="mt-1 max-w-md text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                {description}
            </p>
            {onReset && (
                <button
                    type="button"
                    onClick={onReset}
                    className="mt-4 rounded-xl bg-slate-950 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                >
                    Reset Filters
                </button>
            )}
        </div>
    );
}
