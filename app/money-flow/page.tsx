import YahooLiveMoneyFlow from "@/components/YahooLiveMoneyFlow";

export default function MoneyFlowPage() {
    return (
        <main className="min-h-screen w-full bg-[#f6f7f9] px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1280px]">
                <YahooLiveMoneyFlow />
            </div>
        </main>
    );
}