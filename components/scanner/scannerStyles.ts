import type { OiBuildupType, StructureStatus } from "@/lib/scannerScoring";

export const inrCurrencyFmt = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export function formatInr(value: number): string {
    return `₹${inrCurrencyFmt.format(value)}`;
}

export function getOiBadgeClasses(oi: OiBuildupType): string {
    switch (oi) {
        case "Long Buildup":
            return "border-emerald-300/80 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300";
        case "Short Covering":
            return "border-teal-300/80 bg-teal-50 text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-300";
        case "Short Buildup":
            return "border-rose-300/80 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300";
        case "Long Unwinding":
            return "border-amber-300/80 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300";
    }
}

export function getStructureBadgeClasses(status: StructureStatus): string {
    switch (status) {
        case "Breakout":
            return "border-emerald-300/80 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300";
        case "Breakdown":
            return "border-rose-300/80 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300";
        case "Rejection":
            return "border-orange-300/80 bg-orange-50 text-orange-800 dark:border-orange-500/35 dark:bg-orange-500/15 dark:text-orange-300";
        case "Consolidation":
            return "border-amber-300/80 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300";
    }
}

export function getFactorBarColor(rawScore: number): string {
    if (rawScore >= 80) return "bg-emerald-500";
    if (rawScore >= 60) return "bg-amber-500";
    return "bg-slate-400 dark:bg-slate-500";
}
