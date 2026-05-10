import { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { listen, UnlistenFn } from '@tauri-apps/api/event'
import { calcAccountStats, getQuota, getUsed } from '../utils/accountStats'
import { Account } from '../types/account'

interface LocalToken {
    refreshToken?: string;
    accessToken?: string;
}

interface AccountStats {
    total: number;
    active: number;
    unavailable: number;
    pro: number;
    proPlus: number;
    usagePercent: number;
    totalQuota: number;
    totalUsed: number;
    remaining: number;
    totalQuotaStr: string;
    totalUsedStr: string;
    remainingStr: string;
}

interface QuotaInfo {
    quota: number;
    used: number;
    percent: number;
}

interface AccountContextValue {
    accounts: Account[];
    localToken: LocalToken | null;
    loading: boolean;
    refreshing: boolean;
    error: any;
    stats: AccountStats;
    currentAccount: Account | null | undefined;
    currentQuotaInfo: QuotaInfo;
    refresh: () => Promise<void>;
    refreshAccount: (id: string) => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [localToken, setLocalToken] = useState<LocalToken | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<any>(null)

  // Load data
  const loadData = useCallback(async () => {
    try {
      setError(null)
      const [accountsData, localData] = await Promise.all([
        invoke<Account[]>('get_accounts'),
        invoke<LocalToken>('get_kiro_local_token').catch(() => null)
      ])
      setAccounts(accountsData || [])
      setLocalToken(localData as LocalToken | null)
    } catch (e) {
      setError(e)
    }
  }, [])

  // Initial load + event listeners
  useEffect(() => {
    let unlistenLogin: UnlistenFn | null = null
    let unlistenAccounts: UnlistenFn | null = null
    let mounted = true
    
    const setup = async () => {
      // Refresh data on login-success event
      unlistenLogin = await listen('login-success', () => {
        if (!mounted) return
        loadData()
      })
      
      // Listen for account data changes
      unlistenAccounts = await listen('accounts-updated', () => {
        if (!mounted) return
        loadData()
      })
    }
    
    loadData().finally(() => {
      if (mounted) setLoading(false)
    })
    setup()
    
    return () => {
      mounted = false
      if (unlistenLogin) unlistenLogin()
      if (unlistenAccounts) unlistenAccounts()
    }
  }, [loadData])

  // Refresh all data
  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await loadData()
    } finally {
      setTimeout(() => setRefreshing(false), 300)
    }
  }, [loadData])

  // Refresh a single account
  const refreshAccount = useCallback(async (id: string) => {
    try {
      const result = await invoke<{ warning?: string }>('sync_account', { id })
      if (result.warning) {
        console.warn(`[Account Sync Warning] ${result.warning}`)
      }
    } catch (e) {
      // Error handling
    }
    await loadData()
  }, [loadData])

  // Cached statistics
  const stats = useMemo(() => calcAccountStats(accounts), [accounts])

  // Cached current account match
  const currentAccount = useMemo(() => {
    if (!localToken) return null
    return accounts.find(a =>
      (localToken.refreshToken && a.refreshToken === localToken.refreshToken) ||
      (localToken.accessToken && a.accessToken === localToken.accessToken)
    )
  }, [accounts, localToken])

  // Current account quota info
  const currentQuotaInfo = useMemo<QuotaInfo>(() => {
    if (!currentAccount) return { quota: 0, used: 0, percent: 0 }
    const quota = getQuota(currentAccount)
    const used = getUsed(currentAccount)
    const percent = quota > 0 ? Number((used / quota * 100).toFixed(1)) : 0
    return { quota, used, percent }
  }, [currentAccount])

  const value: AccountContextValue = {
    accounts,
    localToken,
    loading,
    refreshing,
    error,
    stats,
    currentAccount,
    currentQuotaInfo,
    refresh,
    refreshAccount
  }

  return (
    <AccountContext.Provider value={value}>
      {children}
    </AccountContext.Provider>
  )
}

export function useAccount() {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error('useAccount must be used within AccountProvider')
  return ctx
}
