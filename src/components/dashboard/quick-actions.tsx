
"use client"

import { 
  Landmark, 
  Banknote, 
  CreditCard, 
  Monitor, 
  UserSquare2
} from "lucide-react"

const ACTIONS = [
  { icon: Landmark, label: 'Transfer Bank' },
  { icon: Banknote, label: 'Tarik Tunai' },
  { icon: CreditCard, label: 'E-MONEY' },
  { icon: Monitor, label: 'Mini ATM' },
  { icon: UserSquare2, label: 'KJP Plus' },
]

export function QuickActions() {
  return (
    <div className="grid grid-cols-5 gap-1">
      {ACTIONS.map((action, index) => (
        <button 
          key={index} 
          className="flex flex-col items-center space-y-2 group"
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[1.25rem] bg-[#1e1e1e] flex items-center justify-center text-[#00bfa5] border border-white/5 shadow-inner transition-transform active:scale-95">
            <action.icon className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <span className="text-[9px] font-bold text-muted-foreground text-center leading-tight">
            {action.label}
          </span>
        </button>
      ))}
    </div>
  )
}
