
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
  X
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
    if (!db) return null
    return query(collection(db, "agent_accounts", SHARED_AGENT_ID, "cash_accounts"))
  }, [db])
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
          <h1 className="text-xl font-bold">Akun Kas</h1>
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
        <p className="text-xs text-muted-foreground px-2">Klik akun untuk melihat riwayat mutasi</p>
        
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
      </main>

      {/* Mutation History Sheet - Full Screen */}
      <Sheet open={!!viewingMutationAccount} onOpenChange={(open) => !open && setViewingMutationAccount(null)}>
        <SheetContent side="bottom" className="h-full w-full bg-[#121212] border-none text-white p-0 overflow-hidden flex flex-col">
          {/* Accessibility Header (Hidden Visually) */}
          <SheetHeader className="sr-only">
            <SheetTitle>Riwayat Mutasi: {viewingMutationAccount?.name}</SheetTitle>
            <SheetDescription>Daftar riwayat transaksi keluar dan masuk pada akun ini.</SheetDescription>
          </SheetHeader>

          {/* Custom Header for Full Screen */}
          <div className="sticky top-0 z-50 px-6 py-6 flex items-center justify-between bg-[#121212]/95 backdrop-blur-md border-b border-white/5">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setViewingMutationAccount(null)}
                className="p-2 hover:bg-white/5 rounded-full transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold truncate">Mutasi: {viewingMutationAccount?.name}</h1>
            </div>
            <button 
              onClick={() => setViewingMutationAccount(null)}
              className="p-2 hover:bg-white/5 rounded-full text-muted-foreground transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            {/* Account Info Summary */}
            <div className="flex justify-between items-center p-5 bg-white/5 rounded-3xl border border-white/5 shadow-sm">
              <div>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-1">Saldo Terkini</p>
                <p className="text-2xl font-bold text-[#00bfa5]">{viewingMutationAccount ? formatCurrency(viewingMutationAccount.balance) : '-'}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-1">Tipe Akun</p>
                <span className="text-xs font-bold uppercase bg-white/10 px-3 py-1 rounded-full">
                  {viewingMutationAccount?.type}
                </span>
              </div>
            </div>

            {/* List of Mutations */}
            <div className="space-y-4">
              <h2 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase px-1">Daftar Transaksi</h2>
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
  
  // Query for transactions
  const txQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(
      collection(db, "agent_accounts", SHARED_AGENT_ID, "transactions"),
      orderBy("date", "desc")
    )
  }, [db, accountId])

  const { data: allTransactions, isLoading } = useCollection<Transaction>(txQuery)

  const accountTransactions = allTransactions?.filter(tx => 
    tx.fromAccountId === accountId || tx.toAccountId === accountId
  ) || []

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 opacity-50">
        <Loader2 className="w-8 h-8 animate-spin text-[#00bfa5]" />
        <p className="mt-4 text-sm">Memuat mutasi...</p>
      </div>
    )
  }

  if (accountTransactions.length === 0) {
    return (
      <div className="py-20 text-center space-y-4 opacity-50">
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto">
          <Search className="w-8 h-8" />
        </div>
        <p className="text-sm font-medium">Belum ada riwayat mutasi.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {accountTransactions.map((tx) => {
        const isOutflow = tx.fromAccountId === accountId
        
        return (
          <div key={tx.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 active:bg-white/10 transition-colors">
            <div className="flex items-center gap-4">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center",
                isOutflow ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"
              )}>
                {isOutflow ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-sm font-bold">{tx.serviceType}</p>
                <p className="text-[10px] text-muted-foreground uppercase font-bold">
                  {format(new Date(tx.date), "dd MMM, HH:mm")} • {tx.recordedBy}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={cn(
                "text-sm font-bold",
                isOutflow ? "text-white" : "text-green-400"
              )}>
                {isOutflow ? "-" : "+"} {new Intl.NumberFormat('id-ID').format(isOutflow ? tx.amount : tx.netAmount)}
              </p>
              <p className="text-[10px] text-muted-foreground italic truncate max-w-[120px]">
                {tx.description}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
