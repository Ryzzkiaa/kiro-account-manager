// i18n hook (English only)
import { useTranslation } from 'react-i18next'

export function useI18n() {
  const { t } = useTranslation()

  return {
    t,
    locale: 'en-US',
    setLocale: () => {}, // language switching disabled
    loading: false}
}
