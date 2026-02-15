"use client"

import { 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  RefreshCcw, 
  CreditCard, 
  Smartphone, 
  MoreHorizontal,
  Wallet,
  ReceiptText
} from "lucide-react"

interface ActionItem {
  icon: any
  label: string
  color: string
}

const ACTIONS: ActionItem[] = [
  { icon: ArrowUpFromLine, label: 'Tarik Tunai', color: 'bg-blue-100 text-blue-600' },
  { icon: ArrowDownToLine, label: 'Setor Tunai', color: 'bg-green-100 text-green-600' },
  { icon: RefreshCcw, label: 'Transfer', color: 'bg-orange-100 text-orange-600' },
  { icon: Smartphone, label: 'Top Up', color: 'bg-purple-100 text-purple-600' },
  { icon: ReceiptText, label: 'Tagihan', color: 'bg-red-100 text-red-600' },
  { icon: Wallet, label: 'E-Wallet', color: 'bg-cyan-100 text-cyan-600' },
  { icon: CreditCard, label: 'Kartu', color: 'bg-indigo-100 text-indigo-600' },
  { icon: MoreHorizontal, label: 'Lainnya', color: 'bg-gray-100 text-gray-600' },
]

export function QuickActions() {
  return (
    <div className="grid grid-cols-4 gap-y-6 py-4">
      {ACTIONS.map((action, index) => (
        <button key={index} className="flex flex-col items-center space-y-2 group">
          <div className={`p-3 rounded-2xl ${action.color} transition-transform group-active:scale-95`}>
            <action.icon className="w-6 h-6" />
          </div>
          <span className="text-xs font-medium text-foreground">{action.label}</span>
        </button>
      ))}
    </div>
  )
}
