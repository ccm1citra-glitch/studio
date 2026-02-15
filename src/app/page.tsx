"use client"

import { useState } from "react"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { TransactionForm } from "@/components/dashboard/transaction-form"
import { TransactionList } from "@/components/dashboard/transaction-list"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { BottomNav } from "@/components/dashboard/bottom-nav"
import { Transaction, BalanceState } from "@/lib/types"
import { Bell, User, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog"

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: '1',
    date: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    amount: 500000,
    type: 'Income',
    service: 'Cash Deposit',
    wallet: 'Cash',
    description: 'Setoran tunai Nasabah Budi'
  },
  {
    id: '2',
    date: new Date(Date.now() - 3600000 * 24 * 1).toISOString(),
    amount: 250000,
    type: 'Expense',
    service: 'Bank Transfer',
    wallet: 'Digital',
    description: 'Transfer ke Bank Mandiri'
  },
  {
    id: '3',
    date: new Date(Date.now() - 3600000 * 5).toISOString(),
    amount: 150000,
    type: 'Income',
    service: 'Top Up',
    wallet: 'Digital',
    description: 'Topup Dana'
  },
  {
    id: '4',
    date: new Date().toISOString(),
    amount: 1000000,
    type: 'Income',
    service: 'Cash Withdrawal',
    wallet: 'Cash',
    description: 'Tarik tunai'
  }
]

export default function Home() {
  const [activeTab, setActiveTab] = useState('home')
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS)
  const [balances, setBalances] = useState<BalanceState>({
    cash: 5250000,
    digital: 12750000
  })

  const handleAddTransaction = (data: any) => {
    const newTransaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      ...data
    }

    setTransactions(prev => [newTransaction, ...prev])

    setBalances(prev => {
      const isIncome = data.type === 'Income'
      const amount = data.amount
      
      if (data.wallet === 'Cash') {
        return { ...prev, cash: isIncome ? prev.cash + amount : prev.cash - amount }
      } else {
        return { ...prev, digital: isIncome ? prev.digital + amount : prev.digital - amount }
      }
    })
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 pb-20">
      {/* App Bar */}
      <header className="sticky top-0 z-40 bg-white px-6 py-4 flex items-center justify-between border-b border-border/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="text-primary w-6 h-6" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-foreground">Halo, Agen Brilink</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">Mitra Utama</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="relative p-2 rounded-full hover:bg-muted transition-colors">
            <Bell className="w-5 h-5 text-muted-foreground" />
            <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full border-2 border-white"></span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 space-y-6">
        {/* Balance Section */}
        <section className="px-6 pt-6">
          <BalanceCard 
            cashBalance={balances.cash} 
            digitalBalance={balances.digital} 
          />
        </section>

        {/* Quick Actions Section */}
        <section className="px-6">
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-border/40">
            <QuickActions />
          </div>
        </section>

        {/* Floating Add Button for Mobile Feel */}
        <div className="px-6">
          <Dialog>
            <DialogTrigger asChild>
              <Button className="w-full h-12 rounded-2xl shadow-lg bg-primary hover:bg-primary/90 flex items-center justify-center gap-2 font-bold text-base">
                <Plus className="w-5 h-5" />
                Input Transaksi Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] rounded-3xl">
              <DialogHeader>
                <DialogTitle>Catat Transaksi</DialogTitle>
              </DialogHeader>
              <TransactionForm onAddTransaction={handleAddTransaction} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Transactions Section */}
        <section className="px-6 pb-4">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-border/40">
            <TransactionList transactions={transactions} />
          </div>
        </section>
      </main>

      {/* Navigation Bar */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}
