
"use client"

import { useState, useEffect } from "react"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { QuickActions } from "@/components/dashboard/quick-actions"
import { PPOBGrid } from "@/components/dashboard/ppob-grid"
import { BottomNav } from "@/components/dashboard/bottom-nav"
import { Sun, Loader2 } from "lucide-react"
import { 
  useUser, 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  initiateAnonymousSignIn,
  useAuth,
  setDocumentNonBlocking
} from "@/firebase"
import { collection, query, orderBy, limit, doc } from "firebase/firestore"

export default function Home() {
  const [activeTab, setActiveTab] = useState('home')
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const auth = useAuth()

  // Auto sign-in if not authenticated
  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      initiateAnonymousSignIn(auth)
    }
  }, [user, isUserLoading, auth])

  // Memoize collections/queries
  const accountsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return collection(db, "users", user.uid, "accounts")
  }, [db, user])

  const transactionsQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(
      collection(db, "users", user.uid, "transactions"),
      orderBy("transactionDate", "desc"),
      limit(5)
    )
  }, [db, user])

  const { data: accounts, isLoading: isAccountsLoading } = useCollection(accountsQuery)
  const { data: transactions, isLoading: isTransactionsLoading } = useCollection(transactionsQuery)

  // Calculate balances
  const cashBalance = accounts?.find(a => a.id === 'cash')?.balance || 0
  const digitalBalance = accounts?.find(a => a.id === 'digital')?.balance || 0
  const totalBalance = cashBalance + digitalBalance

  // Initialize accounts if they don't exist
  useEffect(() => {
    if (user && db && accounts && accounts.length === 0 && !isAccountsLoading) {
      const cashRef = doc(db, "users", user.uid, "accounts", "cash")
      const digitalRef = doc(db, "users", user.uid, "accounts", "digital")
      
      setDocumentNonBlocking(cashRef, { id: 'cash', name: 'Kas Tunai', balance: 0, type: 'Cash Account' }, { merge: true })
      setDocumentNonBlocking(digitalRef, { id: 'digital', name: 'Digital Wallet', balance: 0, type: 'Digital Wallet' }, { merge: true })
    }
  }, [user, accounts, db, isAccountsLoading])

  if (isUserLoading || (user && isAccountsLoading)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#121212]">
        <Loader2 className="w-8 h-8 text-[#00bfa5] animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#121212] text-white pb-24">
      {/* Header */}
      <header className="sticky top-0 z-50 px-6 py-4 flex justify-between items-center bg-[#121212]/95 backdrop-blur-md border-b border-white/5">
        <div>
          <p className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase">Selamat Malam,</p>
          <h1 className="text-lg font-bold truncate max-w-[200px]">
            {user?.isAnonymous ? 'Agen Baru' : (user?.displayName || 'User Device')}
          </h1>
        </div>
        <button className="p-2.5 bg-[#1e1e1e] rounded-xl text-yellow-500 shadow-lg active:scale-95 transition-transform">
          <Sun className="w-5 h-5 fill-current" />
        </button>
      </header>

      <main className="flex-1 space-y-8 pt-6">
        {/* Balance Card */}
        <section className="px-5">
          <BalanceCard 
            total={totalBalance}
            cashBalance={cashBalance} 
            digitalBalance={digitalBalance} 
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
