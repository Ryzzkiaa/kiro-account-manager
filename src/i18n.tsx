import i18n from 'i18next'
import { initReactI18next, I18nextProvider } from 'react-i18next'

// Import translations from JSON files
import enUS from '../locales/en-US.json'

// Initialize i18n (English only)
i18n
  .use(initReactI18next)
  .init({
    lng: 'en-US',
    fallbackLng: 'en-US',
    supportedLngs: ['en-US'],

    resources: {
      'en-US': { translation: enUS }},

    interpolation: {
      escapeValue: false},

    react: {
      useSuspense: false}})

// I18nProvider component
function I18nProvider({ children }) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}

export { I18nProvider }
export default i18n
