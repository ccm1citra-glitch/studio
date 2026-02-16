
"use client"

import { useState, useEffect } from "react"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { PPOBGrid } from "@/components/dashboard/ppob-grid"
import { BottomNav } from "@/components/dashboard/bottom-nav"
import { Loader2, LogIn, ShieldCheck, User as UserIcon, AlertCircle, Users, CheckCircle2, RefreshCw } from "lucide-react"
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
import { collection, query, orderBy, limit, doc, where } from "firebase/firestore"
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth"
import { cn } from "@/lib/utils"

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
      if (error.code === 'auth/operation-not-allowed') {
        toast({
          variant: "destructive",
          title: "Konfigurasi Diperlukan",
          description: "Google Sign-In belum diaktifkan di Firebase Console.",
        })
      }
    }
  }

  // Fetch User Profile
  const userRef = useMemoFirebase(() => {
    if (!db || !user) return null
    return doc(db, "users", user.uid)
  }, [db, user])
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userRef)

  // Query to count existing admins
  const adminsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(
      collection(db, "users"),
      where("agentAccountId", "==", SHARED_AGENT_ID),
      where("role", "==", "admin")
    )
  }, [db, user])
  const { data: existingAdmins } = useCollection(adminsQuery)
  const adminCount = existingAdmins?.length || 0
  const isAdminQuotaFull = adminCount >= 2

  // Shared data references
  const sharedAccountId = userProfile?.agentAccountId || SHARED_AGENT_ID
  const agentRef = useMemoFirebase(() => {
    if (!db || !user || !sharedAccountId) return null
    return doc(db, "agent_accounts", sharedAccountId)
  }, [db, user, sharedAccountId])

  const { data: agentData, isLoading: isAgentLoading } = useDoc(agentRef)

  // Registration Handler
  const handleRegister = (role: 'admin' | 'kasir') => {
    if (!user || !db) return

    if (role === 'admin' && isAdminQuotaFull) {
      toast({
        variant: "destructive",
        title: "Kuota Admin Penuh",
        description: "Maksimal 2 Admin diperbolehkan.",
      })
      return
    }

    const newUserProfile = {
      id: user.uid,
      email: user.email,
      name: user.displayName,
      role: role,
      agentAccountId: SHARED_AGENT_ID
    }
    
    setDocumentNonBlocking(doc(db, "users", user.uid), newUserProfile, { merge: true })
    
    toast({
      title: "Pendaftaran Berhasil",
      description: `Selamat datang, Anda terdaftar sebagai ${role === 'admin' ? 'Administrator' : 'Kasir'}.`,
    })
  }

  // Initialize/Reset shared agent account to 0 (Strict Clean State)
  useEffect(() => {
    if (user && db && !isAgentLoading && userProfile) {
      const isMockData = agentData?.totalBalance === 25550000 || agentData?.cashBalance === 5250000;
      
      if (!agentData || isMockData) {
        setDocumentNonBlocking(doc(db, "agent_accounts", SHARED_AGENT_ID), {
          id: SHARED_AGENT_ID,
          name: "Agen Emerald Utama",
          cashBalance: 0,
          digitalBalance: 0,
          totalBalance: 0,
          lastInitialized: new Date().toISOString()
        }, { merge: true })
      }
    }
  }, [user, agentData, db, isAgentLoading, userProfile])

  const handleRefresh = () => {
    window.location.reload()
  }

  // Optimized Loading State: Only block if we're sure we need to check auth for the first time
  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#121212]">
        <Loader2 className="w-8 h-8 text-[#00bfa5] animate-spin" />
      </div>
    )
  }

  // 1. Login Screen (if not authenticated)
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#121212] px-6 text-white text-center">
        <div className="w-20 h-20 bg-[#00695c] rounded-3xl flex items-center justify-center mb-8 shadow-2xl">
          <ShieldCheck className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold mb-2">BriCashFlow</h1>
        <p className="text-muted-foreground mb-8 max-w-xs text-sm leading-relaxed">
          Manajemen Kas Bersama Agen BRILink. Silakan login untuk melanjutkan.
        </p>
        
        <div className="w-full max-w-xs space-y-6">
          <Button 
            onClick={handleGoogleLogin}
            className="w-full h-14 bg-white text-black hover:bg-white/90 rounded-2xl font-bold flex items-center justify-center gap-3 text-lg"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
            Login dengan Google
          </Button>

          <div className="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/20">
            <div className="flex items-center gap-2 text-yellow-500 mb-1">
              <AlertCircle className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Info</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Pastikan Google Sign-In sudah aktif di Firebase Console (Authentication {'>'} Sign-in Method).
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Still loading profile but we have the user
  if (isProfileLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#121212]">
        <Loader2 className="w-8 h-8 text-[#00bfa5] animate-spin" />
      </div>
    )
  }

  // 2. Role Selection Screen (Registration)
  if (!userProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#121212] px-6 text-white">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-2">
            <Users className="w-12 h-12 text-[#00bfa5] mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Pilih Peran Anda</h2>
            <p className="text-sm text-muted-foreground">
              Halo {user.displayName}, tentukan peran Anda di akun <span className="text-white font-medium">Agen Emerald</span>.
            </p>
          </div>

          <div className="grid gap-4">
            <button
              disabled={isAdminQuotaFull}
              onClick={() => handleRegister('admin')}
              className={cn(
                "relative flex items-center gap-4 p-5 rounded-2xl border-2 transition-all text-left",
                isAdminQuotaFull 
                  ? "bg-white/5 border-white/5 opacity-50 cursor-not-allowed" 
                  : "bg-[#1e1e1e] border-white/5 hover:border-[#00bfa5]/50 active:scale-[0.98]"
              )}
            >
              <div className="w-12 h-12 rounded-xl bg-[#00695c]/20 flex items-center justify-center text-[#00bfa5]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">Administrator</h3>
                  {isAdminQuotaFull && <span className="text-[10px] bg-red-500/20 text-red-500 px-2 py-0.5 rounded-full font-bold uppercase">Penuh</span>}
                </div>
                <p className="text-xs text-muted-foreground">Akses penuh, kelola saldo & anggota.</p>
              </div>
            </button>

            <button
              onClick={() => handleRegister('kasir')}
              className="relative flex items-center gap-4 p-5 rounded-2xl border-2 bg-[#1e1e1e] border-white/5 hover:border-[#00bfa5]/50 active:scale-[0.98] transition-all text-left"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400">
                <UserIcon className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold">Kasir</h3>
                <p className="text-xs text-muted-foreground">Catat transaksi harian & mutasi kas.</p>
              </div>
            </button>
          </div>

          <div className="pt-4 text-center">
            <p className="text-[11px] text-muted-foreground">
              Admin terdaftar: <span className="text-white font-bold">{adminCount}/2</span>
            </p>
          </div>
        </div>
      </div>
    )
  }

  // 3. Main Dashboard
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
              <span className={cn(
                "text-[10px] font-bold tracking-widest uppercase",
                userProfile?.role === 'admin' ? "text-[#00bfa5]" : "text-blue-400"
              )}>
                {userProfile?.role === 'admin' ? 'Administrator' : 'Kasir'}
              </span>
            </div>
            <h1 className="text-sm font-bold truncate max-w-[150px]">
              {user.displayName}
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-white border border-white/5 active:scale-95 transition-all"
            title="Refresh Data"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
          <button 
            onClick={() => signOut(auth)}
            className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-red-400 border border-white/5 active:scale-95 transition-all"
            title="Log Out"
          >
            <LogIn className="w-5 h-5 rotate-180" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-8 pt-6">
        <section className="px-5">
          {isAgentLoading ? (
            <div className="h-40 w-full bg-[#1e1e1e] animate-pulse rounded-[2rem] border border-white/5" />
          ) : (
            <BalanceCard 
              total={agentData?.totalBalance || 0}
              cashBalance={agentData?.cashBalance || 0} 
              digitalBalance={agentData?.digitalBalance || 0} 
            />
          )}
        </section>

        <section className="px-6 space-y-4">
          <h2 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase px-1">Layanan Keagenan</h2>
          <QuickActions />
        </section>

        <section className="px-5">
          <div className="bg-[#1e1e1e] rounded-[2.5rem] p-6 shadow-sm border border-white/5">
            <h2 className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase mb-6">PPOB & Billers</h2>
            <PPOBGrid />
          </div>
        </section>
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}
