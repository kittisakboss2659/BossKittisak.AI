import React from 'react';
import MarketPage from '../../components/markets/market-page';

export const metadata = {
  title: 'Markets - Boss AI',
  description: 'Markets overview for Crypto, Stocks, Gold, ETFs and Forex',
}

export default function Page(){
  return (
    <main className="min-h-screen bg-[#05060a] text-white">
      <div className="container mx-auto py-8">
        <MarketPage />
      </div>
    </main>
  );
}
