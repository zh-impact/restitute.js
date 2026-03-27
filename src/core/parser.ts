// @ts-nocheck
/**
 * Parser module - Wrapper around @babel/parser
 * Handles parsing JavaScript/TypeScript code into AST
 */

import parser from '@babel/parser'
import * as t from '@babel/types'
import type { ParseOptions, ParseResult, ParseError } from '../types/ast'

/**
 * Default parse options
 */
const DEFAULT_OPTIONS: ParseOptions = {
  sourceType: 'module',
  plugins: ['jsx', 'typescript'],
  errorRecovery: true,
}

/**
 * Parse JavaScript/TypeScript code into an AST
 *
 * @param code - Source code to parse
 * @param options - Parse options
 * @returns Parse result with AST or error
 */
export function parseCode(code: string, options: Partial<ParseOptions> = {}): ParseResult {
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options }

  try {
    const ast = parser.parse(code, {
      sourceType: mergedOptions.sourceType,
      plugins: mergedOptions.plugins || [],
      errorRecovery: mergedOptions.errorRecovery || false,
    })

    return {
      ast: ast as unknown as t.Program,
      success: true,
    }
  } catch (error) {
    // Handle parse errors with location information
    if (error instanceof SyntaxError) {
      const parseError: ParseError = {
        message: error.message,
      }

      // Try to extract line and column from error message
      const match = error.message.match(/(\d+):(\d+)/)
      if (match) {
        parseError.line = parseInt(match[1], 10)
        parseError.column = parseInt(match[2], 10)
      }

      return {
        // @ts-expect-error - program exists at runtime
        ast: t.program([]), // Empty program as fallback
        success: false,
        error: parseError,
      }
    }

    // Handle other errors
    return {
      // @ts-expect-error - program exists at runtime
      ast: t.program([]),
      success: false,
      error: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    }
  }
}

/**
 * Parse JavaScript code (ES5-ES2024+)
 *
 * @param code - Source code to parse
 * @returns Parse result
 */
export function parseJavaScript(code: string): ParseResult {
  return parseCode(code, {
    sourceType: 'module',
    plugins: [],
  })
}

/**
 * Parse TypeScript code
 *
 * @param code - TypeScript source code
 * @returns Parse result
 */
export function parseTypeScript(code: string): ParseResult {
  return parseCode(code, {
    sourceType: 'module',
    plugins: ['typescript'],
  })
}

/**
 * Parse JSX code
 *
 * @param code - JSX source code
 * @returns Parse result
 */
export function parseJSX(code: string): ParseResult {
  return parseCode(code, {
    sourceType: 'module',
    plugins: ['jsx'],
  })
}

/**
 * Parse TSX code (TypeScript + JSX)
 *
 * @param code - TSX source code
 * @returns Parse result
 */
export function parseTSX(code: string): ParseResult {
  return parseCode(code, {
    sourceType: 'module',
    plugins: ['typescript', 'jsx'],
  })
}

/**
 * Detect source type from code content
 * Returns 'module' if contains import/export, otherwise 'script'
 *
 * @param code - Source code
 * @returns Detected source type
 */
export function detectSourceType(code: string): 'module' | 'script' {
  // Check for import/export statements
  const importExportRegex = /\b(import|export)\s+/
  return importExportRegex.test(code) ? 'module' : 'script'
}

/**
 * Parse code with automatic source type detection
 *
 * @param code - Source code to parse
 * @param plugins - Optional Babel plugins
 * @returns Parse result
 */
export function parseAuto(code: string, plugins: ParseOptions['plugins'] = []): ParseResult {
  const sourceType = detectSourceType(code)
  return parseCode(code, { sourceType, plugins })
}

/**
 * Parse minified code with error recovery
 * More lenient parsing for obfuscated/minified code
 *
 * @param code - Minified source code
 * @returns Parse result
 */
export function parseMinified(code: string): ParseResult {
  return parseCode(code, {
    sourceType: detectSourceType(code),
    errorRecovery: true,
  })
}

/**
 * Validate code syntax without generating full AST
 * Useful for quick syntax checking
 *
 * @param code - Source code to validate
 * @returns true if syntax is valid, false otherwise
 */
export function validateSyntax(code: string): boolean {
  try {
    parser.parse(code, {
      sourceType: detectSourceType(code),
      plugins: ['jsx', 'typescript'],
      errorRecovery: false,
    })
    return true
  } catch {
    return false
  }
}

/**
 * Get syntax error information
 *
 * @param code - Source code to check
 * @returns Error information or null if no error
 */
export function getSyntaxError(code: string): ParseError | null {
  try {
    parser.parse(code, {
      sourceType: detectSourceType(code),
      plugins: ['jsx', 'typescript'],
      errorRecovery: false,
    })
    return null
  } catch (error) {
    if (error instanceof SyntaxError) {
      const parseError: ParseError = {
        message: error.message,
      }

      const match = error.message.match(/(\d+):(\d+)/)
      if (match) {
        parseError.line = parseInt(match[1], 10)
        parseError.column = parseInt(match[2], 10)
      }

      return parseError
    }

    return {
      message: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

export default {
  parseCode,
  parseJavaScript,
  parseTypeScript,
  parseJSX,
  parseTSX,
  detectSourceType,
  parseAuto,
  parseMinified,
  validateSyntax,
  getSyntaxError,
}
