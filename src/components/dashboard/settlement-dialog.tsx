"use client"

import { useState } from "react"
import { CashAccount, Transaction } from "@/lib/types"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useFirestore, updateDocumentNonBlocking, useUser } from "@/firebase"
import { doc } from "firebase/firestore"
import { ArrowDownToLine, Loader2, AlertCircle } from "lucide-react"

interface SettlementDialogProps {
  accounts: CashAccount[]
  children: React.ReactNode
}

export function SettlementDialog({ accounts, children }: SettlementDialogProps) {
  const db = useFirestore()
  const { user } = useUser()
  const [isOpen, setIsOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const merchantAccounts = accounts.filter(a => a.type === 'merchant' && a.balance > 0)

  const handleSettle = async (merchant: CashAccount) => {
    if (!db || !user || !merchant.settlementTargetId) return

    setIsProcessing(true)
    
    const targetAccount = accounts.find(a => a.id === merchant.settlementTargetId)
    if (!targetAccount) return

    const mdrRate = merchant.mdrRate || 0
    const fee = Math.floor(merchant.balance * mdrRate)
    const netAmount = merchant.balance - fee

    // 1. Update Merchant Balance to 0
    const merchantRef = doc(db, "agent_accounts", merchant.agentAccountId, "cash_accounts", merchant.id)
    updateDocumentNonBlocking(merchantRef, { balance: 0 })

    // 2. Update Target Account Balance
    const targetRef = doc(db, "agent_accounts", targetAccount.agentAccountId, "cash_accounts", targetAccount.id)
    updateDocumentNonBlocking(targetRef, { balance: targetAccount.balance + netAmount })

    // 3. Record Transaction
    const txId = `settle-${Date.now()}`
    const txRef = doc(db, "agent_accounts", merchant.agentAccountId, "transactions", txId)
    const transaction: Transaction = {
      id: txId,
      agentAccountId: merchant.agentAccountId,
      date: new Date().toISOString(),
      amount: merchant.balance,
      fee: fee,
      netAmount: netAmount,
      type: 'Transfer',
      serviceType: 'Settlement Merchant',
      fromAccountId: merchant.id,
      toAccountId: targetAccount.id,
      description: `Settlement ${merchant.name} ke ${targetAccount.name}`,
      recordedBy: user.displayName || user.email || 'Unknown'
    }
    
    import("@/firebase").then(({ setDocumentNonBlocking }) => {
      setDocumentNonBlocking(txRef, transaction, { merge: true })
    })

    setIsProcessing(false)
    setIsOpen(false)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="bg-[#1e1e1e] border-white/10 text-white max-w-[95vw] sm:max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <ArrowDownToLine className="w-6 h-6 text-[#00bfa5]" />
            Settlement Merchant
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {merchantAccounts.length > 0 ? (
            merchantAccounts.map((merchant) => {
              const target = accounts.find(a => a.id === merchant.settlementTargetId)
              const fee = Math.floor(merchant.balance * (merchant.mdrRate || 0))
              const net = merchant.balance - fee

              return (
                <div key={merchant.id} className="bg-white/5 border border-white/5 p-4 rounded-2xl space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-sm">{merchant.name}</h3>
                      <p className="text-[10px] text-muted-foreground">Tujuan: {target?.name || 'Belum diatur'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#00bfa5]">{formatCurrency(merchant.balance)}</p>
                      <p className="text-[9px] text-red-400">MDR: {merchant.mdrRate ? `${(merchant.mdrRate * 100).toFixed(2)}%` : '0%'}</p>
                    </div>
                  </div>
                  
                  <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                    <div>
                      <p className="text-[9px] text-muted-foreground uppercase font-bold">Dana Cair (Net)</p>
                      <p className="text-sm font-bold">{formatCurrency(net)}</p>
                    </div>
                    <Button 
                      onClick={() => handleSettle(merchant)}
                      disabled={isProcessing || !merchant.settlementTargetId}
                      size="sm"
                      className="bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white h-9 rounded-xl px-4 text-xs font-bold"
                    >
                      {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Cairkan"}
                    </Button>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="py-10 text-center space-y-3 opacity-50">
              <AlertCircle className="w-12 h-12 mx-auto" />
              <p className="text-sm">Tidak ada saldo merchant yang perlu dicairkan.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
