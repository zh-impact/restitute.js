/**
 * Type declarations for Babel packages
 */

declare module '@babel/parser' {
  export interface ParserOptions {
    sourceType?: 'script' | 'module'
    plugins?: Array<string>
    errorRecovery?: boolean
  }

  export function parse(code: string, options?: ParserOptions): any
  export const parseExpression: any
}

declare module '@babel/generator' {
  import type { Node } from '@babel/types'

  export interface GeneratorOptions {
    comments?: boolean
    compact?: boolean
    minified?: boolean
    retainLines?: boolean
    jsescOption?: any
  }

  export interface GeneratorResult {
    code: string
    map?: any
  }

  export default function generate(
    ast: Node,
    options?: GeneratorOptions,
    code?: string
  ): GeneratorResult

  export function codeFrame(
    columns: number,
    code: string,
    line: number
  ): string
}

declare module '@babel/traverse' {
  import type { Node } from '@babel/types'

  export interface NodePath<T extends Node = any> {
    node: T
    parent: Node
    parentPath: NodePath | null
    scope: Scope
    container: any
    key: string | number
    isBindingIdentifier(): boolean
    isReferencedIdentifier(): boolean
    getBinding(name: string): Binding | undefined
    stop(): void
    skip(): void
  }

  export interface Scope {
    bindings: Record<string, Binding>
    parent: Scope | null
    block: Node
    uid: number
    generateUid(name: string): string
    generateUidIdentifier(name?: string): any
    hasBinding(name: string): boolean
    hasGlobal(name: string): boolean
    getBinding(name: string): Binding | undefined
    getAllBindings(): Record<string, Binding>
    getProgramParent(): Scope
  }

  export interface Binding {
    identifier: any
    path: NodePath
    kind: string
    referenced: boolean
    referencePaths: NodePath[]
    constant: boolean
    constantViolations: NodePath[]
    scope: Scope
  }

  export interface TraverseOptions<S = any> {
    enter?: (path: NodePath, state: S) => void
    exit?: (path: NodePath, state: S) => void
    [key: string]: ((path: NodePath, state: S) => void) | undefined
  }

  export type Visitor<S = any> = {
    enter?: (path: NodePath, state: S) => void
    exit?: (path: NodePath, state: S) => void
    [key: string]: ((path: NodePath, state: S) => void) | Visitor<S> | undefined
  }

  export default function traverse(
    ast: Node,
    opts?: Visitor | TraverseOptions
  ): void

  export const visitors: any
}

declare module '@babel/types' {
  export function isBooleanLiteral(node: any): node is { type: 'BooleanLiteral' }
  export function isUnaryExpression(node: any): node is { type: 'UnaryExpression'; operator: string; argument: any }
  export function isNumericLiteral(node: any): node is { type: 'NumericLiteral'; value: number }
  export function isConditionalExpression(node: any): node is { type: 'ConditionalExpression' }
  export function isForStatement(node: any): node is { type: 'ForStatement' }
  export function isForInStatement(node: any): node is { type: 'ForInStatement' }
  export function isForOfStatement(node: any): node is { type: 'ForOfStatement' }
  export function isWhileStatement(node: any): node is { type: 'WhileStatement' }
  export function isDoWhileStatement(node: any): node is { type: 'DoWhileStatement' }
  export function isIfStatement(node: any): node is { type: 'IfStatement' }
  export function isLogicalExpression(node: any): node is { type: 'LogicalExpression' }
  export function isCallExpression(node: any): node is { type: 'CallExpression' }
  export function isMemberExpression(node: any): node is { type: 'MemberExpression' }
  export function isIdentifier(node: any): node is { type: 'Identifier'; name: string }
  export function isProgram(node: any): node is { type: 'Program' }
  export function isFunctionDeclaration(node: any): node is { type: 'FunctionDeclaration' }
  export function isFunctionExpression(node: any): node is { type: 'FunctionExpression' }
  export function isArrowFunctionExpression(node: any): node is { type: 'ArrowFunctionExpression' }
  export function isClassDeclaration(node: any): node is { type: 'ClassDeclaration' }
  export function isVariableDeclaration(node: any): node is { type: 'VariableDeclaration' }
  export function isVariableDeclarator(node: any): node is { type: 'VariableDeclarator' }
  export const UnaryExpression: any
  export const NumericLiteral: any
}
