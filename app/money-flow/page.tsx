import YahooLiveMoneyFlow from "@/components/YahooLiveMoneyFlow";

export default function MoneyFlowPage() {
    return (
        <main className="flex-1 w-full bg-[var(--bg-canvas)] px-3 py-5 text-[var(--text-primary)] sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1440px]">
                <YahooLiveMoneyFlow />
            </div>
        </main>
    );
}
