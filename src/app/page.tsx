
"use client"

import { useState, useEffect } from "react"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { PPOBGrid } from "@/components/dashboard/ppob-grid"
import { BottomNav } from "@/components/dashboard/bottom-nav"
import { Sun, Loader2, LogIn, ShieldCheck, User as UserIcon, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { 
  useUser, 
  useFirestore, 
  useCollection, 
  useDoc,
  useMemoFirebase,
  useAuth,
  setDocumentNonBlocking
} from "@/firebase"
import { collection, query, orderBy, limit, doc } from "firebase/firestore"
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth"

const SHARED_AGENT_ID = "shared-agent-001"

export default function Home() {
  const [activeTab, setActiveTab] = useState('home')
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const auth = useAuth()
  const { toast } = useToast()

  // Google Login Handler
  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider()
    try {
      await signInWithPopup(auth, provider)
    } catch (error: any) {
      // Menggunakan console.warn agar tidak memicu error overlay NextJS yang mengganggu
      console.warn("Login info:", error.code)
      
      if (error.code === 'auth/operation-not-allowed') {
        toast({
          variant: "destructive",
          title: "Konfigurasi Diperlukan",
          description: "Google Sign-In belum diaktifkan di Firebase Console. Silakan buka menu Authentication > Sign-in method di Firebase Console dan aktifkan Google.",
        })
      } else if (error.code !== 'auth/cancelled-popup-request' && error.code !== 'auth/popup-closed-by-user') {
        toast({
          variant: "destructive",
          title: "Login Gagal",
          description: error.message || "Terjadi kesalahan saat mencoba login.",
        })
      }
    }
  }

  // Fetch User Profile to get Shared Agent ID
  const userRef = useMemoFirebase(() => {
    if (!db || !user) return null
    return doc(db, "users", user.uid)
  }, [db, user])
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userRef)

  // Memoize shared data based on userProfile.agentAccountId or fallback for initialization
  const sharedAccountId = userProfile?.agentAccountId || (user ? SHARED_AGENT_ID : null)

  const agentRef = useMemoFirebase(() => {
    if (!db || !sharedAccountId) return null
    return doc(db, "agent_accounts", sharedAccountId)
  }, [db, sharedAccountId])

  const transactionsQuery = useMemoFirebase(() => {
    if (!db || !sharedAccountId) return null
    return query(
      collection(db, "agent_accounts", sharedAccountId, "transactions"),
      orderBy("transactionDate", "desc"),
      limit(5)
    )
  }, [db, sharedAccountId])

  const { data: agentData, isLoading: isAgentLoading } = useDoc(agentRef)
  const { data: transactions, isLoading: isTransactionsLoading } = useCollection(transactionsQuery)

  // Initialize profile if new user
  useEffect(() => {
    if (user && db && !userProfile && !isProfileLoading) {
      const newUserProfile = {
        id: user.uid,
        email: user.email,
        name: user.displayName,
        role: "admin", // Default to admin for prototype accessibility
        agentAccountId: SHARED_AGENT_ID
      }
      setDocumentNonBlocking(doc(db, "users", user.uid), newUserProfile, { merge: true })
    }
  }, [user, userProfile, db, isProfileLoading])

  // Initialize shared agent account if it doesn't exist
  useEffect(() => {
    if (user && db && sharedAccountId && !agentData && !isAgentLoading) {
      setDocumentNonBlocking(doc(db, "agent_accounts", sharedAccountId), {
        id: sharedAccountId,
        name: "Agen Emerald Utama",
        cashBalance: 5250000,
        digitalBalance: 20300000,
        totalBalance: 25550000
      }, { merge: true })
    }
  }, [user, agentData, db, isAgentLoading, sharedAccountId])

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#121212]">
        <Loader2 className="w-8 h-8 text-[#00bfa5] animate-spin" />
      </div>
    )
  }

  // Login Screen
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#121212] px-6 text-white text-center">
        <div className="w-20 h-20 bg-[#00695c] rounded-3xl flex items-center justify-center mb-8 shadow-2xl">
          <ShieldCheck className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold mb-2">BriCashFlow</h1>
        <p className="text-muted-foreground mb-12 max-w-xs text-sm">
          Aplikasi Manajemen Kas Khusus Agen BRILink. Silakan login untuk mengelola kas bersama tim Anda.
        </p>
        <Button 
          onClick={handleGoogleLogin}
          className="w-full h-14 bg-white text-black hover:bg-white/90 rounded-2xl font-bold flex items-center justify-center gap-3 text-lg"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
          Login dengan Google
        </Button>
        <div className="mt-8 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 max-w-xs">
          <div className="flex items-center gap-2 text-amber-500 text-[10px] font-bold uppercase tracking-wider mb-1">
            <AlertCircle className="w-3 h-3" />
            Catatan Developer
          </div>
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Penting: Buka Firebase Console &gt; Authentication &gt; Sign-in Method, lalu aktifkan Google agar login berfungsi.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#121212] text-white pb-24">
      {/* Header */}
      <header className="sticky top-0 z-50 px-6 py-4 flex justify-between items-center bg-[#121212]/95 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#00bfa5] to-[#00695c] flex items-center justify-center border-2 border-white/10">
            {userProfile?.role === 'admin' ? <ShieldCheck className="w-5 h-5" /> : <UserIcon className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">
                {userProfile?.role === 'admin' ? 'Administrator' : 'Kasir'}
              </span>
            </div>
            <h1 className="text-sm font-bold truncate max-w-[150px]">
              {user.displayName}
            </h1>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => signOut(auth)}
            className="p-2.5 bg-[#1e1e1e] rounded-xl text-red-400 border border-white/5 active:scale-95 transition-transform"
          >
            <LogIn className="w-5 h-5 rotate-180" />
          </button>
          <button className="p-2.5 bg-[#1e1e1e] rounded-xl text-yellow-500 border border-white/5 shadow-lg active:scale-95 transition-transform">
            <Sun className="w-5 h-5 fill-current" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-8 pt-6">
        {/* Balance Card - Data from AgentAccount */}
        <section className="px-5">
          <BalanceCard 
            total={agentData?.totalBalance || 0}
            cashBalance={agentData?.cashBalance || 0} 
            digitalBalance={agentData?.digitalBalance || 0} 
          />
        </section>

        {/* Layanan Keagenan Section */}
        <section className="px-6 space-y-4">
          <h2 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase px-1">Layanan Keagenan</h2>
          <QuickActions />
        </section>

        {/* PPOB & Billers Section */}
        <section className="px-5">
          <div className="bg-[#1e1e1e] rounded-[2.5rem] p-6 shadow-sm border border-white/5">
            <h2 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase mb-6">PPOB & Billers</h2>
            <PPOBGrid />
          </div>
        </section>
      </main>

      {/* Navigation Bar */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}
