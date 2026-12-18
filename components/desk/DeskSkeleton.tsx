import React from "react";

export default function DeskSkeleton({ rows = 6 }: { rows?: number }) {
    return (
        <div className="space-y-4" aria-busy="true" aria-label="Loading module data">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                    <div
                        key={idx}
                        className="h-24 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-[#202838] dark:bg-[#0d1118]"
                    >
                        <div className="h-3 w-24 rounded bg-slate-200 dark:bg-[#1c2434]" />
                        <div className="mt-3 h-6 w-20 rounded bg-slate-200 dark:bg-[#222c40]" />
                        <div className="mt-2 h-2.5 w-28 rounded bg-slate-100 dark:bg-[#161d2b]" />
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Array.from({ length: rows }).map((_, idx) => (
                    <div
                        key={idx}
                        className="h-36 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-[#202838] dark:bg-[#0d1118]"
                    >
                        <div className="flex items-center justify-between">
                            <div className="h-4 w-32 rounded bg-slate-200 dark:bg-[#1c2434]" />
                            <div className="h-6 w-16 rounded-lg bg-slate-200 dark:bg-[#1c2434]" />
                        </div>
                        <div className="mt-4 h-3 w-full rounded bg-slate-100 dark:bg-[#161d2b]" />
                        <div className="mt-2 h-3 w-2/3 rounded bg-slate-100 dark:bg-[#161d2b]" />
                    </div>
                ))}
            </div>
        </div>
    );
}
