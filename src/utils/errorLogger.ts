import { showError } from './toast'

/**
 * Unified error logging and user notification.
 * @param {string} context Business context, e.g. "Failed to load MCP config"
 * @param {unknown} error The original error object
 * @param {{ userMessage?: string }} options Optional user-facing message
 */
export function handleUiError(context, error, options: any = {}) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`[${context}]`, error)
  if (options.userMessage) {
    showError(options.userMessage)
  }
  return message
}
