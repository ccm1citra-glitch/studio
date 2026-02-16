"use client"

import { useState, useRef, useEffect } from "react"
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle,
  SheetDescription 
} from "@/components/ui/sheet"
import { CashAccount, Transaction } from "@/lib/types"
import { 
  Zap, 
  ArrowUpRight, 
  ArrowDownLeft, 
  RefreshCw, 
  ArrowLeftRight,
  ArrowLeft,
  ChevronRight,
  Loader2,
  Search,
  Check,
  X
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage,
  FormDescription 
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { useFirestore, useUser, updateDocumentNonBlocking } from "@/firebase"
import { doc } from "firebase/firestore"
import { useToast } from "@/hooks/use-toast"
import { ScrollArea } from "@/components/ui/scroll-area"

type InternalTxType = 'inject' | 'deposit' | 'adjustment' | 'transfer'

interface InternalTransactionsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: CashAccount[]
  agentAccountId: string
}

export function InternalTransactionsSheet({ open, onOpenChange, accounts, agentAccountId }: InternalTransactionsSheetProps) {
  const [selectedType, setSelectedType] = useState<InternalTxType | null>(null)

  const handleClose = () => {
    setSelectedType(null)
    onOpenChange(false)
  }

  const renderContent = () => {
    switch (selectedType) {
      case 'inject': return <InjectForm accounts={accounts} onBack={() => setSelectedType(null)} onSuccess={handleClose} agentAccountId={agentAccountId} />
      case 'deposit': return <DepositForm accounts={accounts} onBack={() => setSelectedType(null)} onSuccess={handleClose} agentAccountId={agentAccountId} />
      case 'adjustment': return <AdjustmentForm accounts={accounts} onBack={() => setSelectedType(null)} onSuccess={handleClose} agentAccountId={agentAccountId} />
      case 'transfer': return <TransferForm accounts={accounts} onBack={() => setSelectedType(null)} onSuccess={handleClose} agentAccountId={agentAccountId} />
      default: return (
        <div className="flex-1 px-6 py-6 overflow-y-auto">
          <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto">
            <MenuButton 
              icon={Zap} 
              label="Suntik Saldo" 
              description="Tambah saldo teknis"
              color="bg-yellow-500/10 text-yellow-500"
              onClick={() => setSelectedType('inject')}
            />
            <MenuButton 
              icon={ArrowUpRight} 
              label="Setor Kas" 
              description="Setor saldo keluar"
              color="bg-red-500/10 text-red-500"
              onClick={() => setSelectedType('deposit')}
            />
            <MenuButton 
              icon={RefreshCw} 
              label="Penyesuaian" 
              description="Sinkronkan selisih"
              color="bg-blue-500/10 text-blue-500"
              onClick={() => setSelectedType('adjustment')}
            />
            <MenuButton 
              icon={ArrowLeftRight} 
              label="Pindah Saldo" 
              description="Antar akun kas"
              color="bg-[#00bfa5]/10 text-[#00bfa5]"
              onClick={() => setSelectedType('transfer')}
            />
          </div>
        </div>
      )
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-full w-full bg-[#0a0a0a] border-none text-white p-0 overflow-hidden flex flex-col">
        <SheetHeader className="sr-only">
          <SheetTitle>Transaksi Internal</SheetTitle>
          <SheetDescription>Kelola arus dana teknis dan operasional agen.</SheetDescription>
        </SheetHeader>

        {/* Custom Full Screen Header */}
        <div className="px-6 py-4 flex items-center justify-between bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => selectedType ? setSelectedType(null) : handleClose()}
              className="p-1.5 hover:bg-white/5 rounded-full transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-white/70" />
            </button>
            <div>
              <h2 className="text-lg font-bold leading-tight">Transaksi Internal</h2>
              <p className="text-[10px] text-[#00bfa5] uppercase tracking-widest font-bold">Operasional Agen</p>
            </div>
          </div>
          <button 
            onClick={handleClose}
            className="p-2 hover:bg-white/5 rounded-full text-white/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {renderContent()}
      </SheetContent>
    </Sheet>
  )
}

function MenuButton({ icon: Icon, label, description, color, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-center p-6 bg-[#1e1e1e] hover:bg-white/5 border border-white/5 rounded-[2rem] transition-all active:scale-95 text-center group"
    >
      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform", color)}>
        <Icon className="w-7 h-7" />
      </div>
      <span className="text-base font-bold block">{label}</span>
      <span className="text-xs text-muted-foreground leading-tight mt-1">{description}</span>
    </button>
  )
}

// --- FORMS ---

function InjectForm({ accounts, onBack, onSuccess, agentAccountId }: any) {
  const db = useFirestore()
  const { user } = useUser()
  const { toast } = useToast()
  const form = useForm<z.infer<typeof baseSchema>>({
    resolver: zodResolver(baseSchema),
    defaultValues: { accountId: "", amount: 0 }
  })

  const onSubmit = (values: z.infer<typeof baseSchema>) => {
    if (!db || !user) return
    const account = accounts.find((a: any) => a.id === values.accountId)
    if (!account) return

    updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", account.id), {
      balance: account.balance + values.amount
    })

    recordTx(db, agentAccountId, {
      amount: values.amount,
      fee: 0,
      netAmount: values.amount,
      type: 'Income',
      serviceType: 'Suntik Saldo',
      toAccountId: account.id,
      description: `Suntik saldo ke ${account.name}`,
      recordedBy: user.displayName || 'System'
    })

    toast({ title: "Berhasil", description: `Saldo ${account.name} berhasil ditambahkan.` })
    onSuccess()
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-md mx-auto">
          <FormHeader title="Suntik Saldo" />
          <AccountSelect control={form.control} name="accountId" accounts={accounts} />
          <CurrencyInput control={form.control} name="amount" label="Jumlah Suntik" />
          <Button type="submit" className="w-full h-14 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-2xl text-lg shadow-lg">Proses Suntik</Button>
        </form>
      </Form>
    </div>
  )
}

function DepositForm({ accounts, onBack, onSuccess, agentAccountId }: any) {
  const db = useFirestore()
  const { user } = useUser()
  const { toast } = useToast()
  const form = useForm<z.infer<typeof baseSchema>>({
    resolver: zodResolver(baseSchema),
    defaultValues: { accountId: "", amount: 0 }
  })

  const onSubmit = (values: z.infer<typeof baseSchema>) => {
    if (!db || !user) return
    const account = accounts.find((a: any) => a.id === values.accountId)
    if (!account || account.balance < values.amount) {
      toast({ variant: "destructive", title: "Saldo tidak cukup" })
      return
    }

    updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", account.id), {
      balance: account.balance - values.amount
    })

    recordTx(db, agentAccountId, {
      amount: values.amount,
      fee: 0,
      netAmount: values.amount,
      type: 'Expense',
      serviceType: 'Setor Kas',
      fromAccountId: account.id,
      description: `Setor kas dari ${account.name}`,
      recordedBy: user.displayName || 'System'
    })

    toast({ title: "Berhasil", description: `Saldo ${account.name} berhasil disetorkan.` })
    onSuccess()
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-md mx-auto">
          <FormHeader title="Setor Kas" />
          <AccountSelect control={form.control} name="accountId" accounts={accounts} />
          <CurrencyInput control={form.control} name="amount" label="Jumlah Setoran" />
          <Button type="submit" className="w-full h-14 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl text-lg shadow-lg">Proses Setor</Button>
        </form>
      </Form>
    </div>
  )
}

function AdjustmentForm({ accounts, onBack, onSuccess, agentAccountId }: any) {
  const db = useFirestore()
  const { user } = useUser()
  const { toast } = useToast()
  const form = useForm<z.infer<typeof adjustmentSchema>>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { accountId: "", amount: 0, reason: "" }
  })

  const onSubmit = (values: z.infer<typeof adjustmentSchema>) => {
    if (!db || !user) return
    const account = accounts.find((a: any) => a.id === values.accountId)
    if (!account) return

    updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", account.id), {
      balance: values.amount
    })

    const diff = values.amount - account.balance
    recordTx(db, agentAccountId, {
      amount: Math.abs(diff),
      fee: 0,
      netAmount: Math.abs(diff),
      type: diff > 0 ? 'Income' : 'Expense',
      serviceType: 'Penyesuaian Saldo',
      [diff > 0 ? 'toAccountId' : 'fromAccountId']: account.id,
      description: `Adj: ${values.reason} (Dari ${account.balance} ke ${values.amount})`,
      recordedBy: user.displayName || 'System'
    })

    toast({ title: "Berhasil", description: "Penyesuaian saldo berhasil dicatat." })
    onSuccess()
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-md mx-auto">
          <FormHeader title="Penyesuaian Saldo" />
          <AccountSelect control={form.control} name="accountId" accounts={accounts} />
          <CurrencyInput control={form.control} name="amount" label="Saldo Riil (Tujuan)" />
          <FormField
            control={form.control}
            name="reason"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs uppercase font-bold text-muted-foreground tracking-widest">Alasan Penyesuaian</FormLabel>
                <FormControl>
                  <Input placeholder="Contoh: Biaya Admin Bank / Bunga" className="h-14 bg-white/5 border-white/10 rounded-2xl" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full h-14 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-2xl text-lg shadow-lg">Simpan Penyesuaian</Button>
        </form>
      </Form>
    </div>
  )
}

function TransferForm({ accounts, onBack, onSuccess, agentAccountId }: any) {
  const db = useFirestore()
  const { user } = useUser()
  const { toast } = useToast()
  const form = useForm<z.infer<typeof transferSchema>>({
    resolver: zodResolver(transferSchema),
    defaultValues: { fromAccountId: "", toAccountId: "", amount: 0, fee: 0, feeSource: "sender" }
  })

  const onSubmit = (values: z.infer<typeof transferSchema>) => {
    if (!db || !user) return
    const fromAcc = accounts.find((a: any) => a.id === values.fromAccountId)
    const toAcc = accounts.find((a: any) => a.id === values.toAccountId)

    if (!fromAcc || !toAcc || fromAcc.id === toAcc.id) {
      toast({ variant: "destructive", title: "Pilih akun yang berbeda" })
      return
    }

    const totalFromDeduction = values.feeSource === 'sender' ? values.amount + values.fee : values.amount
    const totalToAddition = values.feeSource === 'receiver' ? values.amount - values.fee : values.amount

    if (fromAcc.balance < totalFromDeduction) {
      toast({ variant: "destructive", title: "Saldo pengirim tidak cukup" })
      return
    }

    updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", fromAcc.id), {
      balance: fromAcc.balance - totalFromDeduction
    })

    updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", toAcc.id), {
      balance: toAcc.balance + totalToAddition
    })

    recordTx(db, agentAccountId, {
      amount: values.amount,
      fee: values.fee,
      netAmount: totalToAddition,
      type: 'Transfer',
      serviceType: 'Pindah Saldo',
      fromAccountId: fromAcc.id,
      toAccountId: toAcc.id,
      description: `Transfer ${fromAcc.name} ke ${toAcc.name} (Fee dari ${values.feeSource})`,
      recordedBy: user.displayName || user.email || 'System'
    })

    toast({ title: "Berhasil", description: "Pemindahan saldo berhasil." })
    onSuccess()
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-md mx-auto">
          <FormHeader title="Pindah Saldo" />
          
          <div className="grid gap-6">
            <AccountSelect control={form.control} name="fromAccountId" accounts={accounts} label="Dari Akun" />
            <AccountSelect control={form.control} name="toAccountId" accounts={accounts} label="Ke Akun" />
          </div>

          <CurrencyInput control={form.control} name="amount" label="Jumlah Transfer" />
          
          <div className="bg-[#1e1e1e] p-5 rounded-[2rem] border border-white/5 space-y-5">
            <CurrencyInput control={form.control} name="fee" label="Biaya Transfer (Admin)" />
            
            <FormField
              control={form.control}
              name="feeSource"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs uppercase font-bold text-muted-foreground tracking-widest">Potong Biaya Dari</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-14 bg-white/5 border-white/10 rounded-2xl">
                        <SelectValue placeholder="Pilih sumber biaya" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-[#1e1e1e] border-white/10 text-white">
                      <SelectItem value="sender">Pengirim (Saldo + Biaya)</SelectItem>
                      <SelectItem value="receiver">Penerima (Saldo - Biaya)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Button type="submit" className="w-full h-14 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-bold rounded-2xl text-lg shadow-lg">Proses Pindah Saldo</Button>
        </form>
      </Form>
    </div>
  )
}

// --- UTILITIES ---

const baseSchema = z.object({
  accountId: z.string().min(1, "Pilih akun"),
  amount: z.coerce.number().min(1, "Jumlah minimal Rp 1"),
})

const adjustmentSchema = baseSchema.extend({
  reason: z.string().min(5, "Alasan minimal 5 karakter"),
})

const transferSchema = z.object({
  fromAccountId: z.string().min(1, "Pilih akun asal"),
  toAccountId: z.string().min(1, "Pilih akun tujuan"),
  amount: z.coerce.number().min(1, "Jumlah minimal Rp 1"),
  fee: z.coerce.number().min(0),
  feeSource: z.enum(["sender", "receiver"])
})

function FormHeader({ title }: { title: string }) {
  return (
    <div className="mb-2">
      <h3 className="text-sm font-bold text-[#00bfa5] uppercase tracking-widest">{title}</h3>
      <p className="text-[10px] text-muted-foreground">Silakan lengkapi detail transaksi di bawah ini.</p>
    </div>
  )
}

function AccountSelect({ control, name, accounts, label = "Cari Nama Akun" }: any) {
  const [isSearching, setIsSearching] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const filteredAccounts = accounts.filter((acc: any) => 
    acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    acc.type.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="relative">
          <FormLabel className="text-xs uppercase font-bold text-muted-foreground tracking-widest">{label}</FormLabel>
          
          {!isSearching ? (
            <button
              type="button"
              onClick={() => {
                setIsSearching(true)
                // Small timeout to ensure input is rendered before focusing
                setTimeout(() => inputRef.current?.focus(), 50)
              }}
              className="flex items-center justify-between w-full h-14 px-4 bg-white/5 border border-white/10 rounded-2xl text-left"
            >
              <span className={cn("truncate font-bold", !field.value && "text-muted-foreground font-normal")}>
                {field.value
                  ? accounts.find((acc: any) => acc.id === field.value)?.name
                  : "Cari & Pilih Akun..."}
              </span>
              <Search className="w-5 h-5 text-muted-foreground" />
            </button>
          ) : (
            <div className="fixed inset-0 z-[100] bg-[#0a0a0a] flex flex-col">
              <div className="px-6 py-4 flex items-center gap-4 bg-[#0a0a0a] border-b border-white/5">
                <button 
                  onClick={() => setIsSearching(false)}
                  className="p-1.5 hover:bg-white/5 rounded-full"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Ketik nama akun..."
                    className="w-full h-12 bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 text-white focus:outline-none focus:border-[#00bfa5]/50"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              
              <ScrollArea className="flex-1 px-4 py-4">
                <div className="grid gap-2">
                  {filteredAccounts.length > 0 ? (
                    filteredAccounts.map((acc: any) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          field.onChange(acc.id)
                          setIsSearching(false)
                          setSearchTerm("")
                        }}
                        className={cn(
                          "w-full flex items-center justify-between p-4 rounded-[1.5rem] text-left transition-all",
                          field.value === acc.id ? "bg-[#00bfa5]/10 border-[#00bfa5]/20 border" : "bg-white/[0.02] border border-white/5"
                        )}
                      >
                        <div>
                          <p className="font-bold text-sm">{acc.name}</p>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
                            {acc.type} • Rp {new Intl.NumberFormat('id-ID').format(acc.balance)}
                          </p>
                        </div>
                        {field.value === acc.id && <Check className="w-5 h-5 text-[#00bfa5]" />}
                      </button>
                    ))
                  ) : (
                    <div className="py-20 text-center text-muted-foreground">
                      <Search className="w-10 h-10 mx-auto opacity-20 mb-3" />
                      <p className="text-sm">Akun tidak ditemukan</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function CurrencyInput({ control, name, label }: any) {
  const [display, setDisplay] = useState("")
  
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-xs uppercase font-bold text-muted-foreground tracking-widest">{label}</FormLabel>
          <FormControl>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#00bfa5] text-lg">Rp</span>
              <Input 
                type="text" 
                inputMode="numeric"
                value={display}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "")
                  const num = val === "" ? 0 : parseInt(val, 10)
                  field.onChange(num)
                  setDisplay(new Intl.NumberFormat('id-ID').format(num))
                }}
                placeholder="0"
                className="h-14 pl-12 bg-white/5 border-white/10 rounded-2xl font-bold text-lg" 
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function recordTx(db: any, agentAccountId: string, tx: any) {
  const txId = `int-${Date.now()}`
  const txRef = doc(db, "agent_accounts", agentAccountId, "transactions", txId)
  import("@/firebase").then(({ setDocumentNonBlocking }) => {
    setDocumentNonBlocking(txRef, {
      ...tx,
      id: txId,
      agentAccountId,
      date: new Date().toISOString()
    }, { merge: true })
  })
}
