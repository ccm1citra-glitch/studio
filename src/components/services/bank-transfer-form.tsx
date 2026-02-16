"use client"

import { useState, useRef, useEffect } from "react"
import { 
  ArrowLeft, 
  Search, 
  Check, 
  Loader2, 
  ChevronRight, 
  Building2, 
  User, 
  Banknote, 
  Wallet,
  Calculator,
  AlertCircle
} from "lucide-react"
import { cn } from "@/lib/utils"
import { CashAccount } from "@/lib/types"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useFirestore, useUser, updateDocumentNonBlocking } from "@/firebase"
import { doc } from "firebase/firestore"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"

const INDONESIAN_BANKS = [
  "BRI", "BCA", "MANDIRI", "BNI", "BSI", "DANAMON", "CIMB NIAGA", "PERMATA", "OCBC", "BTN", "PANIN", "MAYBANK"
]

const formSchema = z.object({
  sourceAccountId: z.string().min(1, "Pilih sumber dana"),
  bankName: z.string().min(1, "Pilih bank tujuan"),
  recipientName: z.string().min(2, "Nama penerima minimal 2 karakter"),
  nominal: z.coerce.number().min(1000, "Minimal transfer Rp 1.000"),
  bankFee: z.coerce.number().min(0, "Biaya bank tidak boleh negatif"),
  serviceFee: z.coerce.number().min(0, "Biaya layanan tidak boleh negatif"),
  paymentAccountId: z.string().min(1, "Pilih metode bayar pelanggan"),
})

type FormValues = z.infer<typeof formSchema>

interface BankTransferFormProps {
  accounts: CashAccount[]
  agentAccountId: string
  onClose: () => void
}

export function BankTransferForm({ accounts, agentAccountId, onClose }: BankTransferFormProps) {
  const [step, setStep] = useState<'input' | 'confirm'>('input')
  const [isSearchingAccount, setIsSearchingAccount] = useState<string | null>(null) // 'source' or 'payment'
  const [searchTerm, setSearchTerm] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  
  const db = useFirestore()
  const { user } = useUser()
  const { toast } = useToast()
  const searchInputRef = useRef<HTMLInputElement>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      sourceAccountId: "",
      bankName: "BRI",
      recipientName: "",
      nominal: 0,
      bankFee: 2500,
      serviceFee: 10000,
      paymentAccountId: accounts.find(a => a.type === 'cash')?.id || "",
    }
  })

  // Formatters
  const formatCurrency = (val: number) => new Intl.NumberFormat('id-ID').format(val)

  const watchNominal = form.watch("nominal")
  const watchServiceFee = form.watch("serviceFee")
  const totalBill = watchNominal + watchServiceFee

  // Focus search input when opened
  useEffect(() => {
    if (isSearchingAccount) {
      setTimeout(() => searchInputRef.current?.focus(), 100)
    }
  }, [isSearchingAccount])

  const handleProcessTransaction = async () => {
    if (!db || !user) return
    setIsSaving(true)

    const values = form.getValues()
    const sourceAcc = accounts.find(a => a.id === values.sourceAccountId)
    const paymentAcc = accounts.find(a => a.id === values.paymentAccountId)

    if (!sourceAcc || !paymentAcc) return

    try {
      // 1. Update Source Account (Saldo Digital Agen berkurang)
      // Potongan = Nominal + Biaya Bank (Modal)
      const totalOutflow = values.nominal + values.bankFee
      updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", sourceAcc.id), {
        balance: sourceAcc.balance - totalOutflow
      })

      // 2. Update Payment Account (Uang diterima dari Nasabah bertambah)
      // Tambahan = Nominal + Biaya Layanan (Gross)
      const totalInflow = values.nominal + values.serviceFee
      updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", paymentAcc.id), {
        balance: paymentAcc.balance + totalInflow
      })

      // 3. Record Transaction
      const txId = `tfb-${Date.now()}`
      const txRef = doc(db, "agent_accounts", agentAccountId, "transactions", txId)
      
      const profit = values.serviceFee - values.bankFee

      import("@/firebase").then(({ setDocumentNonBlocking }) => {
        setDocumentNonBlocking(txRef, {
          id: txId,
          agentAccountId,
          date: new Date().toISOString(),
          amount: values.nominal,
          fee: profit,
          netAmount: totalInflow,
          type: 'Transfer',
          serviceType: `Transfer Bank ${values.bankName}`,
          fromAccountId: sourceAcc.id,
          toAccountId: paymentAcc.id,
          description: `TF ke ${values.recipientName} via ${values.bankName}. Laba: Rp ${formatCurrency(profit)}`,
          recordedBy: user.displayName || user.email || 'Unknown'
        }, { merge: true })
      })

      setIsSaving(false)
      setShowSuccessDialog(true)
    } catch (error) {
      console.error(error)
      toast({ variant: "destructive", title: "Gagal menyimpan transaksi" })
      setIsSaving(false)
    }
  }

  const handleResetForm = () => {
    form.reset({
      ...form.getValues(),
      recipientName: "",
      nominal: 0,
    })
    setStep('input')
    setShowSuccessDialog(false)
  }

  const filteredAccounts = accounts.filter(acc => 
    acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    acc.type.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (isSearchingAccount) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#0a0a0a] flex flex-col">
        <div className="px-6 py-4 flex items-center gap-4 bg-[#0a0a0a] border-b border-white/5">
          <button onClick={() => { setIsSearchingAccount(null); setSearchTerm(""); }} className="p-1.5 hover:bg-white/5 rounded-full">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Cari nama akun..."
              className="w-full h-12 bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 text-white focus:outline-none focus:border-[#00bfa5]/50"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <ScrollArea className="flex-1 px-4 py-4">
          <div className="grid gap-2 max-w-md mx-auto">
            {filteredAccounts.map(acc => (
              <button
                key={acc.id}
                onClick={() => {
                  if (isSearchingAccount === 'source') form.setValue('sourceAccountId', acc.id)
                  else form.setValue('paymentAccountId', acc.id)
                  setIsSearchingAccount(null)
                  setSearchTerm("")
                }}
                className="w-full flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/5 text-left transition-all"
              >
                <div>
                  <p className="font-bold text-sm">{acc.name}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
                    {acc.type} • Rp {formatCurrency(acc.balance)}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>
    )
  }

  if (step === 'confirm') {
    const values = form.getValues()
    const sourceAcc = accounts.find(a => a.id === values.sourceAccountId)
    const paymentAcc = accounts.find(a => a.id === values.paymentAccountId)

    return (
      <div className="fixed inset-0 z-[60] bg-[#0a0a0a] flex flex-col overflow-hidden text-white">
        <div className="px-6 py-6 flex items-center gap-4 border-b border-white/5 bg-[#0a0a0a]/90 backdrop-blur-md">
          <button onClick={() => setStep('input')} className="p-1.5 hover:bg-white/5 rounded-full">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-xl font-bold">Ringkasan Transaksi</h2>
        </div>

        <ScrollArea className="flex-1 px-6 py-8">
          <div className="max-w-md mx-auto space-y-6">
            <div className="bg-[#1e1e1e] rounded-[2rem] p-6 border border-white/5 space-y-6 shadow-xl">
              <div className="space-y-1">
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Bank Tujuan</p>
                <p className="text-lg font-bold text-[#00bfa5]">{values.bankName}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Nama Penerima</p>
                <p className="text-lg font-bold">{values.recipientName}</p>
              </div>
              <div className="pt-4 border-t border-white/5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Nominal Transfer</span>
                  <span className="font-bold">Rp {formatCurrency(values.nominal)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Biaya Layanan</span>
                  <span className="font-bold">Rp {formatCurrency(values.serviceFee)}</span>
                </div>
                <div className="pt-3 border-t border-white/10 flex justify-between items-center text-lg">
                  <span className="font-bold text-[#00bfa5]">Total Bayar</span>
                  <span className="font-extrabold text-[#00bfa5]">Rp {formatCurrency(totalBill)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-2xl p-5 border border-white/5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-400 shrink-0">
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                </div>
                <div>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase">Potong Saldo Agen</p>
                  <p className="text-sm font-bold truncate">{sourceAcc?.name}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-400 shrink-0">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase">Terima Dana Pelanggan</p>
                  <p className="text-sm font-bold truncate">{paymentAcc?.name}</p>
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="p-6 bg-[#0a0a0a] border-t border-white/5">
          <Button 
            onClick={handleProcessTransaction}
            disabled={isSaving}
            className="w-full h-16 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-bold rounded-2xl text-lg gap-3"
          >
            {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : "Simpan Transaksi"}
          </Button>
        </div>

        <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
          <DialogContent className="bg-[#1e1e1e] border-white/10 text-white rounded-[2rem] max-w-xs sm:max-w-sm">
            <DialogHeader className="items-center py-4">
              <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center text-green-400 mb-4 animate-bounce">
                <Check className="w-8 h-8" />
              </div>
              <DialogTitle className="text-xl font-bold">Transaksi Sukses!</DialogTitle>
              <p className="text-sm text-muted-foreground text-center">Data transfer bank telah berhasil disimpan ke mutasi.</p>
            </DialogHeader>
            <div className="space-y-3 pt-4">
              <p className="text-xs font-bold text-center text-muted-foreground uppercase tracking-widest">Ada transaksi lagi?</p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={onClose} className="rounded-xl h-12 border-white/10 font-bold">Tidak</Button>
                <Button onClick={handleResetForm} className="rounded-xl h-12 bg-[#00bfa5] hover:bg-[#00bfa5]/90 font-bold">Ya, Lanjut</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[60] bg-[#0a0a0a] flex flex-col overflow-hidden text-white">
      {/* Header */}
      <div className="px-6 py-6 flex items-center justify-between border-b border-white/5 bg-[#0a0a0a]/90 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-full">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-xl font-bold">Transfer Bank</h2>
        </div>
      </div>

      {/* Form */}
      <ScrollArea className="flex-1 px-6 py-8">
        <Form {...form}>
          <form className="max-w-md mx-auto space-y-8 pb-20">
            
            {/* 1. Sumber Dana */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-1">
                <Building2 className="w-4 h-4 text-[#00bfa5]" />
                <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Sumber Dana Agen</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSearchingAccount('source')}
                className="w-full flex items-center justify-between p-5 bg-[#1e1e1e] border border-white/5 rounded-[2rem] hover:bg-white/5 transition-all text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#00bfa5]/10 flex items-center justify-center text-[#00bfa5]">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold truncate max-w-[200px]">
                      {form.watch("sourceAccountId") 
                        ? accounts.find(a => a.id === form.watch("sourceAccountId"))?.name 
                        : "Pilih Akun Bank/Digital"}
                    </p>
                    <p className="text-[9px] text-muted-foreground font-bold">SALDO AKAN BERKURANG</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-[#00bfa5]" />
              </button>
            </div>

            {/* 2. Detail Rekening */}
            <div className="bg-[#1e1e1e] rounded-[2.5rem] p-6 border border-white/5 space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <User className="w-4 h-4 text-[#00bfa5]" />
                <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Tujuan & Penerima</h3>
              </div>
              
              <FormField
                control={form.control}
                name="bankName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[9px] font-bold text-muted-foreground uppercase">Bank Tujuan</FormLabel>
                    <div className="grid grid-cols-4 gap-2">
                      {INDONESIAN_BANKS.slice(0, 8).map(bank => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => field.onChange(bank)}
                          className={cn(
                            "py-2 px-1 rounded-xl text-[10px] font-bold border transition-all truncate",
                            field.value === bank 
                              ? "bg-[#00bfa5]/10 border-[#00bfa5] text-[#00bfa5]" 
                              : "bg-white/5 border-transparent text-muted-foreground"
                          )}
                        >
                          {bank}
                        </button>
                      ))}
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="recipientName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[9px] font-bold text-muted-foreground uppercase">Nama Pemilik Rekening</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Contoh: Budi Santoso" 
                        className="h-14 bg-white/5 border-white/10 rounded-2xl font-bold uppercase" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* 3. Nominal & Biaya */}
            <div className="bg-[#1e1e1e] rounded-[2.5rem] p-6 border border-white/5 space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <Calculator className="w-4 h-4 text-[#00bfa5]" />
                <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Rincian Dana</h3>
              </div>

              <FormField
                control={form.control}
                name="nominal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[9px] font-bold text-muted-foreground uppercase">Nominal Transfer</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#00bfa5] text-lg">Rp</span>
                        <Input 
                          type="text" 
                          inputMode="numeric"
                          value={field.value ? formatCurrency(field.value) : ""}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, "")
                            field.onChange(val === "" ? 0 : parseInt(val, 10))
                          }}
                          className="h-16 pl-12 bg-white/5 border-white/10 rounded-2xl font-bold text-2xl text-white" 
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="bankFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[9px] font-bold text-muted-foreground uppercase">Admin Bank (Modal)</FormLabel>
                      <FormControl>
                        <Input 
                          type="text" 
                          inputMode="numeric"
                          value={field.value ? formatCurrency(field.value) : ""}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, "")
                            field.onChange(val === "" ? 0 : parseInt(val, 10))
                          }}
                          className="h-12 bg-white/5 border-white/10 rounded-xl font-bold" 
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="serviceFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[9px] font-bold text-muted-foreground uppercase">Admin Agen (Profit)</FormLabel>
                      <FormControl>
                        <Input 
                          type="text" 
                          inputMode="numeric"
                          value={field.value ? formatCurrency(field.value) : ""}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, "")
                            field.onChange(val === "" ? 0 : parseInt(val, 10))
                          }}
                          className="h-12 bg-white/5 border-white/10 rounded-xl font-bold text-[#00bfa5]" 
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* 4. Pembayaran Pelanggan */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-1">
                <Banknote className="w-4 h-4 text-[#00bfa5]" />
                <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Metode Bayar Nasabah</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSearchingAccount('payment')}
                className="w-full flex items-center justify-between p-5 bg-[#1e1e1e] border border-white/5 rounded-[2rem] hover:bg-white/5 transition-all text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <Banknote className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold truncate max-w-[200px]">
                      {form.watch("paymentAccountId") 
                        ? accounts.find(a => a.id === form.watch("paymentAccountId"))?.name 
                        : "Pilih Akun Penerima"}
                    </p>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase">Laci / Tunai / Transfer</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-blue-400" />
              </button>
            </div>

            {/* Summary */}
            <div className="p-6 bg-[#00bfa5]/5 border border-[#00bfa5]/20 rounded-[2rem] flex items-center justify-between">
              <div>
                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Total Bayar Nasabah</p>
                <p className="text-2xl font-extrabold text-[#00bfa5]">Rp {formatCurrency(totalBill)}</p>
              </div>
              <div className="text-right">
                <p className="text-[8px] font-bold text-muted-foreground uppercase">Estimasi Laba</p>
                <p className="text-xs font-bold text-white">Rp {formatCurrency(watchServiceFee - form.watch("bankFee"))}</p>
              </div>
            </div>
          </form>
        </Form>
      </ScrollArea>

      {/* Action Footer */}
      <div className="p-6 bg-[#0a0a0a] border-t border-white/5">
        <Button 
          onClick={form.handleSubmit(() => setStep('confirm'))}
          className="w-full h-16 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-bold rounded-2xl text-lg gap-3 shadow-[0_8px_30px_rgb(0,191,165,0.2)]"
        >
          Lanjut ke Ringkasan
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
    </div>
  )
}
