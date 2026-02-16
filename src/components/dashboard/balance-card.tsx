"use client"

import { Wallet, ArrowDownToLine } from "lucide-react"
import { useRouter } from "next/navigation"
import { CashAccount } from "@/lib/types"
import { SettlementDialog } from "./settlement-dialog"

interface BalanceCardProps {
  total: number
  cashBalance: number
  digitalBalance: number
  accounts: CashAccount[]
  isAdmin?: boolean
}

export function BalanceCard({ total, cashBalance, digitalBalance, accounts, isAdmin }: BalanceCardProps) {
  const router = useRouter()
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div className="bg-[#00695c] rounded-[2rem] p-5 text-white shadow-2xl relative overflow-hidden">
      <div className="absolute top-4 right-4 flex gap-2">
        {isAdmin && (
          <SettlementDialog accounts={accounts}>
            <button 
              className="p-2 bg-white/10 rounded-xl backdrop-blur-md hover:bg-white/20 transition-all active:scale-90"
              title="Settlement Merchant"
            >
              <ArrowDownToLine className="w-5 h-5 opacity-90" />
            </button>
          </SettlementDialog>
        )}
        
        <button 
          onClick={() => router.push('/accounts')}
          className="p-2 bg-white/10 rounded-xl backdrop-blur-md hover:bg-white/20 transition-all active:scale-90"
          title="Manajemen Akun Kas"
        >
          <Wallet className="w-5 h-5 opacity-90" />
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-[9px] font-bold opacity-70 tracking-widest uppercase mb-0.5">Saldo Agen Emerald</p>
          <h3 className="text-2xl font-bold tracking-tight">
            {formatCurrency(total)}
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm border border-white/5 flex flex-col justify-center">
            <p className="text-[7px] font-bold opacity-60 uppercase tracking-widest mb-0.5">Kas Tunai</p>
            <p className="text-[11px] font-bold leading-none">Rp {formatCurrency(cashBalance)}</p>
          </div>
          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm border border-white/5 flex flex-col justify-center">
            <p className="text-[7px] font-bold opacity-60 uppercase tracking-widest mb-0.5">Total Digital</p>
            <p className="text-[11px] font-bold leading-none">Rp {formatCurrency(digitalBalance)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
