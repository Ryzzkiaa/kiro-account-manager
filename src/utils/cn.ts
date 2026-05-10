// clsx utility - merges class names
import clsx from 'clsx'

/**
 * Merge class names
 * @param {...any} inputs - Class name arguments
 * @returns {string} The merged class names
 *
 * @example
 * cn('text-red-500', isActive && 'bg-blue-500', { 'font-bold': isBold })
 */
export function cn(...inputs) {
  return clsx(inputs)
}
