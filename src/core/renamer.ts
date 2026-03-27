// @ts-nocheck
/**
 * Renamer module - Variable scope analysis and renaming
 * Handles variable analysis, scope detection, and name suggestions
 */

import _traverse from '@babel/traverse'
import * as t from '@babel/types'
import _generate from '@babel/generator'
import type { Scope, Binding } from '@babel/traverse'
import type { VariableInfo, VariableSuggestions, VariableType, PositionInfo } from '../types/ast'
import { parseCode } from './parser'
import {
  isLoopIndexVariable,
  isLoopItemVariable,
  isGlobalBinding,
  isImportBinding,
  generateUniqueName,
  getScopeName,
  inferVariableType,
  suggestVariableName,
  isMeaningfulName,
} from '../utils/ast-helpers'

// Handle ESM/CJS interop for @babel/traverse
const traverseFunc = (
  typeof _traverse === 'function' ? _traverse : (_traverse as { default: typeof _traverse }).default
) as typeof _traverse

// Handle ESM/CJS interop for @babel/generator
const generate = (
  typeof _generate === 'function' ? _generate : (_generate as { default: typeof _generate }).default
) as typeof _generate

/**
 * Analyze all variables in the AST and generate suggestions
 *
 * @param ast - Babel AST (Program node)
 * @param takenNames - Set of names that are already taken (should be excluded)
 * @returns Map of variable information
 */
export function analyzeVariables(ast: t.Program, takenNames?: Set<string>): VariableSuggestions {
  const suggestions = new Map<string, VariableInfo>()
  const usedNames = new Set(takenNames || [])

  traverseFunc(ast, {
    // Traverse all scopes and collect variable information
    Scope(path: any) {
      const scope = path.scope

      // Get all bindings in this scope
      // @ts-expect-error - getAllBindings exists at runtime
      const bindings = Object.values(scope.getAllBindings())

      bindings.forEach((binding: Binding) => {
        const originalName = binding.identifier.name

        // Skip if we already processed this variable
        if (suggestions.has(originalName)) {
          return
        }

        // Skip special variables (globals, imports)
        if (isGlobalBinding(binding) || isImportBinding(binding)) {
          return
        }

        // Skip variables that already have meaningful names
        if (isMeaningfulName(originalName)) {
          return
        }

        // Infer variable type from usage
        const type = inferVariableType(binding)

        // Generate suggested name, avoiding already-taken names
        const suggestedName = suggestVariableName(binding, type, usedNames)

        // Skip if suggested name is the same as original (no change needed)
        if (suggestedName === originalName) {
          return
        }

        // Add the suggested name to used names to avoid conflicts in subsequent suggestions
        usedNames.add(suggestedName)

        // Count references
        const referenceCount = binding.referencePaths?.length || 0

        // Get scope name
        const scopeName = getScopeName(scope)

        // Get declaration position
        const declarationPosition: PositionInfo | undefined = binding.path.node.loc
          ? {
              line: binding.path.node.loc.start.line,
              column: binding.path.node.loc.start.column + 1, // Convert to 1-indexed
            }
          : undefined

        // Get all reference positions
        const referencePositions: PositionInfo[] = []

        // Add declaration position as first reference
        if (declarationPosition) {
          referencePositions.push(declarationPosition)
        }

        // Add all reference positions
        if (binding.referencePaths) {
          binding.referencePaths.forEach((refPath: any) => {
            if (refPath.node.loc) {
              referencePositions.push({
                line: refPath.node.loc.start.line,
                column: refPath.node.loc.start.column + 1, // Convert to 1-indexed
              })
            }
          })
        }

        // Create variable info
        const info: VariableInfo = {
          originalName,
          suggestedName,
          scopeName,
          referenceCount,
          type,
          isSpecial: false,
          declarationPosition,
          referencePositions,
        }

        suggestions.set(originalName, info)
      })
    },
  })

  return suggestions
}

/**
 * Get all variables in a specific scope level
 *
 * @param ast - Babel AST
 * @param scopeType - Type of scope to filter ('function' | 'block' | 'all')
 * @returns Map of variable information
 */
export function getVariablesByScopeType(
  ast: t.Program,
  scopeType: 'function' | 'block' | 'all',
): VariableSuggestions {
  const allSuggestions = analyzeVariables(ast)
  const filtered = new Map<string, VariableInfo>()

  if (scopeType === 'all') {
    return allSuggestions
  }

  // Filter by scope type
  allSuggestions.forEach((info, name) => {
    if (scopeType === 'function') {
      // Only include function-scoped variables
      if (info.scopeName.startsWith('function:') || info.scopeName === 'global') {
        filtered.set(name, info)
      }
    } else if (scopeType === 'block') {
      // Only include block-scoped variables
      if (info.scopeName === '<block>') {
        filtered.set(name, info)
      }
    }
  })

  return filtered
}

/**
 * Get function-level scope variables (var declarations)
 *
 * @param ast - Babel AST
 * @returns Map of function-scoped variable information
 */
export function getFunctionScopeVariables(ast: t.Program): VariableSuggestions {
  const suggestions = new Map<string, VariableInfo>()

  traverseFunc(ast, {
    VariableDeclaration(path) {
      // Check for var declarations (function-scoped)
      if (path.node.kind !== 'var') {
        return
      }

      path.get('declarations').forEach((declarator) => {
        if (!declarator.isVariableDeclarator()) {
          return
        }

        const id = declarator.node.id
        if (!t.isIdentifier(id)) {
          return
        }

        const binding = declarator.scope.getBinding(id.name)
        if (!binding) {
          return
        }

        const originalName = id.name
        const type = inferVariableType(binding)
        const suggestedName = suggestVariableName(binding, type)
        const referenceCount = binding.referencePaths?.length || 0
        const scopeName = getScopeName(declarator.scope)

        suggestions.set(originalName, {
          originalName,
          suggestedName,
          scopeName,
          referenceCount,
          type,
          isSpecial: false,
        })
      })
    },
  })

  return suggestions
}

/**
 * Get block-level scope variables (let/const declarations)
 *
 * @param ast - Babel AST
 * @returns Map of block-scoped variable information
 */
export function getBlockScopeVariables(ast: t.Program): VariableSuggestions {
  const suggestions = new Map<string, VariableInfo>()

  traverseFunc(ast, {
    VariableDeclaration(path) {
      // Check for let/const declarations (block-scoped)
      if (path.node.kind !== 'let' && path.node.kind !== 'const') {
        return
      }

      path.get('declarations').forEach((declarator) => {
        if (!declarator.isVariableDeclarator()) {
          return
        }

        const id = declarator.node.id
        if (!t.isIdentifier(id)) {
          return
        }

        const binding = declarator.scope.getBinding(id.name)
        if (!binding) {
          return
        }

        const originalName = id.name
        const type = inferVariableType(binding)
        const suggestedName = suggestVariableName(binding, type)
        const referenceCount = binding.referencePaths?.length || 0
        const scopeName = getScopeName(declarator.scope)

        suggestions.set(originalName, {
          originalName,
          suggestedName,
          scopeName,
          referenceCount,
          type,
          isSpecial: false,
        })
      })
    },
  })

  return suggestions
}

/**
 * Track variable references and counts
 * Returns detailed reference information
 *
 * @param ast - Babel AST
 * @param variableName - Name of variable to track
 * @returns Array of reference locations
 */
export function trackVariableReferences(
  ast: t.Program,
  variableName: string,
): Array<{
  line: number
  column: number
  type: 'declaration' | 'reference'
}> {
  const references: Array<{
    line: number
    column: number
    type: 'declaration' | 'reference'
  }> = []

  traverseFunc(ast, {
    Identifier(path) {
      if (path.node.name !== variableName) {
        return
      }

      // Check if this is the declaration
      const isDeclaration =
        path.isBindingIdentifier() ||
        (path.parentPath.isVariableDeclarator() && path.parentPath.get('id') === path)

      references.push({
        line: path.node.loc?.start.line || 0,
        column: path.node.loc?.start.column || 0,
        type: isDeclaration ? 'declaration' : 'reference',
      })
    },
  })

  return references
}

/**
 * Detect and name loop variables
 *
 * @param ast - Babel AST
 * @returns Map of loop variable information
 */
export function detectLoopVariables(ast: t.Program): VariableSuggestions {
  const suggestions = new Map<string, VariableInfo>()

  traverseFunc(ast, {
    Scope(path) {
      const scope = path.scope
      // @ts-expect-error - getAllBindings exists at runtime
      const bindings = Object.values(scope.getAllBindings())

      bindings.forEach((binding: Binding) => {
        if (isLoopIndexVariable(binding)) {
          const originalName = binding.identifier.name

          suggestions.set(originalName, {
            originalName,
            suggestedName: generateUniqueName(scope, 'index'),
            scopeName: getScopeName(scope),
            referenceCount: binding.referencePaths?.length || 0,
            type: 'loop_index' as VariableType,
            isSpecial: false,
          })
        } else if (isLoopItemVariable(binding)) {
          const originalName = binding.identifier.name

          suggestions.set(originalName, {
            originalName,
            suggestedName: generateUniqueName(scope, 'item'),
            scopeName: getScopeName(scope),
            referenceCount: binding.referencePaths?.length || 0,
            type: 'loop_item' as VariableType,
            isSpecial: false,
          })
        }
      })
    },
  })

  return suggestions
}

/**
 * Detect callback parameters (error, data, result patterns)
 *
 * @param ast - Babel AST
 * @returns Map of callback parameter information
 */
export function detectCallbackParameters(ast: t.Program): VariableSuggestions {
  const suggestions = new Map<string, VariableInfo>()

  traverseFunc(ast, {
    CallExpression(path) {
      const args = path.get('arguments')

      // Check for callback functions
      args.forEach((arg) => {
        if (!arg.isFunctionExpression() && !arg.isArrowFunctionExpression()) {
          return
        }

        const params = arg.get('params')
        params.forEach((param, index) => {
          if (!param.isIdentifier()) {
            return
          }

          const name = param.node.name
          const binding = arg.scope.getBinding(name)

          if (!binding) {
            return
          }

          // Common callback parameter patterns
          // First param: error, err, e
          // Second param: data, result, response, res

          if (index === 0 && ['err', 'error', 'e'].includes(name)) {
            suggestions.set(name, {
              originalName: name,
              suggestedName: 'error',
              scopeName: getScopeName(arg.scope),
              referenceCount: binding.referencePaths?.length || 0,
              type: 'error' as VariableType,
              isSpecial: false,
            })
          } else if (index === 1 && ['data', 'result', 'response', 'res'].includes(name)) {
            suggestions.set(name, {
              originalName: name,
              suggestedName: 'data',
              scopeName: getScopeName(arg.scope),
              referenceCount: binding.referencePaths?.length || 0,
              type: 'data' as VariableType,
              isSpecial: false,
            })
          }
        })
      })
    },
  })

  return suggestions
}

/**
 * Check for naming conflicts
 * Returns true if the suggested name would conflict with an existing binding
 *
 * @param ast - Babel AST
 * @param originalName - Original variable name
 * @param suggestedName - Suggested new name
 * @returns true if conflict exists
 */
export function hasNamingConflict(
  ast: t.Program,
  originalName: string,
  suggestedName: string,
): boolean {
  let conflict = false

  traverseFunc(ast, {
    Scope(path) {
      const binding = path.scope.getBinding(originalName)

      if (!binding) {
        return
      }

      // Check if suggested name already exists in the same scope
      if (path.scope.hasBinding(suggestedName)) {
        conflict = true
        path.stop() // Stop traversal
      }
    },
  })

  return conflict
}

/**
 * Resolve naming conflicts by adding numeric suffixes
 *
 * @param ast - Babel AST
 * @param baseName - Base name to use
 * @param scope - Scope to check
 * @returns Unique name
 */
export function resolveNamingConflict(ast: t.Program, baseName: string, scope: Scope): string {
  return generateUniqueName(scope, baseName)
}

/**
 * Get special variables (globals, imports) that should be preserved
 *
 * @param ast - Babel AST
 * @returns Set of special variable names
 */
export function getSpecialVariables(ast: t.Program): Set<string> {
  const specialVars = new Set<string>()

  // Common global variables
  const globalNames = [
    'window',
    'document',
    'console',
    'navigator',
    'process',
    'global',
    'exports',
    'module',
    'require',
    'exports',
    '__dirname',
    '__filename',
  ]

  traverseFunc(ast, {
    Scope(path) {
      const bindings = Object.values(path.getAllBindings())

      bindings.forEach((binding: Binding) => {
        if (isGlobalBinding(binding) || isImportBinding(binding)) {
          specialVars.add(binding.identifier.name)
        }
      })

      // Also check for known globals
      globalNames.forEach((name) => {
        if (path.scope.hasGlobal(name)) {
          specialVars.add(name)
        }
      })
    },
  })

  return specialVars
}

/**
 * Create suggestion map data structure for UI integration
 * Returns a serializable version of suggestions
 *
 * @param suggestions - Variable suggestions map
 * @returns Array of suggestion objects for UI
 */
export function createSuggestionMap(suggestions: VariableSuggestions): Array<{
  originalName: string
  suggestedName: string
  scopeName: string
  referenceCount: number
  type: string
  isSpecial: boolean
}> {
  return Array.from(suggestions.values()).map((info) => ({
    originalName: info.originalName,
    suggestedName: info.suggestedName,
    scopeName: info.scopeName,
    referenceCount: info.referenceCount,
    type: info.type,
    isSpecial: info.isSpecial || false,
  }))
}

/**
 * Apply variable renames to code
 *
 * @param code - Source code
 * @param renames - Array of renames to apply
 * @returns Code with renamed variables
 */
export function applyRenames(
  code: string,
  renames: Array<{ originalName: string; newName: string }>,
): string {
  if (renames.length === 0) {
    return code
  }

  // Parse the code using static import
  const parseResult = parseCode(code)

  if (!parseResult.success || !parseResult.ast) {
    return code
  }

  // Create a rename map for quick lookup
  const renameMap = new Map<string, string>()
  renames.forEach(({ originalName, newName }) => {
    renameMap.set(originalName, newName)
  })

  // Traverse and rename
  traverseFunc(parseResult.ast, {
    Identifier(path) {
      const oldName = path.node.name
      const newName = renameMap.get(oldName)

      if (newName && path.isBindingIdentifier()) {
        // Check if this is a binding (declaration) that should be renamed
        path.node.name = newName
      } else if (newName && path.isReferencedIdentifier()) {
        // Check if this is a reference that should be renamed
        const binding = path.scope.getBinding(oldName)
        if (binding) {
          path.node.name = newName
        }
      }
    },
  })

  // Generate code from modified AST using static import
  const output = generate(parseResult.ast, { comments: true }, code)

  return output.code
}

export default {
  analyzeVariables,
  getVariablesByScopeType,
  getFunctionScopeVariables,
  getBlockScopeVariables,
  trackVariableReferences,
  detectLoopVariables,
  detectCallbackParameters,
  hasNamingConflict,
  resolveNamingConflict,
  getSpecialVariables,
  createSuggestionMap,
  applyRenames,
}
