"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Wallet, Landmark, ChevronRight, Eye, EyeOff } from "lucide-react"
import { useState } from "react"

interface BalanceCardProps {
  cashBalance: number
  digitalBalance: number
}

export function BalanceCard({ cashBalance, digitalBalance }: BalanceCardProps) {
  const [showBalance, setShowBalance] = useState(true)

  const formatCurrency = (amount: number) => {
    if (!showBalance) return "••••••••"
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div className="space-y-4">
      {/* Primary Card - Styled like a premium bank card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary to-secondary p-6 rounded-[2rem] text-white shadow-xl">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full -ml-12 -mb-12 blur-2xl"></div>
        
        <div className="relative z-10 flex flex-col h-full justify-between space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-white/70 text-xs font-medium uppercase tracking-widest mb-1">Total Digital Balance</p>
              <div className="flex items-center gap-3">
                <h3 className="text-3xl font-bold tracking-tight">
                  {formatCurrency(digitalBalance)}
                </h3>
                <button 
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-1 hover:bg-white/10 rounded-full transition-colors"
                >
                  {showBalance ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
              <Wallet className="w-6 h-6 text-white" />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/20">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-[10px] font-medium opacity-80 uppercase tracking-wider">BRI-Link Digital Wallet</span>
            </div>
            <button className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full hover:bg-white/20 transition-colors">
              Details <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Card - Physical Cash */}
      <Card className="rounded-3xl border-none bg-white shadow-sm overflow-hidden">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-orange-100 p-3 rounded-2xl">
              <Landmark className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Kas Tunai (Drawer)</p>
              <p className="text-lg font-bold text-foreground">{formatCurrency(cashBalance)}</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground/40" />
        </CardContent>
      </Card>
    </div>
  )
}
