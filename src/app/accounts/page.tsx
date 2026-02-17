"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { 
  useUser, 
  useFirestore, 
  useCollection, 
  useDoc,
  useMemoFirebase,
  deleteDocumentNonBlocking
} from "@/firebase"
import { collection, doc, query, orderBy } from "firebase/firestore"
import { 
  ArrowLeft, 
  Plus, 
  Wallet, 
  Banknote, 
  CreditCard, 
  Smartphone, 
  Store,
  MoreVertical,
  Trash2,
  Pencil,
  Loader2,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  History,
  X,
  Calendar,
  Zap,
  Tag
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { AccountForm } from "@/components/accounts/account-form"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { CashAccount, Transaction } from "@/lib/types"
import { format } from "date-fns"

const SHARED_AGENT_ID = "shared-agent-001"

export default function CashAccountsPage() {
  const router = useRouter()
  const { user } = useUser()
  const db = useFirestore()
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<CashAccount | null>(null)
  const [viewingMutationAccount, setViewingMutationAccount] = useState<CashAccount | null>(null)

  // Fetch User Profile for Role check
  const userRef = useMemoFirebase(() => {
    if (!db || !user) return null
    return doc(db, "users", user.uid)
  }, [db, user])
  const { data: userProfile } = useDoc(userRef)
  const isAdmin = userProfile?.role === 'admin'

  // Fetch Cash Accounts
  const accountsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(collection(db, "agent_accounts", SHARED_AGENT_ID, "cash_accounts"))
  }, [db, user])
  const { data: accounts, isLoading } = useCollection<CashAccount>(accountsQuery)

  const handleDelete = (accountId: string) => {
    if (!db || !isAdmin) return
    if (confirm("Hapus akun kas ini?")) {
      deleteDocumentNonBlocking(doc(db, "agent_accounts", SHARED_AGENT_ID, "cash_accounts", accountId))
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'cash': return Banknote
      case 'bank': return Store
      case 'ewallet': return Smartphone
      case 'ppob': return CreditCard
      case 'merchant': return Store
      default: return Wallet
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#121212] text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 px-6 py-6 flex items-center justify-between bg-[#121212]/95 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.back()}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold text-white/90">Pengaturan Akun</h1>
        </div>

        {isAdmin && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white rounded-xl gap-2 font-bold px-4">
                <Plus className="w-5 h-5" />
                Tambah
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#1e1e1e] border-white/10 text-white max-w-[95vw] sm:max-w-md rounded-3xl">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">Tambah Akun Kas</DialogTitle>
              </DialogHeader>
              <AccountForm 
                onSuccess={() => setIsAddOpen(false)} 
                agentAccountId={SHARED_AGENT_ID}
              />
            </DialogContent>
          </Dialog>
        )}
      </header>

      <main className="flex-1 p-6 space-y-6">
        
        {isAdmin && (
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => router.push('/accounts/automation')}
              className="bg-[#00bfa5]/10 border border-[#00bfa5]/20 p-5 rounded-3xl flex flex-col items-center justify-center gap-3 transition-all hover:bg-[#00bfa5]/15"
            >
              <div className="w-12 h-12 bg-[#00bfa5] rounded-2xl flex items-center justify-center text-white shadow-[0_4px_12px_rgba(0,191,165,0.3)]">
                <Zap className="w-6 h-6" />
              </div>
              <div className="text-center">
                <h3 className="font-black text-sm text-[#00bfa5]">Automasi</h3>
                <p className="text-[8px] text-muted-foreground uppercase font-bold tracking-widest mt-0.5">Pemetaan Bank</p>
              </div>
            </button>

            <button 
              onClick={() => router.push('/accounts/fees')}
              className="bg-blue-500/10 border border-blue-500/20 p-5 rounded-3xl flex flex-col items-center justify-center gap-3 transition-all hover:bg-blue-500/15"
            >
              <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center text-white shadow-[0_4px_12px_rgba(59,130,246,0.3)]">
                <Tag className="w-6 h-6" />
              </div>
              <div className="text-center">
                <h3 className="font-black text-sm text-blue-400">Tarif Jasa</h3>
                <p className="text-[8px] text-muted-foreground uppercase font-bold tracking-widest mt-0.5">Automasi Biaya</p>
              </div>
            </button>
          </div>
        )}

        <div className="space-y-4">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Daftar Akun Kas</p>
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-50">
              <Loader2 className="w-8 h-8 animate-spin text-[#00bfa5]" />
              <p className="mt-4 text-sm">Memuat akun...</p>
            </div>
          ) : accounts && accounts.length > 0 ? (
            <div className="grid gap-4">
              {accounts.map((account) => {
                const Icon = getAccountIcon(account.type)
                return (
                  <div 
                    key={account.id}
                    onClick={() => setViewingMutationAccount(account)}
                    className="bg-[#1e1e1e] border border-white/5 p-5 rounded-3xl flex items-center justify-between group transition-all hover:border-[#00bfa5]/30 cursor-pointer active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center",
                        account.type === 'cash' ? "bg-[#00695c]/20 text-[#00bfa5]" : "bg-blue-500/10 text-blue-400"
                      )}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm">{account.name}</h3>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                          {account.type} {account.mdrRate ? `• MDR ${account.mdrRate * 100}%` : ''}
                        </p>
                        <p className="text-sm font-bold text-[#00bfa5] mt-1">
                          {formatCurrency(account.balance)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      {isAdmin && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <button className="p-2 hover:bg-white/5 rounded-full text-muted-foreground">
                              <MoreVertical className="w-5 h-5" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-[#1e1e1e] border-white/10 text-white rounded-2xl p-1 min-w-[140px]">
                            <DropdownMenuItem 
                              className="rounded-xl gap-2 focus:bg-white/5 focus:text-white"
                              onClick={(e) => {
                                e.stopPropagation()
                                setEditingAccount(account)
                              }}
                            >
                              <Pencil className="w-4 h-4" />
                              Edit Akun
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="rounded-xl gap-2 text-red-400 focus:bg-red-500/10 focus:text-red-400"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDelete(account.id)
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                              Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="py-20 text-center space-y-4">
              <div className="w-20 h-20 bg-[#1e1e1e] rounded-full flex items-center justify-center mx-auto border border-white/5">
                <Wallet className="w-10 h-10 text-muted-foreground/30" />
              </div>
              <div className="space-y-1">
                <p className="font-bold">Belum Ada Akun Kas</p>
                <p className="text-xs text-muted-foreground max-w-[200px] mx-auto">
                  {isAdmin 
                    ? "Tambahkan akun kas baru (Bank, E-Wallet, atau Tunai) untuk mulai mencatat."
                    : "Minta Administrator untuk menambahkan akun kas."}
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mutation History Sheet - Full Screen Minimalist */}
      <Sheet open={!!viewingMutationAccount} onOpenChange={(open) => !open && setViewingMutationAccount(null)}>
        <SheetContent side="bottom" className="h-full w-full bg-[#0a0a0a] border-none text-white p-0 overflow-hidden flex flex-col">
          <SheetHeader className="sr-only">
            <SheetTitle>Riwayat Mutasi: {viewingMutationAccount?.name}</SheetTitle>
            <SheetDescription>Daftar riwayat transaksi keluar dan masuk pada akun ini.</SheetDescription>
          </SheetHeader>

          {/* Header Minimalist */}
          <div className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/5">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setViewingMutationAccount(null)}
                className="p-1.5 hover:bg-white/5 rounded-full transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white/70" />
              </button>
              <div>
                <h2 className="text-base font-bold leading-tight truncate max-w-[200px]">{viewingMutationAccount?.name}</h2>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">{viewingMutationAccount?.type}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">Saldo Saat Ini</p>
              <p className="text-lg font-bold text-[#00bfa5]">
                {viewingMutationAccount ? formatCurrency(viewingMutationAccount.balance) : '-'}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">Riwayat Transaksi</h3>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-bold bg-white/5 px-2 py-1 rounded-md">
                  <Calendar className="w-3 h-3" />
                  Semua Waktu
                </div>
              </div>
              <MutationList accountId={viewingMutationAccount?.id || ""} />
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Edit Dialog */}
      <Dialog open={!!editingAccount} onOpenChange={(open) => !open && setEditingAccount(null)}>
        <DialogContent className="bg-[#1e1e1e] border-white/10 text-white max-w-[95vw] sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Edit Akun Kas</DialogTitle>
          </DialogHeader>
          {editingAccount && (
            <AccountForm 
              initialData={editingAccount}
              onSuccess={() => setEditingAccount(null)} 
              agentAccountId={SHARED_AGENT_ID}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MutationList({ accountId }: { accountId: string }) {
  const db = useFirestore()
  const { user } = useUser()
  
  // Query for transactions
  const txQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(
      collection(db, "agent_accounts", SHARED_AGENT_ID, "transactions"),
      orderBy("date", "desc")
    )
  }, [db, user, accountId])

  const { data: allTransactions, isLoading } = useCollection<Transaction>(txQuery)

  const accountTransactions = allTransactions?.filter(tx => 
    tx.fromAccountId === accountId || tx.toAccountId === accountId
  ) || []

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 opacity-50">
        <Loader2 className="w-6 h-6 animate-spin text-[#00bfa5]" />
        <p className="mt-3 text-xs text-muted-foreground">Menarik data transaksi...</p>
      </div>
    )
  }

  if (accountTransactions.length === 0) {
    return (
      <div className="py-20 text-center space-y-4 opacity-50">
        <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto">
          <Search className="w-6 h-6 text-muted-foreground" />
        </div>
        <p className="text-xs font-medium text-muted-foreground">Belum ada aktivitas mutasi.</p>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {accountTransactions.map((tx) => {
        const isOutflow = tx.fromAccountId === accountId
        
        return (
          <div key={tx.id} className="group flex items-center justify-between p-3 bg-white/[0.02] hover:bg-white/[0.05] border-b border-white/5 transition-colors cursor-default">
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                isOutflow ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"
              )}>
                {isOutflow ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownLeft className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold truncate">{tx.serviceType}</p>
                  <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded text-white/50 font-bold uppercase shrink-0">
                    {tx.recordedBy.split(' ')[0]}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase">
                    {format(new Date(tx.date), "dd/MM HH:mm")}
                  </p>
                  {tx.description && (
                    <p className="text-[10px] text-muted-foreground italic truncate max-w-[150px]">
                      • {tx.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className={cn(
                "text-sm font-bold tabular-nums",
                isOutflow ? "text-white" : "text-[#00bfa5]"
              )}>
                {isOutflow ? "-" : "+"} {new Intl.NumberFormat('id-ID').format(isOutflow ? tx.amount : tx.netAmount)}
              </p>
              {tx.fee > 0 && (
                <p className="text-[9px] text-red-400/70 font-bold">
                  Biaya: -{new Intl.NumberFormat('id-ID').format(tx.fee)}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
