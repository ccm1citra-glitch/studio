"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Wallet, Landmark, ReceiptText } from "lucide-react"

const formSchema = z.object({
  amount: z.coerce.number().positive("Jumlah harus lebih dari 0"),
  type: z.enum(["Income", "Expense"]),
  service: z.enum(["Cash Withdrawal", "Cash Deposit", "Bank Transfer", "Bill Payment", "Top Up", "Other"]),
  wallet: z.enum(["Cash", "Digital"]),
  description: z.string().min(1, "Keterangan wajib diisi"),
})

interface TransactionFormProps {
  onAddTransaction: (data: z.infer<typeof formSchema>) => void
}

export function TransactionForm({ onAddTransaction }: TransactionFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: 0,
      type: "Income",
      service: "Other",
      wallet: "Cash",
      description: "",
    },
  })

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    onAddTransaction(values)
    form.reset()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Jumlah (IDR)</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">Rp</span>
                    <Input 
                      type="number" 
                      placeholder="0" 
                      className="h-16 pl-14 text-2xl font-bold rounded-2xl border-none bg-muted/30 focus-visible:ring-primary/20" 
                      {...field} 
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
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Arah Kas</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-12 rounded-xl border-muted/50">
                        <SelectValue placeholder="Pilih tipe" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Income">Uang Masuk (+)</SelectItem>
                      <SelectItem value="Expense">Uang Keluar (-)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="wallet"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Dompet</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="h-12 rounded-xl border-muted/50">
                        <SelectValue placeholder="Pilih dompet" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Cash">Tunai Fisik</SelectItem>
                      <SelectItem value="Digital">Digital Wallet</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="service"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Layanan</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="h-12 rounded-xl border-muted/50">
                      <SelectValue placeholder="Pilih layanan" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Cash Withdrawal">Tarik Tunai</SelectItem>
                    <SelectItem value="Cash Deposit">Setor Tunai</SelectItem>
                    <SelectItem value="Bank Transfer">Transfer Bank</SelectItem>
                    <SelectItem value="Bill Payment">Bayar Tagihan</SelectItem>
                    <SelectItem value="Top Up">Top Up E-Wallet</SelectItem>
                    <SelectItem value="Other">Lain-lain</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Catatan</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="Nama pelanggan / Ref ID" 
                    className="h-12 rounded-xl border-muted/50" 
                    {...field} 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" className="w-full h-14 rounded-2xl bg-primary hover:bg-primary/90 text-lg font-bold shadow-md">
          Konfirmasi Transaksi
        </Button>
      </form>
    </Form>
  )
}
