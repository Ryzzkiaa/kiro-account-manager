// i18n utility functions (English only)
import i18n from 'i18next'

// Change language (kept for interface compatibility)
export const changeLanguage = async (lng) => {
  await i18n.changeLanguage(lng || 'en-US')
}
