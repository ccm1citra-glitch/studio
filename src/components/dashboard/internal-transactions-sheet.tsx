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
  Info,
  ChevronRight,
  Loader2,
  Search,
  Check,
  ChevronsUpDown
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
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
        <div className="grid grid-cols-2 gap-4 py-6">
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
      )
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="bg-[#1e1e1e] border-white/5 text-white rounded-t-[2.5rem] p-0 overflow-hidden">
        <SheetHeader className="p-6 pb-2">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#00bfa5]/10 rounded-xl">
              <Zap className="w-5 h-5 text-[#00bfa5]" />
            </div>
            <div>
              <SheetTitle className="text-xl font-bold text-white">Transaksi Internal</SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">Kelola arus dana teknis dan operasional agen.</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <div className="px-6 pb-10">
          {renderContent()}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function MenuButton({ icon: Icon, label, description, color, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-center p-5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-3xl transition-all active:scale-95 text-center group"
    >
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform", color)}>
        <Icon className="w-6 h-6" />
      </div>
      <span className="text-sm font-bold block">{label}</span>
      <span className="text-[10px] text-muted-foreground leading-tight mt-1">{description}</span>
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
        <FormHeader title="Suntik Saldo" onBack={onBack} />
        <AccountSelect control={form.control} name="accountId" accounts={accounts} />
        <CurrencyInput control={form.control} name="amount" label="Jumlah Suntik" />
        <Button type="submit" className="w-full h-14 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-2xl">Proses Suntik</Button>
      </form>
    </Form>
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
        <FormHeader title="Setor Kas" onBack={onBack} />
        <AccountSelect control={form.control} name="accountId" accounts={accounts} />
        <CurrencyInput control={form.control} name="amount" label="Jumlah Setoran" />
        <Button type="submit" className="w-full h-14 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl">Proses Setor</Button>
      </form>
    </Form>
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
        <FormHeader title="Penyesuaian Saldo" onBack={onBack} />
        <AccountSelect control={form.control} name="accountId" accounts={accounts} />
        <CurrencyInput control={form.control} name="amount" label="Saldo Riil (Tujuan)" />
        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">Alasan Penyesuaian</FormLabel>
              <FormControl>
                <Input placeholder="Contoh: Biaya Admin Bank / Bunga" className="h-12 bg-white/5 border-white/10 rounded-xl" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full h-14 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-2xl">Simpan Penyesuaian</Button>
      </form>
    </Form>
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

  const watchFromId = form.watch("fromAccountId")
  const watchToId = form.watch("toAccountId")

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

    // Update From
    updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", fromAcc.id), {
      balance: fromAcc.balance - totalFromDeduction
    })

    // Update To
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
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
        <FormHeader title="Pindah Saldo" onBack={onBack} />
        
        <div className="grid grid-cols-2 gap-4">
          <AccountSelect control={form.control} name="fromAccountId" accounts={accounts} label="Dari Akun" />
          <AccountSelect control={form.control} name="toAccountId" accounts={accounts} label="Ke Akun" />
        </div>

        <CurrencyInput control={form.control} name="amount" label="Jumlah Transfer" />
        
        <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-4">
          <CurrencyInput control={form.control} name="fee" label="Biaya Transfer (Admin)" />
          
          <FormField
            control={form.control}
            name="feeSource"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">Potong Biaya Dari</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl">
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

        <Button type="submit" className="w-full h-14 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-bold rounded-2xl">Proses Pindah Saldo</Button>
      </form>
    </Form>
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

function FormHeader({ title, onBack }: { title: string, onBack: () => void }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-bold text-[#00bfa5] uppercase tracking-wider">{title}</h3>
      <button onClick={onBack} className="text-xs text-muted-foreground hover:text-white transition-colors">Kembali</button>
    </div>
  )
}

function AccountSelect({ control, name, accounts, label = "Cari Nama Akun" }: any) {
  const [searchTerm, setSearchTerm] = useState("")
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Force focus when open to trigger virtual keyboard
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          // Trick to ensure keyboard pops up on mobile
          inputRef.current.click();
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [open])

  const filteredAccounts = accounts.filter((acc: any) => 
    acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    acc.type.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex flex-col">
          <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">{label}</FormLabel>
          <Popover open={open} onOpenChange={setOpen} modal={false}>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  variant="outline"
                  role="combobox"
                  className={cn(
                    "w-full h-12 justify-between bg-white/5 border-white/10 rounded-xl text-left font-normal",
                    !field.value && "text-muted-foreground"
                  )}
                >
                  <span className="truncate">
                    {field.value
                      ? accounts.find((acc: any) => acc.id === field.value)?.name
                      : "Cari & Pilih Akun..."}
                  </span>
                  <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent 
              className="w-[300px] p-0 bg-[#1e1e1e] border-white/10 text-white z-[70] shadow-2xl pointer-events-auto" 
              align="start"
              side="bottom"
              sideOffset={4}
              onOpenAutoFocus={(e) => {
                // Bypass Radix focus trap to allow manual focus trigger and keyboard display
                e.preventDefault();
              }}
            >
              <div className="p-3 border-b border-white/5 pointer-events-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="text"
                    placeholder="Ketik nama akun..."
                    className="flex h-10 w-full rounded-lg bg-white/10 border border-white/10 pl-10 pr-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00bfa5]/30 disabled:cursor-not-allowed disabled:opacity-50 pointer-events-auto"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onPointerDown={(e) => e.stopPropagation()}
                    autoComplete="off"
                  />
                </div>
              </div>
              <ScrollArea className="h-64 pointer-events-auto">
                <div className="p-1">
                  {filteredAccounts.length > 0 ? (
                    filteredAccounts.map((acc: any) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          field.onChange(acc.id)
                          setOpen(false)
                          setSearchTerm("")
                        }}
                        className={cn(
                          "w-full flex items-center justify-between p-3 rounded-lg text-left transition-colors hover:bg-white/5 group",
                          field.value === acc.id ? "bg-white/10" : "transparent"
                        )}
                      >
                        <div className="flex flex-col">
                          <span className="font-bold text-sm group-hover:text-[#00bfa5] transition-colors">{acc.name}</span>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
                            {acc.type} • Rp {new Intl.NumberFormat('id-ID').format(acc.balance)}
                          </span>
                        </div>
                        {field.value === acc.id && <Check className="h-4 w-4 text-[#00bfa5]" />}
                      </button>
                    ))
                  ) : (
                    <div className="p-8 text-center text-sm text-muted-foreground">
                      Akun tidak ditemukan
                    </div>
                  )}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>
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
          <FormLabel className="text-[10px] uppercase font-bold text-muted-foreground">{label}</FormLabel>
          <FormControl>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#00bfa5]">Rp</span>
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
                className="h-12 pl-12 bg-white/5 border-white/10 rounded-xl font-bold" 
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
