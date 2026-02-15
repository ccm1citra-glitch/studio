"use client"

import { Settings } from "lucide-react"

interface BalanceCardProps {
  total: number
  cashBalance: number
  digitalBalance: number
}

export function BalanceCard({ total, cashBalance, digitalBalance }: BalanceCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div className="bg-[#00695c] rounded-[2.5rem] p-7 text-white shadow-2xl relative overflow-hidden">
      {/* Settings Icon */}
      <button className="absolute top-6 right-6 p-2 bg-white/10 rounded-xl backdrop-blur-md">
        <Settings className="w-5 h-5 opacity-80" />
      </button>

      <div className="space-y-6">
        <div>
          <p className="text-[10px] font-bold opacity-70 tracking-widest uppercase mb-1">Saldo Agen Emerald</p>
          <h3 className="text-4xl font-bold tracking-tight">
            {formatCurrency(total)}
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          {/* Cash Sub-card */}
          <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/5">
            <p className="text-[8px] font-bold opacity-60 uppercase tracking-widest mb-1">Kas Tunai</p>
            <p className="text-[13px] font-bold">Rp {formatCurrency(cashBalance)}</p>
          </div>
          {/* Digital Sub-card */}
          <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/5">
            <p className="text-[8px] font-bold opacity-60 uppercase tracking-widest mb-1">Total Digital</p>
            <p className="text-[13px] font-bold">Rp {formatCurrency(digitalBalance)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
