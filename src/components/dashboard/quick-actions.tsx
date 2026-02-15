"use client"

import { 
  Landmark, 
  Banknote, 
  CreditCard, 
  Monitor, 
  QrCode, 
  UserSquare2
} from "lucide-react"

const ACTIONS = [
  { icon: Landmark, label: 'Transfer Bank' },
  { icon: Banknote, label: 'Tarik Tunai' },
  { icon: CreditCard, label: 'E-MONEY' },
  { icon: Monitor, label: 'Mini ATM' },
  { icon: QrCode, label: 'VA Payment' },
  { icon: UserSquare2, label: 'KJP Plus' },
]

export function QuickActions() {
  return (
    <div className="grid grid-cols-3 gap-y-8">
      {ACTIONS.map((action, index) => (
        <button key={index} className="flex flex-col items-center space-y-3 group">
          <div className="w-16 h-16 rounded-[1.25rem] bg-[#1e1e1e] flex items-center justify-center text-[#00bfa5] border border-white/5 shadow-inner transition-transform active:scale-95">
            <action.icon className="w-7 h-7" />
          </div>
          <span className="text-[11px] font-bold text-muted-foreground whitespace-nowrap">{action.label}</span>
        </button>
      ))}
    </div>
  )
}
