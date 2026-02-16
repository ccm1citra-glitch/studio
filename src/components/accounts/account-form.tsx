"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  useFirestore, 
  setDocumentNonBlocking, 
  updateDocumentNonBlocking,
  useCollection,
  useMemoFirebase
} from "@/firebase"
import { doc, collection, query, where } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { CashAccount } from "@/lib/types"
import { useState, useEffect, useRef } from "react"
import { Search, ChevronsUpDown, Check } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

const formSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  type: z.enum(["cash", "bank", "ewallet", "ppob", "merchant"]),
  balance: z.coerce.number().min(0, "Saldo tidak boleh negatif"),
  mdrRate: z.coerce.number().min(0).max(1).optional(),
  settlementTargetId: z.string().optional(),
})

interface AccountFormProps {
  onSuccess: () => void
  agentAccountId: string
  initialData?: CashAccount
}

export function AccountForm({ onSuccess, agentAccountId, initialData }: AccountFormProps) {
  const db = useFirestore()
  const [displayBalance, setDisplayBalance] = useState("")
  const [bankSearch, setBankSearch] = useState("")
  const [bankOpen, setBankOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  
  // Force focus search input when bank selection opens to trigger virtual keyboard
  useEffect(() => {
    if (bankOpen) {
      const timer = setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
          // Direct interaction often required for mobile keyboard
          searchInputRef.current.click();
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [bankOpen])

  // Fetch existing bank accounts for settlement target selection
  const bankAccountsQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(
      collection(db, "agent_accounts", agentAccountId, "cash_accounts"),
      where("type", "==", "bank")
    )
  }, [db, agentAccountId])
  
  const { data: bankAccounts } = useCollection<CashAccount>(bankAccountsQuery)

  const filteredBanks = bankAccounts?.filter(acc => 
    acc.name.toLowerCase().includes(bankSearch.toLowerCase())
  ) || []

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || "",
      type: initialData?.type || "bank",
      balance: initialData?.balance || 0,
      mdrRate: initialData?.mdrRate || 0,
      settlementTargetId: initialData?.settlementTargetId || "",
    },
  })

  const watchType = form.watch("type")

  // Sync display balance with initial value
  useEffect(() => {
    if (initialData?.balance !== undefined) {
      setDisplayBalance(new Intl.NumberFormat('id-ID').format(initialData.balance))
    }
  }, [initialData])

  const handleBalanceChange = (e: React.ChangeEvent<HTMLInputElement>, onChange: (val: number) => void) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, "")
    const numValue = rawValue === "" ? 0 : parseInt(rawValue, 10)
    
    // Update numeric value in form
    onChange(numValue)
    
    // Update display value with formatting
    setDisplayBalance(new Intl.NumberFormat('id-ID').format(numValue))
  }

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (!db) return

    const accountId = initialData?.id || `acc-${Date.now()}`
    const accountRef = doc(db, "agent_accounts", agentAccountId, "cash_accounts", accountId)
    
    const accountData = {
      ...values,
      id: accountId,
      agentAccountId: agentAccountId,
      // Ensure numeric types
      balance: Number(values.balance),
      mdrRate: watchType === 'merchant' ? Number(values.mdrRate) : 0,
    }

    if (initialData) {
      updateDocumentNonBlocking(accountRef, accountData)
    } else {
      setDocumentNonBlocking(accountRef, accountData, { merge: true })
    }

    onSuccess()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 py-2">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-bold uppercase text-muted-foreground">Nama Akun / Bank</FormLabel>
              <FormControl>
                <Input placeholder="Contoh: BRI Utama / Laci Kasir" className="h-12 bg-white/5 border-white/10 rounded-xl" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-bold uppercase text-muted-foreground">Tipe Kas</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl">
                    <SelectValue placeholder="Pilih tipe" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="bg-[#1e1e1e] border-white/10 text-white">
                  <SelectItem value="cash">Tunai Fisik</SelectItem>
                  <SelectItem value="bank">Rekening Bank</SelectItem>
                  <SelectItem value="ewallet">E-Wallet</SelectItem>
                  <SelectItem value="ppob">Dompet PPOB</SelectItem>
                  <SelectItem value="merchant">Merchant (QRIS/EDC)</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="balance"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs font-bold uppercase text-muted-foreground">Saldo Awal</FormLabel>
              <FormControl>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#00bfa5]">Rp</span>
                  <Input 
                    type="text" 
                    inputMode="numeric"
                    value={displayBalance}
                    onChange={(e) => handleBalanceChange(e, field.onChange)}
                    placeholder="0"
                    className="h-12 pl-12 bg-white/5 border-white/10 rounded-xl font-bold text-lg" 
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {watchType === 'merchant' && (
          <div className="space-y-5 p-4 bg-white/5 rounded-2xl border border-white/5">
            <FormField
              control={form.control}
              name="mdrRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold uppercase text-muted-foreground">Biaya MDR (Desimal)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="0.0001" 
                      placeholder="0.007 untuk 0.7%" 
                      className="h-12 bg-white/5 border-white/10 rounded-xl" 
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription className="text-[10px]">
                    Contoh: 0.15% = 0.0015. Saldo cair = Nilai - (Nilai * MDR)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="settlementTargetId"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel className="text-xs font-bold uppercase text-muted-foreground">Cari Nama Akun Tujuan</FormLabel>
                  <Popover open={bankOpen} onOpenChange={setBankOpen} modal={false}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "w-full h-12 justify-between bg-white/5 border-white/10 rounded-xl font-normal text-left",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          <span className="truncate">
                            {field.value
                              ? bankAccounts?.find((acc) => acc.id === field.value)?.name
                              : "Cari Nama Akun..."}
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
                        // Bypass Radix focus trap to allow manual focus trigger
                        e.preventDefault();
                      }}
                    >
                      <div className="p-3 border-b border-white/5 pointer-events-auto">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                          <input
                            ref={searchInputRef}
                            type="text"
                            inputMode="text"
                            placeholder="Ketik nama bank..."
                            className="flex h-10 w-full rounded-lg bg-white/10 border border-white/10 pl-10 pr-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00bfa5]/30 disabled:cursor-not-allowed disabled:opacity-50 pointer-events-auto"
                            value={bankSearch}
                            onChange={(e) => setBankSearch(e.target.value)}
                            onPointerDown={(e) => e.stopPropagation()}
                            autoComplete="off"
                          />
                        </div>
                      </div>
                      <ScrollArea className="h-64 pointer-events-auto">
                        <div className="p-1">
                          {filteredBanks.length > 0 ? (
                            filteredBanks.map((acc) => (
                              <button
                                key={acc.id}
                                type="button"
                                onClick={() => {
                                  field.onChange(acc.id)
                                  setBankOpen(false)
                                  setBankSearch("")
                                }}
                                className={cn(
                                  "w-full flex items-center justify-between p-3 rounded-lg text-left transition-colors hover:bg-white/5 group",
                                  field.value === acc.id ? "bg-white/10" : "transparent"
                                )}
                              >
                                <span className="font-bold text-sm group-hover:text-[#00bfa5] transition-colors">{acc.name}</span>
                                {field.value === acc.id && <Check className="h-4 w-4 text-[#00bfa5]" />}
                              </button>
                            ))
                          ) : (
                            <div className="p-8 text-center text-sm text-muted-foreground">
                              Bank tidak ditemukan
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </PopoverContent>
                  </Popover>
                  <FormDescription className="text-[10px]">Cari & pilih akun bank untuk menampung dana cair</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <Button type="submit" className="w-full h-14 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-bold rounded-2xl text-lg shadow-lg mt-4 transition-all active:scale-95">
          {initialData ? "Simpan Perubahan" : "Buat Akun Kas"}
        </Button>
      </form>
    </Form>
  )
}
