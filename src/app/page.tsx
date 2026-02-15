"use client"

import { useState, useEffect } from "react"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { TransactionForm } from "@/components/dashboard/transaction-form"
import { SummaryChart } from "@/components/dashboard/summary-chart"
import { TransactionList } from "@/components/dashboard/transaction-list"
import { Transaction, BalanceState } from "@/lib/types"
import { LayoutDashboard, TrendingUp, History, Settings, LogOut } from "lucide-react"

// Initial dummy data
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
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS)
  const [balances, setBalances] = useState<BalanceState>({
    cash: 5000000,
    digital: 12500000
  })

  // Recalculate balances whenever transactions change
  useEffect(() => {
    let cashChange = 0
    let digitalChange = 0

    // This is simplified; in real app we'd have a starting balance
    // For this demo, let's just use the logic to update current state
  }, [transactions])

  const handleAddTransaction = (data: any) => {
    const newTransaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      ...data
    }

    setTransactions(prev => [newTransaction, ...prev])

    // Update balances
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
    <div className="flex min-h-screen bg-background">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-border p-6 space-y-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="bg-primary rounded-lg p-2">
            <TrendingUp className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-primary">BriCashFlow</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary/10 text-primary font-medium">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted/50 transition-colors">
            <History className="w-5 h-5" />
            Transactions
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted/50 transition-colors">
            <TrendingUp className="w-5 h-5" />
            Reports
          </a>
          <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted/50 transition-colors">
            <Settings className="w-5 h-5" />
            Settings
          </a>
        </nav>

        <div className="pt-8 border-t">
          <button className="flex items-center gap-3 px-4 py-3 w-full text-destructive hover:bg-destructive/5 rounded-lg transition-colors">
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-8">
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Agent Overview</h2>
              <p className="text-muted-foreground">Manage your Brilink cash flow efficiently.</p>
            </div>
            <div className="flex items-center gap-2 text-sm bg-white border rounded-full px-4 py-2 shadow-sm">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Live Sync Active
            </div>
          </header>

          <BalanceCard 
            cashBalance={balances.cash} 
            digitalBalance={balances.digital} 
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <TransactionForm onAddTransaction={handleAddTransaction} />
            </div>
            <div className="lg:col-span-2">
              <SummaryChart transactions={transactions} />
            </div>
          </div>

          <section>
            <TransactionList transactions={transactions} />
          </section>
        </div>
      </main>
    </div>
  )
}