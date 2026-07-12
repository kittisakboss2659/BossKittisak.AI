import React from 'react';
import MarketPage from '../../components/markets/market-page';

export const metadata = {
  title: 'Markets - Boss AI',
  description: 'Markets overview for Crypto, Stocks, Gold, ETFs and Forex',
}

export default function Page(){
  return (
    <main className="relative min-h-screen bg-background text-slate-900">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-60" />
      <div className="container mx-auto py-8">
        <MarketPage />
      </div>
    </main>
  );
}
