/**
 * Concurrency control utilities
 */

/**
 * Calculate concurrency based on the number of tasks
 * @param count - Number of tasks
 * @returns Concurrency
 */
export const getConcurrency = (count: number): number => {
  if (count <= 10) return 10
  if (count <= 50) return 30
  if (count <= 100) return 50
  if (count <= 200) return 80
  if (count <= 500) return 100
  return 150
}

/**
 * Execute async tasks in batches
 * @param tasks - Array of task functions; each returns a Promise
 * @param concurrency - Number of concurrent tasks
 * @param onProgress - Progress callback (completed, total)
 * @returns Results for all tasks
 */
export const runWithConcurrency = async <T>(
  tasks: Array<() => Promise<T>>, 
  concurrency: number, 
  onProgress?: (completed: number, total: number) => void
): Promise<Array<PromiseSettledResult<T>>> => {
  const results: Array<PromiseSettledResult<T>> = []
  for (let i = 0; i < tasks.length; i += concurrency) {
    const batch = tasks.slice(i, i + concurrency)
    const batchResults = await Promise.allSettled(batch.map(fn => fn()))
    results.push(...batchResults)
    
    if (onProgress) {
      onProgress(Math.min(i + concurrency, tasks.length), tasks.length)
    }
  }
  return results
}
