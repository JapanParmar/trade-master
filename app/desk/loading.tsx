import TerminalLoader from "@/components/TerminalLoader";

export default function DeskLoading() {
    return (
        <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <TerminalLoader
                title="Loading Pro Analytics Desk"
                subtitle="Option Clock · Apex · Pulse · Insider · Sector · Swing"
            />
        </div>
    );
}
