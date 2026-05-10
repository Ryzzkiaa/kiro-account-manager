import { useEffect, useRef } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { emit } from '@tauri-apps/api/event'
import { getQuota, getUsed } from '../utils/accountStats'
import { isUnavailableStatus } from '../utils/accountStatus'
import { applyMachineGuid, buildSwitchParams } from '../utils/kiroSwitch'
import { Account } from '../types/account'
import { AppSettings } from '../contexts/AppSettingsContext'

// Defaults
const DEFAULT_THRESHOLD = 1 // Balance threshold
const DEFAULT_INTERVAL = 5  // Check interval (minutes)

/**
 * Auto-switch account hook.
 * When the current account's balance drops below the threshold, switch to another available account.
 */
export function useAutoSwitch(appSettings: AppSettings | null, settingsLoading: boolean) {
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const appSettingsRef = useRef<AppSettings | null>(appSettings)

  // Sync appSettings into the ref
  useEffect(() => {
    appSettingsRef.current = appSettings
  }, [appSettings])

  // Check and auto-switch if needed
  const checkAndAutoSwitch = async () => {
    const settings = appSettingsRef.current
    
    // Auto-switch is not enabled
    if (!settings || !settings.autoSwitchEnabled) return

    const threshold = settings.autoSwitchThreshold ?? DEFAULT_THRESHOLD

    try {
      // Fetch all accounts
      const accounts = await invoke<Account[]>('get_accounts')
      if (!accounts?.length) return

      // Get the currently used account (from local Kiro credentials)
      let currentAccount: Account | undefined
      try {
        const localToken = await invoke<{ refreshToken?: string }>('get_kiro_local_token')
        if (localToken?.refreshToken) {
          currentAccount = accounts.find(acc => acc.refreshToken === localToken.refreshToken)
        }
      } catch (e) {
        return
      }

      if (!currentAccount) {
        return
      }

      // First sync the current account to get the latest balance
      try {
        const syncResult = await invoke<{ account: Account }>('sync_account', { id: currentAccount.id })
        currentAccount = syncResult.account
      } catch (e) {
        const errorMsg = String(e)
        if (errorMsg.includes('BANNED')) {
          try {
            await invoke('update_account', {
              params: {
                id: currentAccount.id,
                status: 'banned'
              }
            })
            emit('accounts-updated')
          } catch (updateErr) {
            // Handle silently
          }
          return
        } else if (errorMsg.includes('AUTH_ERROR') || errorMsg.includes('401') || errorMsg.includes('invalid')) {
          try {
            await invoke('update_account', {
              params: {
                id: currentAccount.id,
                status: 'invalid'
              }
            })
            emit('accounts-updated')
          } catch (updateErr) {
            // Handle silently
          }
          return
        }
      }

      // Compute the remaining balance
      const quota = getQuota(currentAccount)
      const used = getUsed(currentAccount)
      const remaining = quota - used

      // Check whether a switch is needed
      if (remaining > threshold) {
        return
      }

      // Find an available account
      const availableAccount = accounts.find(acc => {
        // Exclude the current account
        if (acc.id === (currentAccount as Account).id) return false
        // Exclude unavailable accounts
        if (isUnavailableStatus(acc)) return false
        // Exclude accounts with insufficient balance
        const accQuota = getQuota(acc)
        const accUsed = getUsed(acc)
        const accRemaining = accQuota - accUsed
        if (accRemaining <= threshold) return false
        return true
      })

      if (!availableAccount) {
        return
      }

      // Perform the switch
      const switchableAccount = await applyMachineGuid(availableAccount, settings)
      const params = buildSwitchParams(switchableAccount)
      await invoke('switch_kiro_account', { params })

      emit('accounts-updated')
      emit('account-switched', { email: availableAccount.email })

    } catch (e) {
      // Handle silently
    }
  }

  // Start the timer
  const startAutoSwitchTimer = () => {
    // Clear any existing timer first
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }

    const settings = appSettingsRef.current
    if (!settings || !settings.autoSwitchEnabled) return

    const interval = settings.autoSwitchInterval ?? DEFAULT_INTERVAL
    const intervalMs = interval * 60 * 1000

    // Run an immediate check
    checkAndAutoSwitch()

    // Schedule periodic checks
    timerRef.current = setInterval(checkAndAutoSwitch, intervalMs)
  }

  // Stop the timer
  const stopAutoSwitchTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  // Start the timer once settings have loaded
  useEffect(() => {
    if (settingsLoading) return

    const settings = appSettingsRef.current
    if (settings?.autoSwitchEnabled) {
      startAutoSwitchTimer()
    }

    return () => {
      stopAutoSwitchTimer()
    }
  }, [settingsLoading])

  // React to settings changes
  useEffect(() => {
    if (settingsLoading) return
    
    const settings = appSettingsRef.current
    if (settings?.autoSwitchEnabled) {
      startAutoSwitchTimer()
    } else {
      stopAutoSwitchTimer()
    }
  }, [appSettings?.autoSwitchEnabled, appSettings?.autoSwitchInterval, settingsLoading])

  return { startAutoSwitchTimer, stopAutoSwitchTimer, checkAndAutoSwitch }
}
