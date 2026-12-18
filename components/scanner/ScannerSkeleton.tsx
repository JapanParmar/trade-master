import React from "react";

export default function ScannerSkeleton({
    viewMode = "table",
}: {
    viewMode?: "table" | "cards";
}) {
    return (
        <div className="space-y-4" aria-busy="true" aria-label="Loading scanner data">
            {/* Summary Cards Skeleton */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="h-24 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#202838] dark:bg-[#0d1118]"
                    >
                        <div className="h-3 w-24 rounded bg-slate-200 dark:bg-[#1a2232]" />
                        <div className="mt-3 h-7 w-20 rounded bg-slate-200 dark:bg-[#1f293b]" />
                        <div className="mt-2 h-2.5 w-32 rounded bg-slate-100 dark:bg-[#161d2b]" />
                    </div>
                ))}
            </div>

            {viewMode === "cards" ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                            key={idx}
                            className="h-60 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-[#202838] dark:bg-[#0d1118]"
                        >
                            <div className="flex items-center justify-between">
                                <div className="h-5 w-28 rounded bg-slate-200 dark:bg-[#1d2536]" />
                                <div className="h-7 w-14 rounded-lg bg-slate-200 dark:bg-[#1d2536]" />
                            </div>
                            <div className="mt-4 h-7 w-32 rounded bg-slate-200 dark:bg-[#1a2232]" />
                            <div className="mt-5 grid grid-cols-2 gap-2.5">
                                <div className="h-12 rounded-xl bg-slate-100 dark:bg-[#141a26]" />
                                <div className="h-12 rounded-xl bg-slate-100 dark:bg-[#141a26]" />
                                <div className="h-12 rounded-xl bg-slate-100 dark:bg-[#141a26]" />
                                <div className="h-12 rounded-xl bg-slate-100 dark:bg-[#141a26]" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-[#202838] dark:bg-[#0d1118]">
                    <div className="border-b border-slate-200/80 px-4 py-3 dark:border-[#1f2838]">
                        <div className="h-4 w-56 animate-pulse rounded bg-slate-200 dark:bg-[#1d2536]" />
                    </div>
                    <div className="divide-y divide-slate-200/60 dark:divide-[#1a2232]">
                        {Array.from({ length: 8 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="flex items-center justify-between gap-4 px-4 py-3.5"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="h-6 w-7 animate-pulse rounded bg-slate-200 dark:bg-[#1b2333]" />
                                    <div className="space-y-1.5">
                                        <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-[#1d2638]" />
                                        <div className="h-3 w-36 animate-pulse rounded bg-slate-100 dark:bg-[#151c29]" />
                                    </div>
                                </div>
                                <div className="hidden gap-4 md:flex">
                                    <div className="h-5 w-16 animate-pulse rounded bg-slate-200 dark:bg-[#1b2333]" />
                                    <div className="h-5 w-16 animate-pulse rounded bg-slate-200 dark:bg-[#1b2333]" />
                                    <div className="h-5 w-20 animate-pulse rounded bg-slate-200 dark:bg-[#1b2333]" />
                                    <div className="h-5 w-24 animate-pulse rounded bg-slate-200 dark:bg-[#1b2333]" />
                                </div>
                                <div className="h-7 w-16 animate-pulse rounded-lg bg-slate-200 dark:bg-[#1d2638]" />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
