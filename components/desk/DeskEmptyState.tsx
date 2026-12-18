"use client";

import React from "react";

export default function DeskEmptyState({
    title = "No matching setups found",
    description = "Adjust your active filters or lower thresholds to inspect additional NSE candidates.",
    onReset,
}: {
    title?: string;
    description?: string;
    onReset?: () => void;
}) {
    return (
        <div className="letters-card flex flex-col items-center justify-center border-dashed border-[#bebecc] px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e5e5ed] bg-[#f5f5f5] text-lg text-[#2597d0] dark:border-[#263147] dark:bg-[#131823]">
                ⌖
            </div>
            <h3 className="font-display mt-4 text-[18px] font-semibold tracking-[-0.02em] text-[#070709] dark:text-white">
                {title}
            </h3>
            <p className="mt-1.5 max-w-md text-[14px] text-[#60606c] dark:text-slate-400">
                {description}
            </p>
            {onReset && (
                <button
                    type="button"
                    onClick={onReset}
                    className="letters-pill-cta mt-5 px-5 py-2.5 text-[13px]"
                >
                    Reset Filters
                </button>
            )}
        </div>
    );
}
