"use client"

import { Transaction } from "@/lib/types"
import { ArrowUpRight, ArrowDownLeft, Search } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

interface TransactionListProps {
  transactions: Transaction[]
}

export function TransactionList({ transactions }: TransactionListProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const sortedTransactions = [...transactions].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">Aktivitas Terakhir</h2>
        <button className="text-primary text-xs font-bold uppercase tracking-wider hover:underline">
          Lihat Semua
        </button>
      </div>

      <div className="space-y-4">
        {sortedTransactions.length > 0 ? (
          sortedTransactions.map((t) => (
            <div key={t.id} className="flex items-center justify-between group active:bg-gray-50 p-1 rounded-2xl transition-colors">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "p-3 rounded-2xl flex items-center justify-center",
                  t.type === 'Income' ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                )}>
                  {t.type === 'Income' ? (
                    <ArrowDownLeft className="w-5 h-5" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground leading-tight">{t.service}</p>
                  <p className="text-[10px] text-muted-foreground font-medium uppercase mt-0.5">
                    {format(new Date(t.date), "dd MMM, HH:mm")} • {t.wallet}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={cn(
                  "text-sm font-bold",
                  t.type === 'Income' ? "text-green-600" : "text-foreground"
                )}>
                  {t.type === 'Income' ? '+' : '-'} {formatCurrency(t.amount)}
                </p>
                <p className="text-[10px] text-muted-foreground truncate max-w-[100px]">{t.description}</p>
              </div>
            </div>
          ))
        ) : (
          <div className="py-10 text-center space-y-2">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
              <Search className="w-8 h-8 text-muted-foreground/30" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">Belum ada transaksi</p>
          </div>
        )}
      </div>
    </div>
  )
}
