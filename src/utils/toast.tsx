// Toast notification utilities
import toast from 'react-hot-toast'

// Used to prevent duplicate identical messages
const activeToasts = new Map()

/**
 * Wrapper that prevents duplicate toasts with the same message.
 */
const showToastOnce = (toastFn, message, options: any = {}) => {
  // If the same message is already showing, return the existing id
  if (activeToasts.has(message)) {
    return activeToasts.get(message)
  }

  // Show a new toast
  const toastId = toastFn(message, options)
  activeToasts.set(message, toastId)

  // Clean up the record after the toast disappears
  setTimeout(() => {
    activeToasts.delete(message)
  }, options.duration || 3000)

  return toastId
}

/**
 * Success toast.
 */
export const showSuccess = (message, options = {}) => {
  return showToastOnce(
    (msg, opts) => toast.success(msg, opts),
    message,
    {
      duration: 3000,
      position: 'top-center',
      style: {
        background: '#10b981',
        color: '#fff',
        borderRadius: '12px',
        padding: '12px 20px'},
      ...options}
  )
}

/**
 * Error toast.
 */
export const showError = (message, options = {}) => {
  return showToastOnce(
    (msg, opts) => toast.error(msg, opts),
    message,
    {
      duration: 4000,
      position: 'top-center',
      style: {
        background: '#ef4444',
        color: '#fff',
        borderRadius: '12px',
        padding: '12px 20px'},
      ...options}
  )
}

/**
 * Warning toast.
 */
export const showWarning = (message, options = {}) => {
  return showToastOnce(
    (msg, opts) => toast(msg, opts),
    message,
    {
      duration: 3500,
      position: 'top-center',
      icon: '⚠️',
      style: {
        background: '#f59e0b',
        color: '#fff',
        borderRadius: '12px',
        padding: '12px 20px'},
      ...options}
  )
}

/**
 * Info toast.
 */
export const showInfo = (message, options = {}) => {
  return showToastOnce(
    (msg, opts) => toast(msg, opts),
    message,
    {
      duration: 3000,
      position: 'top-center',
      icon: 'ℹ️',
      style: {
        background: '#3b82f6',
        color: '#fff',
        borderRadius: '12px',
        padding: '12px 20px'},
      ...options}
  )
}

/**
 * Loading toast.
 */
export const showLoading = (message = 'Loading...', options = {}) => {
  return toast.loading(message, {
    position: 'top-center',
    style: {
      background: '#6366f1',
      color: '#fff',
      borderRadius: '12px',
      padding: '12px 20px'},
    ...options})
}

/**
 * Promise toast (auto-handles success/failure).
 */
export const showPromise = (promise, messages: any = {}) => {
  return toast.promise(
    promise,
    {
      loading: messages.loading || 'Processing...',
      success: messages.success || 'Operation succeeded',
      error: messages.error || 'Operation failed'},
    {
      position: 'top-center',
      style: {
        borderRadius: '12px',
        padding: '12px 20px'}}
  )
}

/**
 * Note: for confirmation dialogs use DialogContext's showConfirm
 * import { useDialog } from '@/contexts/DialogContext'
 * const { showConfirm } = useDialog()
 * const confirmed = await showConfirm('Title', 'Message')
 */

export default toast
