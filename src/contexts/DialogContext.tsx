import { createContext, useContext, useState, useCallback, useMemo } from 'react'
import ConfirmModal from '../components/features/AccountManager/ConfirmModal'
import UpdateDialog from '../components/shared/UpdateDialog'

const DialogContext = createContext(null)

/**
 * Global dialog provider
 */
export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null)
  const [resolveRef, setResolveRef] = useState(null)
  // Update dialog state
  const [updateDialog, setUpdateDialog] = useState(null)

  // Show confirm dialog, returns Promise<boolean>
  const showConfirm = useCallback((title, message, options = {}) => {
    return new Promise((resolve) => {
      setResolveRef(() => resolve)
      setDialog({
        type: 'confirm',
        title,
        message,
        confirmText: options.confirmText,
        cancelText: options.cancelText})
    })
  }, [])

  // Show success dialog
  const showSuccess = useCallback((title, message, rawData = null) => {
    return new Promise((resolve) => {
      setResolveRef(() => resolve)
      setDialog({
        type: 'success',
        title,
        message,
        rawData})
    })
  }, [])

  // Show error dialog
  const showError = useCallback((title, message) => {
    return new Promise((resolve) => {
      setResolveRef(() => resolve)
      setDialog({
        type: 'error',
        title,
        message})
    })
  }, [])

  // Show info dialog
  const showInfo = useCallback((title, message) => {
    return new Promise((resolve) => {
      setResolveRef(() => resolve)
      setDialog({
        type: 'info',
        title,
        message})
    })
  }, [])

  // Show update dialog
  const showUpdate = useCallback((updateInfo, update) => {
    setUpdateDialog({ updateInfo, update })
  }, [])

  // Close update dialog
  const closeUpdate = useCallback(() => {
    setUpdateDialog(null)
  }, [])

  const handleConfirm = useCallback(() => {
    if (resolveRef) resolveRef(true)
    setDialog(null)
    setResolveRef(null)
  }, [resolveRef])

  const handleCancel = useCallback(() => {
    if (resolveRef) resolveRef(false)
    setDialog(null)
    setResolveRef(null)
  }, [resolveRef])

  const value = useMemo(() => ({ showConfirm, showSuccess, showError, showInfo, showUpdate, closeUpdate }), [showConfirm, showSuccess, showError, showInfo, showUpdate, closeUpdate])

  return (
    <DialogContext.Provider value={value}>
      {children}
      {dialog && (
        <ConfirmModal
          type={dialog.type}
          title={dialog.title}
          message={dialog.message}
          rawData={dialog.rawData}
          confirmText={dialog.confirmText}
          cancelText={dialog.cancelText}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}
      {updateDialog && (
        <UpdateDialog
          updateInfo={updateDialog.updateInfo}
          update={updateDialog.update}
          onClose={closeUpdate}
        />
      )}
    </DialogContext.Provider>
  )
}

/**
 * Hook to use the global dialog
 */
export function useDialog() {
  const context = useContext(DialogContext)
  if (!context) {
    throw new Error('useDialog must be used within a DialogProvider')
  }
  return context
}
