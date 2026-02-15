"use client"

import { useMemo } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Transaction } from "@/lib/types"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

interface SummaryChartProps {
  transactions: Transaction[]
}

export function SummaryChart({ transactions }: SummaryChartProps) {
  const chartData = useMemo(() => {
    const dailyData: Record<string, { income: number; expense: number }> = {}
    
    // Last 7 days
    const today = new Date()
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const dateStr = d.toLocaleDateString('en-US', { weekday: 'short' })
      dailyData[dateStr] = { income: 0, expense: 0 }
    }

    transactions.forEach(t => {
      const dateStr = new Date(t.date).toLocaleDateString('en-US', { weekday: 'short' })
      if (dailyData[dateStr]) {
        if (t.type === 'Income') dailyData[dateStr].income += t.amount
        else dailyData[dateStr].expense += t.amount
      }
    })

    return Object.entries(dailyData).map(([name, data]) => ({
      name,
      income: data.income,
      expense: data.expense
    }))
  }, [transactions])

  const chartConfig = {
    income: {
      label: "Income",
      color: "hsl(var(--primary))",
    },
    expense: {
      label: "Expense",
      color: "hsl(var(--secondary))",
    },
  }

  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="text-lg">Cash Flow Summary</CardTitle>
        <CardDescription>Daily performance overview for the last 7 days</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ChartContainer config={chartConfig}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tickFormatter={(value) => `${value / 1000}k`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="var(--color-expense)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  )
}