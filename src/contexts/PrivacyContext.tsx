import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react'
import { invoke } from '@tauri-apps/api/core'

interface PrivacyContextValue {
    privacyMode: boolean;
    setPrivacyMode: (enabled: boolean) => Promise<void>;
    maskEmail: (email: string) => string;
    maskNickname: (name: string) => string;
}

const PrivacyContext = createContext<PrivacyContextValue | null>(null)

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [privacyMode, setPrivacyModeState] = useState(true) // Privacy mode enabled by default

  // Load settings from the backend
  useEffect(() => {
    invoke<any>('get_app_settings').then(settings => {
      setPrivacyModeState(settings?.privacyMode ?? true) // Default true
    }).catch(() => {})
  }, [])

  // Save settings to the backend
  const setPrivacyMode = useCallback(async (enabled: boolean) => {
    setPrivacyModeState(enabled)
    try {
      await invoke('save_app_settings', { settings: { privacyMode: enabled } })
    } catch (err) {
      console.error('Failed to save privacy mode:', err)
    }
  }, [])

  // Mask email: user12345@example.com -> us***45@***.com
  const maskEmail = useCallback((email: string) => {
    if (!privacyMode || !email) return email
    const [local, domain] = email.split('@')
    if (!domain) return email

    // Mask local part
    let maskedLocal
    if (local.length <= 2) {
      maskedLocal = '*'.repeat(local.length)
    } else if (local.length <= 4) {
      maskedLocal = local[0] + '***'
    } else {
      maskedLocal = local.slice(0, 2) + '***' + local.slice(-2)
    }

    // Mask domain part
    const domainParts = domain.split('.')
    const tld = domainParts[domainParts.length - 1]
    const maskedDomain = '***.' + tld

    return `${maskedLocal}@${maskedDomain}`
  }, [privacyMode])

  // Mask nickname/label: MyNickname -> My***me
  const maskNickname = useCallback((name: string) => {
    if (!privacyMode || !name) return name
    if (name.length <= 2) return '*'.repeat(name.length)
    if (name.length <= 4) return name[0] + '***'
    return name.slice(0, 2) + '***' + name.slice(-2)
  }, [privacyMode])

  const value = useMemo(() => ({
    privacyMode,
    setPrivacyMode,
    maskEmail,
    maskNickname}), [privacyMode, maskEmail, maskNickname])

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>
}

export function usePrivacy() {
  const context = useContext(PrivacyContext)
  if (!context) throw new Error('usePrivacy must be used within PrivacyProvider')
  return context
}
