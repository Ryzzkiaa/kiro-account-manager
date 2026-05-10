// Account statistics utility functions
import { isActiveStatus, isBannedStatus, isCappedStatus, isUnavailableStatus } from './accountStatus'
import { getSafeAccountDisplayName } from '../components/features/AccountManager/utils/accountRuntime'

// Get the display name of an account (email or userId)
export const getAccountDisplayName = (account) => {
  return getSafeAccountDisplayName(account)
}

// Smart usage formatting: integers as-is, decimals rounded to 2 places (trailing zeros removed)
const formatUsage = (value) => {
  if (value == null) return '0'
  if (Number.isInteger(value)) return value.toString()
  return parseFloat(value.toFixed(2)).toString()
}

// Get breakdown from the account (API returns camelCase)
const getBreakdown = (a) => {
  return a.usageData?.usageBreakdownList?.[0] || null
}

// Get the total quota (main quota + unexpired trial + unexpired bonuses)
const getQuota = (a) => {
  if (isUnavailableStatus(a) && !isCappedStatus(a)) return 0

  const breakdown = getBreakdown(a)
  if (!breakdown) return a.quota ?? 0
  
  const now = Date.now()
  const main = breakdown.usageLimit ?? 0
  
  // Check whether the trial is active (only by status, not by date)
  const trialInfo = breakdown.freeTrialInfo
  const trialActive = trialInfo?.freeTrialStatus === 'ACTIVE'
  const freeTrial = trialActive ? (trialInfo?.usageLimit ?? 0) : 0
  
  // Check each bonus quota (only unexpired ACTIVE bonuses are counted)
  const bonuses = Array.isArray(breakdown.bonuses) ? breakdown.bonuses : []
  let bonus = 0
  bonuses.forEach(b => {
    const expiry = b.expiresAt ? b.expiresAt * 1000 : Infinity
    if (expiry > now && b.status === 'ACTIVE') {
      bonus += b.usageLimit ?? 0
    }
  })
  
  return main + freeTrial + bonus
}

// Get total used (main quota + unexpired trial + unexpired bonuses)
const getUsed = (a) => {
  if (isUnavailableStatus(a) && !isCappedStatus(a)) return 0

  const breakdown = getBreakdown(a)
  if (!breakdown) return a.used ?? 0
  
  const now = Date.now()
  const main = breakdown.currentUsage ?? 0
  
  // Check whether the trial is active (only by status, not by date)
  const trialInfo = breakdown.freeTrialInfo
  const trialActive = trialInfo?.freeTrialStatus === 'ACTIVE'
  const freeTrial = trialActive ? (trialInfo?.currentUsage ?? 0) : 0
  
  // Check each bonus quota (only unexpired ACTIVE bonuses are counted)
  const bonuses = Array.isArray(breakdown.bonuses) ? breakdown.bonuses : []
  let bonus = 0
  bonuses.forEach(b => {
    const expiry = b.expiresAt ? b.expiresAt * 1000 : Infinity
    if (expiry > now && b.status === 'ACTIVE') {
      bonus += b.currentUsage ?? 0
    }
  })
  
  return main + freeTrial + bonus
}
const getSubType = (a) => a.usageData?.subscriptionInfo?.type ?? a.subscriptionType ?? ''
const getSubPlan = (a) => a.usageData?.subscriptionInfo?.subscriptionTitle ?? a.subscriptionPlan ?? ''

export function calcAccountStats(accounts) {
  const total = accounts.length
  const active = accounts.filter(a => isActiveStatus(a)).length
  const banned = accounts.filter(a => isBannedStatus(a)).length
  const unavailable = accounts.filter(a => isUnavailableStatus(a)).length
  // Keep precise values, no rounding
  const totalQuota = accounts.reduce((sum, a) => sum + getQuota(a), 0)
  const totalUsed = accounts.reduce((sum, a) => sum + getUsed(a), 0)
  const proPlus = accounts.filter(a => getSubType(a).includes('PRO+') || getSubPlan(a).includes('PRO+')).length
  const pro = accounts.filter(a => 
    (getSubType(a).includes('PRO') || getSubPlan(a).includes('PRO')) && 
    !(getSubType(a).includes('PRO+') || getSubPlan(a).includes('PRO+'))
  ).length
  const usagePercent = totalQuota > 0 ? Number((totalUsed / totalQuota * 100).toFixed(1)) : 0

  return { 
    total, active, banned, unavailable, proPlus, pro, usagePercent,
    totalQuota, totalUsed, remaining: totalQuota - totalUsed,
    // Formatted display values
    totalQuotaStr: formatUsage(totalQuota),
    totalUsedStr: formatUsage(totalUsed),
    remainingStr: formatUsage(totalQuota - totalUsed)
  }
}

export function getUsagePercent(used, quota) {
  return quota === 0 ? 0 : Math.min(100, (used / quota) * 100)
}

export { getQuota, getUsed, getSubType, getSubPlan, formatUsage }
