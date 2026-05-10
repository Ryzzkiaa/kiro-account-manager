import { useEffect, useRef } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { emit } from '@tauri-apps/api/event'
import { getConcurrency, runWithConcurrency } from '../utils/concurrency'
import { isUnavailableStatus } from '../utils/accountStatus'
import { Account } from '../types/account'
import { AppSettings } from '../contexts/AppSettingsContext'

// Constants
const DEFAULT_REFRESH_INTERVAL = 10 // minutes

/**
 * Hook that automatically syncs account data.
 * Periodically calls sync_account to refresh quotas; the backend auto-refreshes expired tokens.
 */
export function useAutoRefresh(appSettings: AppSettings | null, settingsLoading: boolean) {
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null)
  const appSettingsRef = useRef<AppSettings | null>(appSettings)

  // Sync appSettings into the ref
  useEffect(() => {
    appSettingsRef.current = appSettings
  }, [appSettings])

  // Sync all account data (covers quota and token refresh)
  const syncAllAccounts = async () => {
    try {
      const accounts = await invoke<Account[]>('get_accounts')
      if (!accounts?.length) return

      // Only skip banned and capped accounts; invalid/expired accounts still need a token refresh
      const validAccounts = accounts.filter(acc => {
        const status = acc.status?.toLowerCase() || ''
        // Skip banned and capped statuses
        return status !== 'banned' && status !== 'Banned' && status !== 'Banned' && 
               status !== 'capped' && status !== 'Capped'
      })
      if (!validAccounts.length) {
        return
      }

      const concurrency = getConcurrency(validAccounts.length)

      // Track network error count to avoid spamming dialogs
      let networkErrorCount = 0

      // Build the task list (sync data, including token refresh)
      const tasks = validAccounts.map((account) => async () => {
        try {
          await invoke('sync_account', { id: account.id })
        } catch (e) {
          const errorMsg = String(e)
          if (errorMsg.includes('BANNED')) {
            // Emit banned event so the UI can notify
            emit('account-banned', { email: account.email, id: account.id })
          } else if (errorMsg.includes('AUTH_ERROR')) {
            // AUTH_ERROR: handle silently, no dialog (account is auto-marked invalid)
            console.log(`[AutoRefresh] Token for account ${account.email} is invalid; marked automatically`)
          } else if (errorMsg.includes('invalid')) {
            // Show a dialog only for other invalid errors
            emit('account-token-invalid', { email: account.email, id: account.id })
          } else if (errorMsg.includes('request failed') || errorMsg.includes('network') || errorMsg.includes('timeout') || errorMsg.includes('connection')) {
            networkErrorCount++
          }
        }
      })

      // Run in batches
      await runWithConcurrency(tasks, concurrency)

      // If there were network errors, show only one dialog
      if (networkErrorCount > 0) {
        emit('sync-network-error', { count: networkErrorCount, total: validAccounts.length })
      }

      emit('accounts-updated')
    } catch (e) {
      // Handle silently
    }
  }

  // Periodic sync check
  const checkAndSyncAccounts = async () => {
    const settings = appSettingsRef.current
    if (!settings || settings.autoRefresh === false) return
    await syncAllAccounts()
  }

  // Start the timer
  const startAutoRefreshTimer = () => {
    // Clear any existing timer to avoid duplicates
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current)
      refreshTimerRef.current = null
    }

    // Sync all accounts on startup
    syncAllAccounts()

    const settings = appSettingsRef.current
    const interval = settings?.autoRefreshInterval ?? DEFAULT_REFRESH_INTERVAL
    const intervalMs = interval * 60 * 1000

    refreshTimerRef.current = setInterval(checkAndSyncAccounts, intervalMs)
  }

  // Start the timer once settings have loaded
  useEffect(() => {
    if (settingsLoading) return

    startAutoRefreshTimer()

    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current)
        refreshTimerRef.current = null
      }
    }
  }, [settingsLoading])

  return { startAutoRefreshTimer }
}
