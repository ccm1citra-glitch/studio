"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  useFirestore, 
  setDocumentNonBlocking, 
  updateDocumentNonBlocking 
} from "@/firebase"
import { doc, collection } from "firebase/firestore"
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
import { CashAccount } from "@/lib/types"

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

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (!db) return

    const accountId = initialData?.id || `acc-${Date.now()}`
    const accountRef = doc(db, "agent_accounts", agentAccountId, "cash_accounts", accountId)
    
    const accountData = {
      ...values,
      id: accountId,
      agentAccountId: agentAccountId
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
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted-foreground">Rp</span>
                  <Input type="number" className="h-12 pl-12 bg-white/5 border-white/10 rounded-xl font-bold" {...field} />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {watchType === 'merchant' && (
          <>
            <FormField
              control={form.control}
              name="mdrRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold uppercase text-muted-foreground">Biaya MDR (Desimal)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.001" placeholder="0.007 untuk 0.7%" className="h-12 bg-white/5 border-white/10 rounded-xl" {...field} />
                  </FormControl>
                  <FormDescription className="text-[10px]">Contoh: 0.007 untuk 0.7% (QRIS Standard)</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        <Button type="submit" className="w-full h-14 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-bold rounded-2xl text-lg shadow-lg">
          {initialData ? "Simpan Perubahan" : "Buat Akun Kas"}
        </Button>
      </form>
    </Form>
  )
}