// @ts-nocheck
/**
 * TypeScript type definitions for AST operations
 * Defines types and interfaces for working with Babel AST
 */

import type { Program } from '@babel/types'

/**
 * Parse options for the Babel parser
 */
export interface ParseOptions {
  /**
   * Source type - "module" for ES modules, "script" for scripts
   */
  sourceType?: 'module' | 'script'

  /**
   * Babel plugins to enable
   */
  plugins?: Array<'jsx' | 'typescript' | 'flow'>

  /**
   * Enable error recovery
   */
  errorRecovery?: boolean
}

/**
 * Format options for code generation
 */
export interface FormatOptions {
  /**
   * Indentation style - spaces or tab
   */
  indentStyle?: 'space' | 'tab'

  /**
   * Number of spaces for indentation (when indentStyle is 'space')
   */
  indentSize?: 2 | 4

  /**
   * Maximum line length before wrapping
   */
  maxLineLength?: number

  /**
   * Whether to insert semicolons automatically
   */
  semicolons?: boolean

  /**
   * Whether to simplify expressions
   */
  simplifyExpressions?: boolean

  /**
   * Whether to compact the output
   */
  compact?: boolean
}

/**
 * Result of a parse operation
 */
export interface ParseResult {
  /**
   * The AST
   */
  ast: Program

  /**
   * Whether parsing was successful
   */
  success: boolean

  /**
   * Error information if parsing failed
   */
  error?: ParseError
}

/**
 * Parse error with location information
 */
export interface ParseError {
  /**
   * Error message
   */
  message: string

  /**
   * Line number (1-indexed)
   */
  line?: number

  /**
   * Column number (1-indexed)
   */
  column?: number
}

/**
 * Result of a format operation
 */
export interface FormatResult {
  /**
   * Formatted code
   */
  code: string

  /**
   * Whether formatting was successful
   */
  success: boolean

  /**
   * Error information if formatting failed
   */
  error?: Error
}

/**
 * Variable information for renaming
 */
/**
 * Position information for code navigation
 */
export interface PositionInfo {
  /**
   * Line number (1-indexed)
   */
  line: number

  /**
   * Column number (1-indexed)
   */
  column: number
}

export interface VariableInfo {
  /**
   * Original variable name
   */
  originalName: string

  /**
   * Suggested new name
   */
  suggestedName: string

  /**
   * Scope name where the variable is declared
   */
  scopeName: string

  /**
   * Number of references to this variable
   */
  referenceCount: number

  /**
   * Variable type inferred from usage
   */
  type: VariableType

  /**
   * Whether this is a special variable (global, import, etc.)
   */
  isSpecial?: boolean

  /**
   * Position of the variable declaration (first occurrence)
   */
  declarationPosition?: PositionInfo

  /**
   * All positions where this variable is referenced (including declaration)
   */
  referencePositions?: PositionInfo[]
}

/**
 * Variable type inferred from usage patterns
 */
export type VariableType =
  | 'loop_index'
  | 'loop_item'
  | 'error'
  | 'data'
  | 'boolean'
  | 'array'
  | 'function'
  | 'unknown'

/**
 * Variable type constants
 */
export const VariableType = {
  LOOP_INDEX: 'loop_index',
  LOOP_ITEM: 'loop_item',
  ERROR: 'error',
  DATA: 'data',
  BOOLEAN: 'boolean',
  ARRAY: 'array',
  FUNCTION: 'function',
  UNKNOWN: 'unknown',
} as const

/**
 * Suggestion map for variable renaming
 * Maps original variable name to suggested name
 */
export type VariableSuggestions = Map<string, VariableInfo>

/**
 * File validation result
 */
export interface FileValidation {
  /**
   * Whether the file is valid
   */
  valid: boolean

  /**
   * Error message if invalid
   */
  error?: string

  /**
   * File size in bytes
   */
  size?: number

  /**
   * File type
   */
  type?: string
}

/**
 * Supported file types for upload
 */
export type FileType =
  | 'javascript'
  | 'javascript-module'
  | 'commonjs'
  | 'typescript'
  | 'jsx'
  | 'tsx'

/**
 * File type constants
 */
export const FileType = {
  JAVASCRIPT: 'javascript',
  JAVASCRIPT_MODULE: 'javascript-module',
  COMMONJS: 'commonjs',
  TYPESCRIPT: 'typescript',
  JSX: 'jsx',
  TSX: 'tsx',
} as const

/**
 * File type mapping
 */
export const FILE_EXTENSIONS: Record<string, FileType> = {
  '.js': FileType.JAVASCRIPT,
  '.mjs': FileType.JAVASCRIPT_MODULE,
  '.cjs': FileType.COMMONJS,
  '.ts': FileType.TYPESCRIPT,
  '.jsx': FileType.JSX,
  '.tsx': FileType.TSX,
}

/**
 * Application state
 */
export interface AppState {
  /**
   * Input code to be formatted
   */
  inputCode: string

  /**
   * Formatted output code
   */
  outputCode: string

  /**
   * Formatting options
   */
  formattingOptions: FormatOptions

  /**
   * Variable name suggestions
   */
  variableSuggestions: VariableSuggestions

  /**
   * Currently loaded file name (if any)
   */
  fileName: string | null

  /**
   * Current error (if any)
   */
  error: Error | null

  /**
   * Whether the output is being processed
   */
  isProcessing: boolean

  /**
   * History of output code changes for undo/redo
   */
  outputHistory: string[]

  /**
   * Current position in history (0 = oldest)
   */
  historyIndex: number

  /**
   * Track all applied renames (originalName -> newName)
   * Used to avoid suggesting already-taken names
   */
  appliedRenames: Map<string, string>
}
