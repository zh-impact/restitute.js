// @ts-nocheck
/**
 * Utility functions for AST operations
 * Helper functions for working with Babel AST nodes
 */

import * as t from '@babel/types'
import type { Node } from '@babel/types'
import type { Binding, Scope } from '@babel/traverse'
import type { VariableType } from '../types/ast'

/**
 * Check if a node is a boolean literal
 */
export function isBooleanLiteral(node: Node): boolean {
  return t.isBooleanLiteral(node)
}

/**
 * Check if a value is a boolean shortcut (e.g., !0, !1)
 */
export function isBooleanShortcut(node: Node): boolean {
  return (
    t.isUnaryExpression(node) &&
    node.operator === '!' &&
    t.isNumericLiteral(node.argument) &&
    (node.argument.value === 0 || node.argument.value === 1)
  )
}

/**
 * Get the boolean value from a shortcut expression
 * Returns true for !1, false for !0
 */
export function getBooleanShortcutValue(node: Node): boolean | null {
  if (!isBooleanShortcut(node)) {
    return null
  }
  const unaryExpr = node as t.UnaryExpression
  const numLiteral = unaryExpr.argument as t.NumericLiteral
  return numLiteral.value === 1
}

/**
 * Check if a node is a nested ternary expression
 */
export function isNestedTernary(node: Node): boolean {
  if (!t.isConditionalExpression(node)) {
    return false
  }

  const { consequent, alternate } = node

  // Check if either branch is another ternary
  return t.isConditionalExpression(consequent) || t.isConditionalExpression(alternate)
}

/**
 * Count the depth of a nested ternary expression
 */
export function getTernaryDepth(node: Node): number {
  if (!t.isConditionalExpression(node)) {
    return 0
  }

  const { consequent, alternate } = node
  const consequentDepth = t.isConditionalExpression(consequent) ? getTernaryDepth(consequent) : 0
  const alternateDepth = t.isConditionalExpression(alternate) ? getTernaryDepth(alternate) : 0

  return 1 + Math.max(consequentDepth, alternateDepth)
}

/**
 * Check if a variable binding is in a loop
 */
export function isLoopVariable(binding: Binding): boolean {
  if (!binding.path) {
    return false
  }

  // Check if the binding is within a loop statement
  let current = binding.path
  while (current) {
    if (
      t.isForStatement(current.parent) ||
      t.isForInStatement(current.parent) ||
      t.isForOfStatement(current.parent) ||
      t.isWhileStatement(current.parent) ||
      t.isDoWhileStatement(current.parent)
    ) {
      return true
    }
    current = current.parentPath
  }

  return false
}

/**
 * Check if a binding is a loop index variable
 * (e.g., 'i', 'j', 'index' in for loops)
 */
export function isLoopIndexVariable(binding: Binding): boolean {
  if (!isLoopVariable(binding)) {
    return false
  }

  const name = binding.identifier.name

  // Common index variable names
  return ['i', 'j', 'k', 'index', 'idx'].includes(name)
}

/**
 * Check if a binding is a loop item variable
 * (e.g., 'item', 'element', 'value' in for...of loops)
 */
export function isLoopItemVariable(binding: Binding): boolean {
  if (!isLoopVariable(binding)) {
    return false
  }

  const name = binding.identifier.name

  // Common item variable names
  return ['item', 'element', 'value', 'el', 'val'].includes(name)
}

/**
 * Check if a variable is used only in boolean contexts
 */
export function isBooleanVariable(binding: Binding): boolean {
  if (!binding.referencePaths || binding.referencePaths.length === 0) {
    return false
  }

  // Check if all references are in boolean contexts
  return binding.referencePaths.every((ref) => {
    const parent = ref.parent

    // Used in if statement, while loop, logical expression, etc.
    if (
      t.isIfStatement(parent) ||
      t.isWhileStatement(parent) ||
      t.isDoWhileStatement(parent) ||
      t.isLogicalExpression(parent)
    ) {
      return true
    }

    // Used in unary NOT expression
    if (t.isUnaryExpression(parent) && parent.operator === '!') {
      return true
    }

    // Used as condition in ternary
    if (t.isConditionalExpression(parent) && ref.parentPath && ref.parentPath.node === parent) {
      return true
    }

    return false
  })
}

/**
 * Check if a variable is an array/collection
 * (used with array methods, iteration, etc.)
 */
export function isArrayVariable(binding: Binding): boolean {
  if (!binding.referencePaths || binding.referencePaths.length === 0) {
    return false
  }

  // Check if any references use array methods or iteration
  return binding.referencePaths.some((ref) => {
    const parent = ref.parent

    // Used in for...of or for...in
    if (t.isForOfStatement(parent) || t.isForInStatement(parent)) {
      return true
    }

    // Used with array methods (map, filter, forEach, etc.)
    if (
      t.isCallExpression(parent) &&
      t.isMemberExpression(parent.callee) &&
      t.isIdentifier(parent.callee.property)
    ) {
      const methodName = parent.callee.property.name
      const arrayMethods = [
        'map',
        'filter',
        'forEach',
        'reduce',
        'find',
        'some',
        'every',
        'push',
        'pop',
        'shift',
        'unshift',
        'slice',
        'splice',
      ]
      return arrayMethods.includes(methodName)
    }

    // Accessed with bracket notation
    if (t.isMemberExpression(parent) && !t.isIdentifier(parent.property)) {
      return true
    }

    return false
  })
}

/**
 * Check if a binding is a global variable
 */
export function isGlobalBinding(binding: Binding): boolean {
  return binding.scope.parent === null
}

/**
 * Check if a binding is an import
 */
export function isImportBinding(binding: Binding): boolean {
  if (!binding.path) {
    return false
  }

  // Check if the binding is from an import declaration
  return (
    binding.path.isImportDefaultSpecifier() ||
    binding.path.isImportSpecifier() ||
    binding.path.isImportNamespaceSpecifier()
  )
}

/**
 * Generate a unique variable name in a scope
 * Adds a numeric suffix if the name already exists
 */
export function generateUniqueName(scope: Scope, baseName: string): string {
  let uniqueName = baseName
  let suffix = 1

  while (scope.hasBinding(uniqueName) || scope.hasGlobal(uniqueName)) {
    uniqueName = `${baseName}${suffix}`
    suffix++
  }

  return uniqueName
}

/**
 * Get all binding names in a scope
 */
export function getScopeBindingNames(scope: Scope): string[] {
  return Object.keys(scope.bindings)
}

/**
 * Get the scope name for display
 */
export function getScopeName(scope: Scope): string {
  if (t.isProgram(scope.block)) {
    return 'global'
  }

  if (
    t.isFunctionDeclaration(scope.block) ||
    t.isFunctionExpression(scope.block) ||
    t.isArrowFunctionExpression(scope.block)
  ) {
    const node = scope.block
    if (t.isFunctionDeclaration(node) && node.id) {
      return `function:${node.id.name}`
    }
    return '<anonymous>'
  }

  if (t.isClassDeclaration(scope.block)) {
    const node = scope.block
    if (node.id) {
      return `class:${node.id.name}`
    }
  }

  return '<block>'
}

/**
 * Check if a variable name is already meaningful
 * Returns true if the name follows common naming conventions
 */
export function isMeaningfulName(name: string): boolean {
  // Common meaningful loop index names
  const loopIndexNames = ['i', 'j', 'k', 'index', 'idx', 'counter', 'row', 'col', 'x', 'y', 'z']
  if (loopIndexNames.includes(name)) {
    return true
  }

  // Common meaningful loop item names
  const loopItemNames = [
    'item',
    'element',
    'el',
    'value',
    'val',
    'entry',
    'node',
    'child',
    'parent',
    'key',
  ]
  if (loopItemNames.includes(name)) {
    return true
  }

  // Common callback parameter names
  const callbackNames = [
    'error',
    'err',
    'e',
    'data',
    'result',
    'response',
    'res',
    'req',
    'request',
    'body',
    'headers',
    'config',
    'options',
    'params',
    'callback',
    'cb',
    'next',
    'done',
    'resolve',
    'reject',
  ]
  if (callbackNames.includes(name)) {
    return true
  }

  // Boolean prefix patterns (is*, has*, should*, can*, will*, was*, did*)
  const booleanPrefixes = ['is', 'has', 'should', 'can', 'will', 'was', 'did', 'does', 'are', 'were']
  if (booleanPrefixes.some((prefix) => name.startsWith(prefix) && name.length > prefix.length)) {
    return true
  }

  // Common meaningful variable names
  const meaningfulNames = [
    'name',
    'title',
    'description',
    'type',
    'status',
    'id',
    'userId',
    'itemId',
    'count',
    'total',
    'sum',
    'length',
    'size',
    'width',
    'height',
    'text',
    'message',
    'content',
    'input',
    'output',
    'source',
    'target',
    'start',
    'end',
    'begin',
    'finish',
    'current',
    'previous',
    'next',
    'first',
    'last',
    'min',
    'max',
    'default',
    'initial',
    'final',
    'temp',
    'tmp',
    'buffer',
    'cache',
    'result',
    'output',
  ]
  if (meaningfulNames.includes(name)) {
    return true
  }

  // Check for camelCase names with meaningful suffixes (e.g., userList, itemCount)
  const meaningfulSuffixes = ['List', 'Array', 'Map', 'Set', 'Count', 'Index', 'Id', 'Name', 'Type']
  if (meaningfulSuffixes.some((suffix) => name.endsWith(suffix) && name.length > suffix.length)) {
    return true
  }

  // Names longer than 3 characters that are not obfuscated (containing meaningful words)
  // This is a heuristic - if name is longer and looks like real words, consider it meaningful
  if (name.length > 6 && /^[a-z][a-zA-Z0-9]*$/.test(name)) {
    // Check if it contains common word patterns
    const wordPatterns = [
      'get',
      'set',
      'add',
      'remove',
      'update',
      'delete',
      'create',
      'read',
      'write',
      'load',
      'save',
      'init',
      'handle',
      'process',
      'render',
      'display',
      'calculate',
      'compute',
      'fetch',
      'parse',
      'format',
    ]
    const lowerName = name.toLowerCase()
    if (wordPatterns.some((pattern) => lowerName.includes(pattern))) {
      return true
    }
  }

  return false
}

/**
 * Infer variable type from usage pattern
 */
export function inferVariableType(binding: Binding): VariableType {
  if (isLoopIndexVariable(binding)) {
    return 'loop_index' as VariableType
  }

  if (isLoopItemVariable(binding)) {
    return 'loop_item' as VariableType
  }

  if (isBooleanVariable(binding)) {
    return 'boolean' as VariableType
  }

  if (isArrayVariable(binding)) {
    return 'array' as VariableType
  }

  return 'unknown' as VariableType
}

/**
 * Suggest a new name for a variable based on its type and usage
 *
 * @param binding - Babel binding object
 * @param type - Inferred variable type
 * @param takenNames - Set of names already taken (will be excluded)
 * @returns Suggested variable name
 */
export function suggestVariableName(binding: Binding, type: VariableType, takenNames?: Set<string>): string {
  const usedNames = new Set(takenNames || [])

  switch (type) {
    case 'loop_index' as VariableType:
      // Check if 'i' or 'index' is available and not taken
      if (!binding.scope.hasBinding('i') && !usedNames.has('i')) {
        return 'i'
      }
      if (!binding.scope.hasBinding('index') && !usedNames.has('index')) {
        return 'index'
      }
      return generateUniqueName(binding.scope, 'index')

    case 'loop_item' as VariableType: {
      // Check common names
      const itemNames = ['item', 'element', 'value']
      for (const name of itemNames) {
        if (!binding.scope.hasBinding(name) && !usedNames.has(name)) {
          return name
        }
      }
      return generateUniqueName(binding.scope, 'item')
    }

    case 'boolean' as VariableType:
      // Try is + capitalized name, avoiding taken names
      const baseName = 'is' + capitalize(binding.identifier.name)
      if (!usedNames.has(baseName) && !binding.scope.hasBinding(baseName)) {
        return baseName
      }
      return generateUniqueName(binding.scope, baseName)

    case 'array' as VariableType:
      const pluralName = binding.identifier.name + 's'
      if (!usedNames.has(pluralName) && !binding.scope.hasBinding(pluralName)) {
        return pluralName
      }
      return generateUniqueName(binding.scope, pluralName)

    default: {
      // For unknown types, check if the name is obfuscated/meaningless
      const originalName = binding.identifier.name

      // If already meaningful, return as-is
      if (isMeaningfulName(originalName)) {
        return originalName
      }

      // For single-letter or short obfuscated names, suggest generic meaningful names
      // based on usage context
      if (originalName.length <= 2) {
        // Try to infer from how it's used
        const suggestions = ['value', 'result', 'temp', 'data', 'item', 'param']
        for (const suggestion of suggestions) {
          if (!binding.scope.hasBinding(suggestion) && !usedNames.has(suggestion)) {
            return suggestion
          }
        }
        return generateUniqueName(binding.scope, 'value')
      }

      // For other short names, try to make them more descriptive
      const descriptiveName = originalName + 'Value'
      if (!usedNames.has(descriptiveName) && !binding.scope.hasBinding(descriptiveName)) {
        return descriptiveName
      }
      return generateUniqueName(binding.scope, descriptiveName)
    }
  }
}

/**
 * Capitalize the first letter of a string
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}
