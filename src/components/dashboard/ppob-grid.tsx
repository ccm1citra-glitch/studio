"use client"

import { 
  Smartphone, 
  Signal, 
  Zap, 
  FileText, 
  Droplets, 
  Wifi, 
  HeartPulse, 
  CreditCard 
} from "lucide-react"

const ITEMS = [
  { icon: Smartphone, label: 'Pulsa' },
  { icon: Signal, label: 'Paket Data' },
  { icon: Zap, label: 'Token Listrik' },
  { icon: FileText, label: 'Tagihan PLN' },
  { icon: Droplets, label: 'PDAM' },
  { icon: Wifi, label: 'WIFI' },
  { icon: HeartPulse, label: 'BPJS' },
  { icon: CreditCard, label: 'Cicilan' },
]

export function PPOBGrid() {
  return (
    <div className="grid grid-cols-4 gap-y-8">
      {ITEMS.map((item, index) => (
        <button key={index} className="flex flex-col items-center space-y-2 group active:opacity-70 transition-opacity">
          <item.icon className="w-6 h-6 text-white/90" />
          <span className="text-[10px] font-medium text-muted-foreground">{item.label}</span>
        </button>
      ))}
    </div>
  )
}
