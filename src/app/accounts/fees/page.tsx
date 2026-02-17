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
import { collection, doc, query, where, orderBy } from "firebase/firestore"
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Pencil, 
  Loader2, 
  History,
  AlertCircle,
  Save,
  RefreshCw,
  X
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { FeeRangeRule, FeeServiceType } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

const SHARED_AGENT_ID = "shared-agent-001"

const SERVICE_TABS: { id: FeeServiceType; label: string }[] = [
  { id: 'transfer-bank', label: 'Transfer Bank' },
  { id: 'tarik-tunai', label: 'Tarik Tunai' },
  { id: 'tarik-tunai-kjp', label: 'Tarik Tunai KJP' },
]

export default function FeeManagementPage() {
  const router = useRouter()
  const { user } = useUser()
  const db = useFirestore()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState<FeeServiceType>('transfer-bank')
  const [editingId, setEditingId] = useState<string | null>(null)
  
  // Form State
  const [min, setMin] = useState("")
  const [max, setMax] = useState("")
  const [fee, setFee] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  // Auth Check
  const userRef = useMemoFirebase(() => {
    if (!db || !user) return null
    return doc(db, "users", user.uid)
  }, [db, user])
  const { data: userProfile } = useDoc(userRef)
  const isAdmin = userProfile?.role === 'admin'

  // Fetch Rules
  const rulesQuery = useMemoFirebase(() => {
    if (!db) return null
    return query(
      collection(db, "agent_accounts", SHARED_AGENT_ID, "fee_rules"),
      where("serviceType", "==", activeTab),
      orderBy("min", "asc")
    )
  }, [db, activeTab])
  const { data: rules, isLoading } = useCollection<FeeRangeRule>(rulesQuery)

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID').format(val)
  }

  const handleAddOrUpdate = () => {
    if (!db) return
    const minVal = parseInt(min.replace(/[^0-9]/g, ""))
    const maxVal = parseInt(max.replace(/[^0-9]/g, ""))
    const feeVal = parseInt(fee.replace(/[^0-9]/g, ""))

    if (isNaN(minVal) || isNaN(maxVal) || isNaN(feeVal)) {
      toast({ variant: "destructive", title: "Input tidak valid" })
      return
    }

    setIsSaving(true)
    const ruleId = editingId || `fee-${Date.now()}`
    const ruleRef = doc(db, "agent_accounts", SHARED_AGENT_ID, "fee_rules", ruleId)

    const ruleData: FeeRangeRule = {
      id: ruleId,
      agentAccountId: SHARED_AGENT_ID,
      serviceType: activeTab,
      min: minVal,
      max: maxVal,
      fee: feeVal
    }

    setDocumentNonBlocking(ruleRef, ruleData, { merge: true })
    
    // Reset Form
    setMin("")
    setMax("")
    setFee("")
    setEditingId(null)
    setIsSaving(false)
    toast({ title: editingId ? "Tarif diperbarui" : "Tarif ditambahkan" })
  }

  const handleDelete = (id: string) => {
    if (!db) return
    if (confirm("Hapus rentang tarif ini?")) {
      deleteDocumentNonBlocking(doc(db, "agent_accounts", SHARED_AGENT_ID, "fee_rules", id))
      toast({ title: "Tarif dihapus" })
    }
  }

  const startEdit = (rule: FeeRangeRule) => {
    setEditingId(rule.id)
    setMin(formatCurrency(rule.min))
    setMax(formatCurrency(rule.max))
    setFee(formatCurrency(rule.fee))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!isAdmin && userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#121212] p-6 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-xl font-bold">Akses Terbatas</h1>
        <p className="text-sm text-muted-foreground mt-2">Hanya Administrator yang dapat mengelola tarif jasa.</p>
        <Button onClick={() => router.back()} className="mt-6 bg-[#00bfa5]">Kembali</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#0a56a4] text-white">
      {/* Header */}
      <header className="px-6 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-black">Tarif Jasa Transfer</h1>
          </div>
          <Button 
            variant="outline" 
            onClick={() => router.back()} 
            className="rounded-xl border-white/20 bg-white/10 text-xs font-bold h-9 px-4 hover:bg-white/20"
          >
            Kembali
          </Button>
        </div>
        <p className="text-sm opacity-80">Otomatis isi biaya layanan di transfer</p>
        
        {/* Service Tabs */}
        <div className="flex bg-black/20 p-1 rounded-2xl gap-1">
          {SERVICE_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id)
                setEditingId(null)
                setMin("")
                setMax("")
                setFee("")
              }}
              className={cn(
                "flex-1 py-3 text-[11px] font-bold rounded-xl transition-all",
                activeTab === tab.id ? "bg-white text-[#0a56a4] shadow-lg" : "text-white/60 hover:text-white"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 p-5 space-y-6 max-w-2xl mx-auto w-full pb-24">
        
        {/* Input Card */}
        <div className="bg-white/10 backdrop-blur-md rounded-[2.5rem] p-6 border border-white/10 space-y-5">
          <h3 className="text-xs font-bold uppercase tracking-widest opacity-80">
            {editingId ? "Edit Rentang" : "Tambah Rentang"}
          </h3>
          
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase opacity-60 ml-1">Min</label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold opacity-40">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={min}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "")
                    setMin(val ? formatCurrency(parseInt(val)) : "")
                  }}
                  className="w-full h-12 bg-white text-[#0a56a4] rounded-xl pl-7 pr-2 font-bold text-sm focus:outline-none"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase opacity-60 ml-1">Max</label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold opacity-40">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={max}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "")
                    setMax(val ? formatCurrency(parseInt(val)) : "")
                  }}
                  className="w-full h-12 bg-white text-[#0a56a4] rounded-xl pl-7 pr-2 font-bold text-sm focus:outline-none"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase opacity-60 ml-1">Jasa</label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold opacity-40">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={fee}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "")
                    setFee(val ? formatCurrency(parseInt(val)) : "")
                  }}
                  className="w-full h-12 bg-white text-[#0a56a4] rounded-xl pl-7 pr-2 font-bold text-sm focus:outline-none"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {editingId && (
              <Button 
                variant="outline"
                onClick={() => {
                  setEditingId(null)
                  setMin("")
                  setMax("")
                  setFee("")
                }}
                className="flex-1 h-12 bg-white/5 border-white/20 text-white rounded-xl font-bold"
              >
                Batal
              </Button>
            )}
            <Button 
              onClick={handleAddOrUpdate}
              disabled={!min || !max || !fee || isSaving}
              className="flex-[2] h-12 bg-white text-[#0a56a4] hover:bg-white/90 font-black rounded-xl text-sm gap-2"
            >
              {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : editingId ? <Save className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {editingId ? "Simpan Perubahan" : "Tambah"}
            </Button>
          </div>
        </div>

        {/* List Card */}
        <div className="bg-white rounded-[2.5rem] text-[#333] overflow-hidden shadow-2xl">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-widest text-[#0a56a4]">Daftar Rentang</h3>
            <button 
              onClick={() => {
                if(confirm("Hapus semua tarif untuk layanan ini?")) {
                  rules?.forEach(r => deleteDocumentNonBlocking(doc(db, "agent_accounts", SHARED_AGENT_ID, "fee_rules", r.id)))
                }
              }}
              className="text-[10px] font-bold text-red-500 uppercase tracking-widest px-3 py-1 bg-red-50 rounded-lg"
            >
              Reset
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  <th className="px-6 py-4">No</th>
                  <th className="px-6 py-4">Min</th>
                  <th className="px-6 py-4">Max</th>
                  <th className="px-6 py-4 text-[#0a56a4]">Jasa</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0a56a4]" />
                    </td>
                  </tr>
                ) : rules && rules.length > 0 ? (
                  rules.map((rule, index) => (
                    <tr key={rule.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-6 py-5 text-xs font-bold text-gray-400">{index + 1}</td>
                      <td className="px-6 py-5 text-sm font-medium">{formatCurrency(rule.min)}</td>
                      <td className="px-6 py-5 text-sm font-medium">{formatCurrency(rule.max)}</td>
                      <td className="px-6 py-5 text-sm font-black text-[#0a56a4]">{formatCurrency(rule.fee)}</td>
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => startEdit(rule)}
                            className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-all"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleDelete(rule.id)}
                            className="p-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center opacity-30">
                      <History className="w-10 h-10 mx-auto mb-3" />
                      <p className="text-xs font-bold uppercase tracking-widest">Belum ada tarif</p>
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
