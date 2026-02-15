"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Wallet, Landmark, ArrowUpRight, ArrowDownLeft } from "lucide-react"

interface BalanceCardProps {
  cashBalance: number
  digitalBalance: number
}

export function BalanceCard({ cashBalance, digitalBalance }: BalanceCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="overflow-hidden border-l-4 border-l-primary shadow-md">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">Physical Cash Balance</CardTitle>
          <div className="p-2 rounded-full bg-primary/10">
            <Landmark className="w-4 h-4 text-primary" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(cashBalance)}</div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center">
            <span className="text-green-600 flex items-center mr-1">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              Active
            </span>
            Funds in drawer
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-l-4 border-l-secondary shadow-md">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">Digital Wallet Balance</CardTitle>
          <div className="p-2 rounded-full bg-secondary/10">
            <Wallet className="w-4 h-4 text-secondary" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(digitalBalance)}</div>
          <p className="text-xs text-muted-foreground mt-1 flex items-center">
            <span className="text-blue-600 flex items-center mr-1">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              Sync
            </span>
            Brilink Application Funds
          </p>
        </CardContent>
      </Card>
    </div>
  )
}