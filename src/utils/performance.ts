/**
 * Performance utility functions
 * Debouncing and progress tracking
 */

/**
 * Debounce function execution
 *
 * @param func - Function to debounce
 * @param wait - Wait time in milliseconds
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null
      func(...args)
    }

    if (timeout) {
      clearTimeout(timeout)
    }

    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function execution
 *
 * @param func - Function to throttle
 * @param limit - Time limit in milliseconds
 * @returns Throttled function
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * Measure execution time of a function
 *
 * @param func - Function to measure
 * @returns Object with result and execution time
 */
export async function measureTime<T>(
  func: () => Promise<T> | T
): Promise<{ result: T; time: number }> {
  const start = performance.now()
  const result = await func()
  const time = performance.now() - start

  return { result, time }
}

/**
 * Create a progress tracker
 *
 * @param total - Total items to process
 * @returns Progress tracker object
 */
export function createProgressTracker(total: number) {
  let processed = 0

  return {
    get progress(): number {
      return processed / total
    },
    get percentage(): number {
      return Math.floor((processed / total) * 100)
    },
    increment(amount: number = 1): void {
      processed = Math.min(processed + amount, total)
    },
    isComplete(): boolean {
      return processed >= total
    },
  }
}

export default {
  debounce,
  throttle,
  measureTime,
  createProgressTracker,
}
