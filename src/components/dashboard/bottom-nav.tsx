"use client"

import { Home, ArrowLeftRight, Zap, Clock, User } from "lucide-react"
import { cn } from "@/lib/utils"

interface BottomNavProps {
  activeTab: string
  setActiveTab: (tab: string) => void
  onInternalTransactionClick: () => void
}

export function BottomNav({ activeTab, setActiveTab, onInternalTransactionClick }: BottomNavProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#121212]/95 backdrop-blur-xl border-t border-white/5 h-20 px-4 flex items-center justify-between pb-safe">
      <NavItem 
        id="home" 
        icon={Home} 
        label="Home" 
        isActive={activeTab === 'home'} 
        onClick={() => setActiveTab('home')} 
      />
      <NavItem 
        id="layanan" 
        icon={ArrowLeftRight} 
        label="Layanan" 
        isActive={activeTab === 'layanan'} 
        onClick={() => setActiveTab('layanan')} 
      />
      
      {/* Central Transaction Button */}
      <div className="relative -top-5">
        <button 
          onClick={onInternalTransactionClick}
          className="w-16 h-16 bg-[#00bfa5] rounded-full flex items-center justify-center shadow-[0_8px_20px_rgba(0,191,165,0.4)] border-4 border-[#121212] active:scale-90 transition-transform group"
          title="Transaksi Internal"
        >
          <Zap className="w-8 h-8 text-white group-hover:scale-110 transition-transform" />
        </button>
      </div>

      <NavItem 
        id="mutasi" 
        icon={Clock} 
        label="Mutasi" 
        isActive={activeTab === 'mutasi'} 
        onClick={() => setActiveTab('mutasi')} 
      />
      <NavItem 
        id="akun" 
        icon={User} 
        label="Akun" 
        isActive={activeTab === 'akun'} 
        onClick={() => setActiveTab('akun')} 
      />
    </div>
  )
}

function NavItem({ id, icon: Icon, label, isActive, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center w-16 h-full space-y-1 transition-colors",
        isActive ? "text-[#00bfa5]" : "text-muted-foreground"
      )}
    >
      <Icon className={cn("w-6 h-6", isActive && "fill-current/10")} />
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  )
}
