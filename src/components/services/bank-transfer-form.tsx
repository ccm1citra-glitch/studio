
"use client"

import { useState, useRef, useEffect } from "react"
import { 
  ArrowLeft, 
  Search, 
  Check, 
  Loader2, 
  ChevronRight, 
  Building2, 
  Calculator,
  ChevronDown,
  X,
  Plus,
  Zap
} from "lucide-react"
import { cn } from "@/lib/utils"
import { CashAccount, TransferAutomationRule, AutomationConfig, FeeRangeRule } from "@/lib/types"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormMessage 
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  useFirestore, 
  useUser, 
  updateDocumentNonBlocking, 
  setDocumentNonBlocking,
  useCollection, 
  useDoc, 
  useMemoFirebase 
} from "@/firebase"
import { doc, collection, query, where } from "firebase/firestore"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { MASTER_SERVICES, FAVORITE_SERVICES } from "@/lib/constants"

const formSchema = z.object({
  sourceAccountId: z.string().min(1, "Pilih sumber dana"),
  bankName: z.string().min(1, "Pilih layanan tujuan"),
  recipientName: z.string().min(2, "Nama penerima/ID pelanggan minimal 2 karakter"),
  nominal: z.coerce.number().min(1000, "Minimal transfer Rp 1.000"),
  bankFee: z.coerce.number().min(0, "Biaya modal tidak boleh negatif"),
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
  const [isSearchingAccount, setIsSearchingAccount] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  
  const db = useFirestore()
  const { user } = useUser()
  const { toast } = useToast()
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Automation Hooks
  const rulesQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(collection(db, "agent_accounts", agentAccountId, "transfer_automation"))
  }, [db, agentAccountId])
  const { data: automationRules } = useCollection<TransferAutomationRule>(rulesQuery)

  const configRef = useMemoFirebase(() => {
    if (!db) return null
    return doc(db, "agent_accounts", agentAccountId, "settings", "automation")
  }, [db, agentAccountId])
  const { data: automationConfig } = useDoc<AutomationConfig>(configRef)

  // Fee Automation Hooks
  const feeRulesQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(
      collection(db, "agent_accounts", agentAccountId, "fee_rules"),
      where("serviceType", "==", "transfer-bank")
    )
  }, [db, agentAccountId])
  const { data: feeRules } = useCollection<FeeRangeRule>(feeRulesQuery)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      sourceAccountId: accounts.find(a => a.type === 'bank' || a.type === 'ewallet')?.id || "",
      bankName: "",
      recipientName: "",
      nominal: 0,
      bankFee: 2500,
      serviceFee: 0,
      paymentAccountId: accounts.find(a => a.type === 'cash')?.id || "",
    }
  })

  // Watch for Source Account changes to trigger automation
  const watchSourceId = form.watch("sourceAccountId")
  useEffect(() => {
    if (automationConfig?.isActive && watchSourceId && automationRules) {
      const rule = automationRules.find(r => r.sourceAccountId === watchSourceId)
      if (rule) {
        form.setValue("bankName", rule.targetService)
      }
    }
  }, [watchSourceId, automationRules, automationConfig])

  // Watch for Nominal changes to trigger fee automation
  const watchNominalValue = form.watch("nominal")
  useEffect(() => {
    if (feeRules && watchNominalValue > 0) {
      const applicableRule = feeRules.find(
        rule => watchNominalValue >= rule.min && watchNominalValue <= rule.max
      )
      if (applicableRule) {
        form.setValue("serviceFee", applicableRule.fee)
      }
    }
  }, [watchNominalValue, feeRules])

  const formatCurrency = (val: number) => new Intl.NumberFormat('id-ID').format(val)
  const watchNominal = form.watch("nominal")
  const watchServiceFee = form.watch("serviceFee")
  const totalBill = watchNominal + watchServiceFee

  useEffect(() => {
    if (isSearchingAccount) {
      const timer = setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.focus()
          searchInputRef.current.click()
        }
      }, 200)
      return () => clearTimeout(timer)
    }
  }, [isSearchingAccount])

  const handleProcessTransaction = async () => {
    if (!db || !user) return
    setIsSaving(true)

    const values = form.getValues()
    const sourceAcc = accounts.find(a => a.id === values.sourceAccountId)
    const paymentAcc = accounts.find(a => a.id === values.paymentAccountId)

    if (!sourceAcc || !paymentAcc) {
      setIsSaving(false)
      toast({ variant: "destructive", title: "Data akun tidak lengkap" })
      return
    }

    try {
      const totalOutflow = values.nominal + values.bankFee
      updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", sourceAcc.id), {
        balance: sourceAcc.balance - totalOutflow
      })

      const totalInflow = values.nominal + values.serviceFee
      updateDocumentNonBlocking(doc(db, "agent_accounts", agentAccountId, "cash_accounts", paymentAcc.id), {
        balance: paymentAcc.balance + totalInflow
      })

      const txId = `tfb-${Date.now()}`
      const txRef = doc(db, "agent_accounts", agentAccountId, "transactions", txId)
      const profit = values.serviceFee - values.bankFee

      setDocumentNonBlocking(txRef, {
        id: txId,
        agentAccountId,
        date: new Date().toISOString(),
        amount: values.nominal,
        fee: profit,
        netAmount: totalInflow,
        type: 'Transfer',
        serviceType: `TF/Bayar ${values.bankName}`,
        fromAccountId: sourceAcc.id,
        toAccountId: paymentAcc.id,
        description: `TF ke ${values.recipientName} via ${values.bankName}`,
        recordedBy: user.displayName || user.email || 'Unknown'
      }, { merge: true })

      setIsSaving(false)
      setShowSuccessDialog(true)
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal menyimpan transaksi" })
      setIsSaving(false)
    }
  }

  const handleResetForm = () => {
    form.reset({
      ...form.getValues(),
      recipientName: "",
      nominal: 0,
      bankName: "",
    })
    setStep('input')
    setShowSuccessDialog(false)
  }

  const filteredItems = isSearchingAccount === 'bank' 
    ? MASTER_SERVICES.filter(b => b.toLowerCase().includes(searchTerm.toLowerCase()))
    : accounts.filter(acc => 
        acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.type.toLowerCase().includes(searchTerm.toLowerCase())
      )

  if (isSearchingAccount) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#0a0a0a] flex flex-col pointer-events-auto text-white">
        <div className="px-4 py-3 flex items-center gap-4 bg-[#0a0a0a] border-b border-white/5">
          <button onClick={() => { setIsSearchingAccount(null); setSearchTerm(""); }} className="p-1.5 hover:bg-white/5 rounded-full">
            <ArrowLeft className="w-5 h-5 text-white/70" />
          </button>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={isSearchingAccount === 'bank' ? "Cari Bank, E-Wallet, atau Tagihan..." : "Ketik nama akun..."}
              className="w-full h-10 bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 text-sm text-white focus:outline-none focus:border-[#00bfa5]/50 pointer-events-auto"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>
        <ScrollArea className="flex-1 px-4 py-2">
          <div className="grid gap-2 max-w-md mx-auto">
            {isSearchingAccount === 'bank' && searchTerm && !MASTER_SERVICES.some(s => s.toLowerCase() === searchTerm.toLowerCase()) && (
              <button
                type="button"
                onClick={() => {
                  form.setValue('bankName', searchTerm.toUpperCase())
                  setIsSearchingAccount(null)
                  setSearchTerm("")
                }}
                className="w-full p-3.5 bg-[#00bfa5]/10 border border-[#00bfa5]/30 rounded-2xl text-left transition-all flex items-center gap-3 group"
              >
                <div className="w-9 h-9 rounded-full bg-[#00bfa5] flex items-center justify-center text-white">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-[#00bfa5]">Gunakan: "{searchTerm.toUpperCase()}"</p>
                  <p className="text-[9px] text-muted-foreground">Layanan tidak ada di daftar, input manual.</p>
                </div>
              </button>
            )}

            {isSearchingAccount === 'bank' ? (
              (filteredItems as string[]).map(bank => (
                <button
                  key={bank}
                  type="button"
                  onClick={() => {
                    form.setValue('bankName', bank)
                    setIsSearchingAccount(null)
                    setSearchTerm("")
                  }}
                  className="w-full p-3.5 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/5 text-left transition-all flex items-center justify-between group"
                >
                  <span className="font-bold text-xs group-hover:text-[#00bfa5]">{bank}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              ))
            ) : (
              (filteredItems as CashAccount[]).map(acc => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    if (isSearchingAccount === 'source') form.setValue('sourceAccountId', acc.id)
                    else form.setValue('paymentAccountId', acc.id)
                    setIsSearchingAccount(null)
                    setSearchTerm("")
                  }}
                  className="w-full flex items-center justify-between p-3.5 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/5 text-left transition-all"
                >
                  <div>
                    <p className="font-bold text-xs">{acc.name}</p>
                    <p className="text-[9px] text-muted-foreground uppercase tracking-wider font-bold">
                      {acc.type} • Rp {formatCurrency(acc.balance)}
                    </p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              ))
            )}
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
        <div className="px-4 py-3 flex items-center gap-4 border-b border-white/5 bg-[#0a0a0a]/90 backdrop-blur-md">
          <button onClick={() => setStep('input')} className="p-1.5 hover:bg-white/5 rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold">Ringkasan</h2>
        </div>

        <ScrollArea className="flex-1 px-4 py-4">
          <div className="max-w-md mx-auto space-y-3">
            <div className="bg-[#1e1e1e] rounded-[1.25rem] p-4 border border-white/5 space-y-4 shadow-xl">
              <div className="text-center pb-2 border-b border-white/5">
                <p className="text-[8px] text-muted-foreground uppercase font-bold tracking-widest">Layanan Tujuan</p>
                <p className="text-lg font-black text-[#00bfa5]">{values.bankName}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-0.5">
                  <p className="text-[7px] text-muted-foreground uppercase font-bold">Penerima/ID</p>
                  <p className="text-xs font-bold uppercase truncate">{values.recipientName}</p>
                </div>
                <div className="text-right space-y-0.5">
                  <p className="text-[7px] text-muted-foreground uppercase font-bold">Nominal</p>
                  <p className="text-xs font-bold text-white">Rp {formatCurrency(values.nominal)}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 space-y-2">
                <div className="flex justify-between items-center text-[10px] text-muted-foreground">
                  <span>Biaya Layanan</span>
                  <span className="font-bold text-white">Rp {formatCurrency(values.serviceFee)}</span>
                </div>
                <div className="pt-2 border-t border-white/10 flex justify-between items-end">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Total Bayar Nasabah</span>
                  <span className="text-lg font-black text-[#00bfa5]">Rp {formatCurrency(totalBill)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-xl p-3 border border-white/5 grid grid-cols-2 gap-3">
              <div className="space-y-0.5">
                <p className="text-[7px] text-muted-foreground font-bold uppercase">Sumber Agen</p>
                <p className="text-[10px] font-bold truncate">{sourceAcc?.name}</p>
              </div>
              <div className="text-right space-y-0.5">
                <p className="text-[7px] text-muted-foreground font-bold uppercase">Bayar Via</p>
                <p className="text-[10px] font-bold truncate">{paymentAcc?.name}</p>
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="p-4 bg-[#0a0a0a] border-t border-white/5">
          <Button 
            onClick={handleProcessTransaction}
            disabled={isSaving}
            className="w-full h-12 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-bold rounded-xl text-sm gap-3"
          >
            {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Proses Sekarang"}
          </Button>
        </div>

        <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
          <DialogContent className="bg-[#1e1e1e] border-white/10 text-white rounded-[1.25rem] max-w-[280px] sm:max-w-sm border-none shadow-2xl p-4">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-center">Transaksi Sukses!</DialogTitle>
              <DialogDescription className="text-[10px] text-muted-foreground text-center mt-1 leading-relaxed">
                Pencatatan mutasi {values.bankName} berhasil disimpan.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center py-3 text-center">
              <div className="w-12 h-12 bg-[#00bfa5]/10 rounded-full flex items-center justify-center text-[#00bfa5] mb-2">
                <Check className="w-6 h-6" />
              </div>
              <p className="text-[11px] font-bold">Transaksi lagi?</p>
              
              <div className="w-full grid grid-cols-2 gap-2 mt-4">
                <Button variant="outline" onClick={onClose} className="rounded-lg h-9 border-white/10 text-[10px] font-bold bg-white/5 hover:bg-white/10 text-white">Selesai</Button>
                <Button onClick={handleResetForm} className="rounded-lg h-9 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-[10px] font-bold text-white">Ya, Lagi</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[60] bg-[#0a0a0a] flex flex-col overflow-hidden text-white">
      <div className="px-3 py-2.5 flex items-center justify-between border-b border-white/5 bg-[#0a0a0a]/90 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-full">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-bold">Transfer & Bayar</h2>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <Form {...form}>
          <form className="max-w-md mx-auto p-3 space-y-2 pb-20">
            
            {/* Account Selection Row */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-0.5">
                <label className="text-[8px] font-bold text-muted-foreground uppercase ml-1">Sumber Agen</label>
                <button
                  type="button"
                  onClick={() => setIsSearchingAccount('source')}
                  className="w-full flex items-center justify-between p-2 bg-[#1e1e1e] border border-white/5 rounded-lg hover:bg-white/5 transition-all text-left"
                >
                  <span className="text-[9px] font-bold truncate">
                    {form.watch("sourceAccountId") 
                      ? accounts.find(a => a.id === form.watch("sourceAccountId"))?.name 
                      : "Pilih Akun"}
                  </span>
                  <ChevronDown className="w-3 h-3 text-muted-foreground" />
                </button>
              </div>
              <div className="space-y-0.5">
                <label className="text-[8px] font-bold text-muted-foreground uppercase ml-1">Bayar Ke (Nasabah)</label>
                <button
                  type="button"
                  onClick={() => setIsSearchingAccount('payment')}
                  className="w-full flex items-center justify-between p-2 bg-[#1e1e1e] border border-white/5 rounded-lg hover:bg-white/5 transition-all text-left"
                >
                  <span className="text-[9px] font-bold truncate">
                    {form.watch("paymentAccountId") 
                      ? accounts.find(a => a.id === form.watch("paymentAccountId"))?.name 
                      : "Pilih Akun"}
                  </span>
                  <ChevronDown className="w-3 h-3 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Destination Biller/Bank Selection */}
            <div className="bg-[#1e1e1e] rounded-xl p-3 border border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#00bfa5]" />
                  <h3 className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Rekening Tujuan</h3>
                </div>
                {automationConfig?.isActive && (
                  <div className="flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5 text-[#00bfa5]" />
                    <span className="text-[7px] font-bold text-[#00bfa5] uppercase">Auto-Pilih</span>
                  </div>
                )}
              </div>
              
              <FormField
                control={form.control}
                name="bankName"
                render={({ field }) => (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[9px] font-bold text-muted-foreground uppercase">Bank / E-Wallet / Biller</label>
                      {!field.value && (
                        <button 
                          type="button" 
                          onClick={() => setIsSearchingAccount('bank')}
                          className="text-[9px] font-bold text-[#00bfa5] hover:underline"
                        >
                          Cari Lainnya
                        </button>
                      )}
                    </div>

                    {!field.value ? (
                      <div className="grid grid-cols-4 gap-1">
                        {FAVORITE_SERVICES.map(service => (
                          <button
                            key={service}
                            type="button"
                            onClick={() => field.onChange(service)}
                            className="py-1.5 rounded-lg text-[9px] font-bold border bg-white/5 border-transparent text-muted-foreground transition-all active:scale-95 hover:bg-white/10"
                          >
                            {service}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="p-2 bg-[#00bfa5]/10 border border-[#00bfa5]/20 rounded-xl flex items-center justify-between animate-in fade-in slide-in-from-top-1 duration-200">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#00bfa5] flex items-center justify-center text-white font-bold text-[8px]">
                            {field.value.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-[9px] font-bold text-[#00bfa5] leading-none uppercase">{field.value}</p>
                            <p className="text-[7px] text-[#00bfa5]/60 mt-0.5">Terpilih</p>
                          </div>
                        </div>
                        <button 
                          type="button"
                          onClick={() => field.onChange("")}
                          className="p-1 hover:bg-[#00bfa5]/20 rounded-full text-[#00bfa5]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <FormMessage />
                  </div>
                )}
              />

              <FormField
                control={form.control}
                name="recipientName"
                render={({ field }) => (
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-muted-foreground uppercase">Atas Nama / ID</label>
                    <FormControl>
                      <Input 
                        placeholder="CONTOH: BUDI / 0812XXXX" 
                        className="h-9 bg-white/5 border-white/10 rounded-lg font-bold uppercase text-[10px]" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </div>
                )}
              />
            </div>

            {/* Financial Details */}
            <div className="bg-[#1e1e1e] rounded-xl p-3 border border-white/5 space-y-3">
              <div className="flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#00bfa5]" />
                <h3 className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Detail Nominal</h3>
              </div>

              <FormField
                control={form.control}
                name="nominal"
                render={({ field }) => (
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-muted-foreground uppercase">Jumlah Nominal</label>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-[#00bfa5] text-xs">Rp</span>
                        <Input 
                          type="text" 
                          inputMode="numeric"
                          value={field.value ? formatCurrency(field.value) : ""}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, "")
                            field.onChange(val === "" ? 0 : parseInt(val, 10))
                          }}
                          className="h-9 pl-9 bg-white/5 border-white/10 rounded-lg font-black text-base text-white" 
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </div>
                )}
              />

              <div className="grid grid-cols-2 gap-2">
                <FormField
                  control={form.control}
                  name="bankFee"
                  render={({ field }) => (
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-muted-foreground uppercase">Modal Bank</label>
                      <FormControl>
                        <Input 
                          type="text" 
                          inputMode="numeric"
                          value={field.value ? formatCurrency(field.value) : ""}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, "")
                            field.onChange(val === "" ? 0 : parseInt(val, 10))
                          }}
                          className="h-8 bg-white/5 border-white/10 rounded-lg font-bold text-[10px]" 
                        />
                      </FormControl>
                    </div>
                  )}
                />
                <FormField
                  control={form.control}
                  name="serviceFee"
                  render={({ field }) => (
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-muted-foreground uppercase">Untung Agen</label>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            type="text" 
                            inputMode="numeric"
                            value={field.value ? formatCurrency(field.value) : ""}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, "")
                              field.onChange(val === "" ? 0 : parseInt(val, 10))
                            }}
                            className="h-8 bg-white/5 border-white/10 rounded-lg font-bold text-[10px] text-[#00bfa5]" 
                          />
                          {feeRules && feeRules.length > 0 && (
                            <Zap className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#00bfa5] opacity-50" />
                          )}
                        </div>
                      </FormControl>
                    </div>
                  )}
                />
              </div>
            </div>

            {/* Live Calculation Summary */}
            <div className="p-3 bg-[#00bfa5]/10 border border-[#00bfa5]/20 rounded-xl flex items-center justify-between">
              <div>
                <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Total Bayar Nasabah</p>
                <p className="text-base font-black text-[#00bfa5]">Rp {formatCurrency(totalBill)}</p>
              </div>
              <div className="text-right">
                <p className="text-[8px] font-bold text-muted-foreground uppercase">Estimasi Laba</p>
                <p className="text-[10px] font-bold text-white">Rp {formatCurrency(watchServiceFee - form.watch("bankFee"))}</p>
              </div>
            </div>
          </form>
        </Form>
      </ScrollArea>

      <div className="p-3 bg-[#0a0a0a] border-t border-white/5">
        <Button 
          onClick={form.handleSubmit(() => setStep('confirm'))}
          className="w-full h-11 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-black rounded-xl text-xs gap-2"
        >
          Ke Ringkasan
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  )
}
