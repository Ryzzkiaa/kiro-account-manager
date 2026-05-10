import { useEffect, useRef } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { AppSettings } from '../contexts/AppSettingsContext'

/**
 * Model lock check hook
 * @param appSettings - App settings
 * @param settingsLoading - Whether settings are loading
 */
export function useModelLock(appSettings: AppSettings | null, settingsLoading: boolean) {
  const modelLockTimerRef = useRef<NodeJS.Timeout | null>(null)
  const appSettingsRef = useRef<AppSettings | null>(appSettings)

  // Sync appSettings into the ref
  useEffect(() => {
    appSettingsRef.current = appSettings
  }, [appSettings])

  // Check and restore the locked model
  const checkAndRestoreLockedModel = async () => {
    try {
      const settings = appSettingsRef.current
      if (!settings || !settings.lockModel || !settings.lockedModel) return

      const kiroSettings = await invoke<{ modelSelection?: string }>('get_kiro_settings').catch(() => ({ modelSelection: undefined }))
      const currentModel = kiroSettings.modelSelection

      if (currentModel && currentModel !== settings.lockedModel) {
        await invoke('set_kiro_model', { model: settings.lockedModel })
      }
    } catch (e) {
      // Handle silently
    }
  }

  // Start the timer
  const startModelLockTimer = () => {
    if (modelLockTimerRef.current) {
      clearInterval(modelLockTimerRef.current)
    }

    // Run an immediate check on start
    checkAndRestoreLockedModel()

    // Check every 30 seconds
    modelLockTimerRef.current = setInterval(checkAndRestoreLockedModel, 30 * 1000)
  }

  // Start the timer once settings have loaded
  useEffect(() => {
    if (settingsLoading) return

    startModelLockTimer()

    return () => {
      if (modelLockTimerRef.current) {
        clearInterval(modelLockTimerRef.current)
      }
    }
  }, [settingsLoading])

  return { checkAndRestoreLockedModel }
}
