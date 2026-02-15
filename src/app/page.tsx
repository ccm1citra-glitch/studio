
"use client"

import { useState } from "react"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { PPOBGrid } from "@/components/dashboard/ppob-grid"
import { BottomNav } from "@/components/dashboard/bottom-nav"
import { Sun } from "lucide-react"

export default function Home() {
  const [activeTab, setActiveTab] = useState('home')
  const [balances] = useState({
    total: 25550000,
    cash: 5250000,
    digital: 20300000
  })

  return (
    <div className="flex flex-col min-h-screen bg-[#121212] text-white pb-24">
      {/* Header / Greeting - Sticky and Compact */}
      <header className="sticky top-0 z-50 px-6 py-4 flex justify-between items-center bg-[#121212]/95 backdrop-blur-md border-b border-white/5">
        <div>
          <p className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">Selamat Malam,</p>
          <h1 className="text-lg font-bold">User Device</h1>
        </div>
        <button className="p-2.5 bg-[#1e1e1e] rounded-xl text-yellow-500 shadow-lg active:scale-95 transition-transform">
          <Sun className="w-5 h-5 fill-current" />
        </button>
      </header>

      <main className="flex-1 space-y-8 pt-6">
        {/* Emerald Balance Card */}
        <section className="px-5">
          <BalanceCard 
            total={balances.total}
            cashBalance={balances.cash} 
            digitalBalance={balances.digital} 
          />
        </section>

        {/* Layanan Keagenan Section */}
        <section className="px-6 space-y-4">
          <h2 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase px-1">Layanan Keagenan</h2>
          <QuickActions />
        </section>

        {/* PPOB & Billers Section */}
        <section className="px-5">
          <div className="bg-[#1e1e1e] rounded-[2.5rem] p-6 shadow-sm border border-white/5">
            <h2 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase mb-6">PPOB & Billers</h2>
            <PPOBGrid />
          </div>
        </section>
      </main>

      {/* Navigation Bar */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}
