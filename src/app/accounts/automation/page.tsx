
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { 
  useUser, 
  useFirestore, 
  useCollection, 
  useDoc,
  useMemoFirebase,
  setDocumentNonBlocking,
  deleteDocumentNonBlocking
} from "@/firebase"
import { collection, doc, query } from "firebase/firestore"
import { 
  ArrowLeft, 
  Zap, 
  Trash2, 
  Plus, 
  Loader2, 
  Check, 
  X,
  ShieldCheck,
  AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { MASTER_SERVICES } from "@/lib/constants"
import { CashAccount, TransferAutomationRule, AutomationConfig } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

const SHARED_AGENT_ID = "shared-agent-001"

export default function AutomationPage() {
  const router = useRouter()
  const { user } = useUser()
  const db = useFirestore()
  const { toast } = useToast()
  
  const [selectedSourceId, setSelectedSourceId] = useState("")
  const [selectedTarget, setSelectedTarget] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  // Auth & Profile Check
  const userRef = useMemoFirebase(() => {
    if (!db || !user) return null
    return doc(db, "users", user.uid)
  }, [db, user])
  const { data: userProfile } = useDoc(userRef)
  const isAdmin = userProfile?.role === 'admin'

  // Fetch Accounts
  const accountsQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(collection(db, "agent_accounts", SHARED_AGENT_ID, "cash_accounts"))
  }, [db])
  const { data: accounts } = useCollection<CashAccount>(accountsQuery)

  // Fetch Rules
  const rulesQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(collection(db, "agent_accounts", SHARED_AGENT_ID, "transfer_automation"))
  }, [db])
  const { data: rules, isLoading: isRulesLoading } = useCollection<TransferAutomationRule>(rulesQuery)

  // Fetch Global Config
  const configRef = useMemoFirebase(() => {
    if (!db) return null
    return doc(db, "agent_accounts", SHARED_AGENT_ID, "settings", "automation")
  }, [db])
  const { data: config } = useDoc<AutomationConfig>(configRef)

  const handleToggleStatus = (checked: boolean) => {
    if (!db || !configRef) return
    setDocumentNonBlocking(configRef, { isActive: checked }, { merge: true })
    toast({
      title: checked ? "Automasi Aktif" : "Automasi Dimatikan",
      description: checked ? "Sistem akan membantu memilih bank tujuan." : "Sistem kembali ke mode manual."
    })
  }

  const handleAddRule = () => {
    if (!db || !selectedSourceId || !selectedTarget) return
    setIsSaving(true)

    const ruleId = `rule-${selectedSourceId}`
    const ruleRef = doc(db, "agent_accounts", SHARED_AGENT_ID, "transfer_automation", ruleId)
    
    const newRule: TransferAutomationRule = {
      id: ruleId,
      agentAccountId: SHARED_AGENT_ID,
      sourceAccountId: selectedSourceId,
      targetService: selectedTarget
    }

    setDocumentNonBlocking(ruleRef, newRule, { merge: true })
    
    setSelectedSourceId("")
    setSelectedTarget("")
    setIsSaving(false)
    toast({ title: "Aturan Disimpan", description: "Pemetaan otomatis berhasil dibuat." })
  }

  const handleDeleteRule = (ruleId: string) => {
    if (!db) return
    deleteDocumentNonBlocking(doc(db, "agent_accounts", SHARED_AGENT_ID, "transfer_automation", ruleId))
    toast({ title: "Aturan Dihapus" })
  }

  if (!isAdmin && userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#121212] p-6 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-xl font-bold">Akses Terbatas</h1>
        <p className="text-sm text-muted-foreground mt-2">Hanya Administrator yang dapat mengelola fitur automasi.</p>
        <Button onClick={() => router.back()} className="mt-6 bg-[#00bfa5]">Kembali</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 px-6 py-6 flex items-center justify-between bg-[#0a0a0a]/95 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.back()}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-xl font-black">Automasi</h1>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Aturan Transfer Pintar</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => router.back()} className="rounded-xl border-white/10 bg-white/5 text-[10px] font-bold h-9">
          KEMBALI
        </Button>
      </header>

      <main className="flex-1 p-5 space-y-6 max-w-2xl mx-auto w-full pb-24">
        
        {/* Status Card */}
        <div className="bg-[#1e1e1e] rounded-[2rem] p-6 border border-white/5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Status Fitur</p>
              <h2 className={cn(
                "text-2xl font-black transition-colors",
                config?.isActive ? "text-[#00bfa5]" : "text-red-500"
              )}>
                {config?.isActive ? "AKTIF" : "MATI"}
              </h2>
            </div>
            <Switch 
              checked={!!config?.isActive} 
              onCheckedChange={handleToggleStatus}
              className="data-[state=checked]:bg-[#00bfa5]"
            />
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Otomatis memilih bank tujuan berdasarkan akun sumber saat transfer, namun tetap bisa diubah manual oleh kasir.
          </p>
        </div>

        {/* Add Rule Section */}
        <div className="bg-[#1e1e1e] rounded-[2rem] p-6 border border-white/5 space-y-5 shadow-xl">
          <h3 className="text-sm font-bold text-[#00bfa5] uppercase tracking-widest">Tambah Aturan Baru</h3>
          
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1">Pilih Akun Kas Sumber</label>
              <Select value={selectedSourceId} onValueChange={setSelectedSourceId}>
                <SelectTrigger className="h-14 bg-white/5 border-white/10 rounded-2xl font-bold">
                  <SelectValue placeholder="Pilih Akun Kas..." />
                </SelectTrigger>
                <SelectContent className="bg-[#1e1e1e] border-white/10 text-white">
                  {accounts?.map(acc => (
                    <SelectItem key={acc.id} value={acc.id} className="font-bold">{acc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-muted-foreground uppercase ml-1">Target Bank / Service Otomatis</label>
              <Select value={selectedTarget} onValueChange={setSelectedTarget}>
                <SelectTrigger className="h-14 bg-white/5 border-white/10 rounded-2xl font-bold">
                  <SelectValue placeholder="Pilih Bank/Biller..." />
                </SelectTrigger>
                <SelectContent className="bg-[#1e1e1e] border-white/10 text-white">
                  {MASTER_SERVICES.map(service => (
                    <SelectItem key={service} value={service} className="font-bold">{service}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button 
              onClick={handleAddRule}
              disabled={!selectedSourceId || !selectedTarget || isSaving}
              className="w-full h-14 bg-[#00bfa5] hover:bg-[#00bfa5]/90 text-white font-black rounded-2xl text-lg gap-2"
            >
              {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Plus className="w-6 h-6" />}
              Simpan Aturan
            </Button>
          </div>
        </div>

        {/* Rules List Table */}
        <div className="bg-white/[0.02] rounded-[2rem] border border-white/5 overflow-hidden shadow-2xl">
          <div className="p-5 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Daftar Aturan Aktif</h3>
            <span className="text-[10px] bg-white/5 px-3 py-1 rounded-full font-bold">{rules?.length || 0} Aturan</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-white/5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="px-6 py-4">No</th>
                  <th className="px-6 py-4">Akun Sumber</th>
                  <th className="px-6 py-4">Target Otomatis</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isRulesLoading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#00bfa5]" />
                    </td>
                  </tr>
                ) : rules && rules.length > 0 ? (
                  rules.map((rule, index) => {
                    const sourceAccount = accounts?.find(a => a.id === rule.sourceAccountId)
                    return (
                      <tr key={rule.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-5 text-sm font-bold text-muted-foreground">{index + 1}</td>
                        <td className="px-6 py-5">
                          <p className="text-sm font-black">{sourceAccount?.name || "???"}</p>
                          <p className="text-[9px] text-muted-foreground font-bold uppercase">{sourceAccount?.type || "unknown"}</p>
                        </td>
                        <td className="px-6 py-5">
                          <span className="text-sm font-black text-[#00bfa5]">{rule.targetService}</span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center justify-center gap-2">
                            <button 
                              onClick={() => handleDeleteRule(rule.id)}
                              className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-20 text-center opacity-30">
                      <Zap className="w-10 h-10 mx-auto mb-3" />
                      <p className="text-xs font-bold uppercase tracking-widest">Belum ada aturan</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}
