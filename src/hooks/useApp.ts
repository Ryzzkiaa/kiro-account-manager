import { useTranslation } from 'react-i18next'
import { useTheme } from 'next-themes'
import { useDialog } from '../contexts/DialogContext'
import { useAppSettings } from '../contexts/AppSettingsContext'
import { TFunction } from 'i18next'

interface UseAppReturn {
    t: TFunction;
    i18n: any;
    theme: string;
    resolvedTheme: string | undefined;
    setTheme: (theme: string) => void;
    settings: any; // Left as any for now; derived deeper from AppSettingsContext later
    updateSettings: (updates: any) => Promise<any>;
    settingsLoading: boolean;
    dialog: any;
}

/**
 * Core hook: bundles the most commonly used utilities across the app.
 * Basic type definitions were added during the TS migration.
 */
export function useApp() {
  const { t, i18n } = useTranslation()
  const { theme, setTheme, resolvedTheme } = useTheme()
  const dialog = useDialog()
  const { settings, updateSettings, loading: settingsLoading } = useAppSettings()

  return {
    // Basics
    t,
    i18n,
    
    // Theme
    theme: theme || 'dark',
    resolvedTheme,
    setTheme,
    
    // Settings
    settings,
    updateSettings,
    settingsLoading,
    
    // Dialog
    dialog
  }
}
