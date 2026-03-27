/**
 * File I/O utility functions
 * Handles file upload, download, and validation
 */

import type { FileValidation, FileType } from '../types/ast'
import { FILE_EXTENSIONS } from '../types/ast'

/**
 * Validate a file before processing
 *
 * @param file - File to validate
 * @param maxSizeMB - Maximum file size in MB
 * @returns Validation result
 */
export function validateFile(file: File, maxSizeMB: number = 10): FileValidation {
  // Check file size
  const sizeInMB = file.size / (1024 * 1024)

  if (sizeInMB > maxSizeMB) {
    return {
      valid: false,
      error: `File size (${sizeInMB.toFixed(2)}MB) exceeds maximum of ${maxSizeMB}MB`,
      size: file.size,
    }
  }

  // Check file extension
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  const supportedExtensions = Object.keys(FILE_EXTENSIONS)

  if (!supportedExtensions.includes(extension)) {
    return {
      valid: false,
      error: `Unsupported file type: ${extension}. Supported: ${supportedExtensions.join(', ')}`,
      size: file.size,
    }
  }

  return {
    valid: true,
    size: file.size,
    type: extension,
  }
}

/**
 * Read file content as text
 *
 * @param file - File to read
 * @returns Promise resolving to file content
 */
export function readFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const content = e.target?.result
      if (typeof content === 'string') {
        resolve(content)
      } else {
        reject(new Error('Failed to read file as text'))
      }
    }

    reader.onerror = () => {
      reject(new Error('Failed to read file'))
    }

    reader.readAsText(file, 'UTF-8')
  })
}

/**
 * Download content as a file
 *
 * @param content - Content to download
 * @param filename - Name of the downloaded file
 * @param mimeType - MIME type (optional)
 */
export function downloadFile(
  content: string,
  filename: string,
  mimeType: string = 'text/javascript'
): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()

  // Clean up
  setTimeout(() => {
    URL.revokeObjectURL(url)
    link.remove()
  }, 100)
}

/**
 * Download formatted code with "-formatted" suffix
 *
 * @param content - Formatted code
 * @param originalFilename - Original file name
 */
export function downloadFormattedCode(
  content: string,
  originalFilename: string
): void {
  const nameWithoutExt = originalFilename.replace(/\.[^.]+$/, '')
  const ext = originalFilename.split('.').pop() || 'js'
  const newFilename = `${nameWithoutExt}-formatted.${ext}`

  downloadFile(content, newFilename, 'text/javascript')
}

/**
 * Copy content to clipboard
 *
 * @param content - Content to copy
 * @returns Promise resolving when copy is complete
 */
export async function copyToClipboard(content: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(content)
  } catch {
    // Fallback for older browsers
    const textarea = document.createElement('textarea')
    textarea.value = content
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()

    try {
      document.execCommand('copy')
    } catch {
      throw new Error('Failed to copy to clipboard')
    } finally {
      document.body.removeChild(textarea)
    }
  }
}

/**
 * Detect file type from extension
 *
 * @param filename - File name
 * @returns Detected file type
 */
export function detectFileType(filename: string): FileType | null {
  const extension = '.' + filename.split('.').pop()?.toLowerCase()
  return (FILE_EXTENSIONS as Record<string, FileType>)[extension] || null
}

/**
 * Check if file size is in warning range (5-10MB)
 *
 * @param file - File to check
 * @returns true if file size is in warning range
 */
export function isFileSizeWarning(file: File): boolean {
  const sizeInMB = file.size / (1024 * 1024)
  return sizeInMB >= 5 && sizeInMB <= 10
}

/**
 * Format file size for display
 *
 * @param bytes - File size in bytes
 * @returns Formatted size string
 */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }

  return `${size.toFixed(2)} ${units[unitIndex]}`
}

export default {
  validateFile,
  readFileContent,
  downloadFile,
  downloadFormattedCode,
  copyToClipboard,
  detectFileType,
  isFileSizeWarning,
  formatFileSize,
}
