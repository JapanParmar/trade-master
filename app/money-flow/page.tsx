import YahooLiveMoneyFlow from "@/components/YahooLiveMoneyFlow";

export default function MoneyFlowPage() {
    return (
        <main className="quant-grid-bg flex-1 w-full px-4 py-6 text-[var(--text-primary)] sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1360px]">
                <YahooLiveMoneyFlow />
            </div>
        </main>
    );
}
