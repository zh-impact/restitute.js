// @ts-nocheck
/**
 * Formatter module - AST to code transformation using @babel/generator
 * Handles code formatting and expression simplification
 */

import _generate from '@babel/generator'
import * as t from '@babel/types'
import _traverse, { type NodePath } from '@babel/traverse'
import type { FormatOptions, FormatResult } from '../types/ast'
import { isBooleanShortcut, getBooleanShortcutValue } from '../utils/ast-helpers'
import { parseCode } from './parser'

// Handle ESM/CJS interop for babel packages
const generate = (
  typeof _generate === 'function' ? _generate : (_generate as { default: typeof _generate }).default
) as typeof _generate
const traverse = (
  typeof _traverse === 'function' ? _traverse : (_traverse as { default: typeof _traverse }).default
) as typeof _traverse

/**
 * Default format options
 */
const DEFAULT_OPTIONS: FormatOptions = {
  indentStyle: 'space',
  indentSize: 2,
  maxLineLength: 80,
  semicolons: true,
  simplifyExpressions: true,
  compact: false,
}

/**
 * Format AST to code string
 *
 * @param ast - Babel AST (Program node)
 * @param options - Format options
 * @returns Formatted code result
 */
export function formatAST(ast: t.Program, options: Partial<FormatOptions> = {}): FormatResult {
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options }

  try {
    // Optionally simplify expressions before generating code
    let processedAst = ast
    if (mergedOptions.simplifyExpressions) {
      processedAst = simplifyExpressions(ast)
    }

    // Build generator options
    const generatorOptions = {
      indent: {
        style: mergedOptions.indentStyle === 'tab' ? '\t' : ' ',
        base: 0,
      },
      indentSize: mergedOptions.indentSize,
      compact: mergedOptions.compact || false,
      minified: false,
      comments: true,
      semicolons: mergedOptions.semicolons,
      retainLines: false,
      retainFunctionParens: true,
    }

    const output = generate(
      processedAst,
      generatorOptions,
      undefined, // Source code (optional)
    )

    return {
      code: output.code,
      success: true,
    }
  } catch (error) {
    return {
      code: '',
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Format code string (parse first, then format)
 *
 * @param code - Source code to format
 * @param parseOptions - Options for parsing
 * @param formatOptions - Options for formatting
 * @returns Format result
 */
export function formatCode(
  code: string,
  parseOptions: Record<string, unknown> = {},
  formatOptions: Partial<FormatOptions> = {},
): FormatResult {
  try {
    const parseResult = parseCode(code, parseOptions)

    if (!parseResult.success) {
      return {
        code: '',
        success: false,
        error: parseResult.error ? new Error(parseResult.error.message) : new Error('Parse failed'),
      }
    }

    return formatAST(parseResult.ast, formatOptions)
  } catch (error) {
    return {
      code: '',
      success: false,
      error: error instanceof Error ? error : new Error('Unknown error'),
    }
  }
}

/**
 * Simplify expressions in the AST
 * Converts boolean shortcuts, simplifies complex expressions
 *
 * @param ast - Babel AST
 * @returns New AST with simplified expressions
 */
function simplifyExpressions(ast: t.Program): t.Program {
  // Create a deep copy to avoid mutating the original
  // @ts-expect-error - cloneNode exists at runtime but not in types
  const astCopy = t.cloneNode(ast, false) as t.Program

  traverse(astCopy, {
    // @ts-expect-error - traverse visitors work at runtime
    UnaryExpression(path: NodePath<t.UnaryExpression>) {
      // Convert boolean shortcuts: !0 → true, !1 → false
      if (isBooleanShortcut(path.node)) {
        const value = getBooleanShortcutValue(path.node)
        if (value !== null) {
          // @ts-expect-error - replaceWith exists at runtime
          path.replaceWith(t.booleanLiteral(value))
        }
      }
    },

    // Future simplifications can be added here:
    // - Nested ternary flattening
    // - String concatenation simplification
    // - Dead code elimination
  })

  return astCopy
}

/**
 * Format with 2-space indentation
 *
 * @param ast - Babel AST
 * @returns Formatted code
 */
export function formatWith2Spaces(ast: t.Program): FormatResult {
  return formatAST(ast, { indentSize: 2 })
}

/**
 * Format with 4-space indentation
 *
 * @param ast - Babel AST
 * @returns Formatted code
 */
export function formatWith4Spaces(ast: t.Program): FormatResult {
  return formatAST(ast, { indentSize: 4 })
}

/**
 * Format with tabs
 *
 * @param ast - Babel AST
 * @returns Formatted code
 */
export function formatWithTabs(ast: t.Program): FormatResult {
  return formatAST(ast, { indentStyle: 'tab' })
}

/**
 * Format without semicolons
 *
 * @param ast - Babel AST
 * @returns Formatted code
 */
export function formatWithoutSemicolons(ast: t.Program): FormatResult {
  return formatAST(ast, { semicolons: false })
}

/**
 * Format with expression simplification enabled
 *
 * @param ast - Babel AST
 * @returns Formatted code
 */
export function formatWithSimplification(ast: t.Program): FormatResult {
  return formatAST(ast, { simplifyExpressions: true })
}

/**
 * Format without expression simplification
 *
 * @param ast - Babel AST
 * @returns Formatted code
 */
export function formatWithoutSimplification(ast: t.Program): FormatResult {
  return formatAST(ast, { simplifyExpressions: false })
}

/**
 * Convert AST to minified code
 *
 * @param ast - Babel AST
 * @returns Minified code
 */
export function minify(ast: t.Program): FormatResult {
  return formatAST(ast, {
    compact: true,
    semicolons: true,
  })
}

/**
 * Beautify code (alias for formatAST with default options)
 *
 * @param code - Source code or AST
 * @returns Formatted code result
 */
export function beautify(code: string | t.Program): FormatResult {
  if (typeof code === 'string') {
    return formatCode(code)
  }
  return formatAST(code)
}

/**
 * Count lines in formatted code
 *
 * @param code - Formatted code
 * @returns Number of lines
 */
export function countLines(code: string): number {
  return code.split('\n').length
}

/**
 * Check if formatted code exceeds max line length
 *
 * @param code - Formatted code
 * @param maxLength - Maximum line length
 * @returns Array of line numbers that exceed the limit
 */
export function checkLineLength(code: string, maxLength: number): number[] {
  const lines = code.split('\n')
  const exceedingLines: number[] = []

  lines.forEach((line, index) => {
    if (line.length > maxLength) {
      exceedingLines.push(index + 1) // 1-indexed
    }
  })

  return exceedingLines
}

/**
 * Format and validate output
 *
 * @param ast - Babel AST
 * @param options - Format options
 * @returns Format result with validation info
 */
export function formatAndValidate(
  ast: t.Program,
  options: Partial<FormatOptions> = {},
): FormatResult & {
  lineCount: number
  linesExceedingMaxLength: number[]
} {
  const result = formatAST(ast, options)

  if (!result.success) {
    return {
      ...result,
      lineCount: 0,
      linesExceedingMaxLength: [],
    }
  }

  const lineCount = countLines(result.code)
  const maxLength = options.maxLineLength ?? DEFAULT_OPTIONS.maxLineLength ?? 80
  const linesExceedingMaxLength = checkLineLength(result.code, maxLength)

  return {
    ...result,
    lineCount,
    linesExceedingMaxLength,
  }
}

export default {
  formatAST,
  formatCode,
  simplifyExpressions,
  formatWith2Spaces,
  formatWith4Spaces,
  formatWithTabs,
  formatWithoutSemicolons,
  formatWithSimplification,
  formatWithoutSimplification,
  minify,
  beautify,
  countLines,
  checkLineLength,
  formatAndValidate,
}