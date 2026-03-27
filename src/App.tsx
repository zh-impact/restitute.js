/**
 * App Component - Root component with state management
 * Manages application state and integrates all components
 */

import { useState, useCallback, useMemo, useRef } from 'react'
import { TransformationPanel, type TransformationPanelRef } from './components/TransformationPanel'
import { FormattingOptions } from './components/FormattingOptions'
import { VariableSuggestions } from './components/VariableSuggestions'
import parser from './core/parser'
import formatter from './core/formatter'
import renamer from './core/renamer'
import fileIO from './utils/file-io'
import type { AppState, FormatOptions } from './types/ast'
import { debounce } from './utils/performance'

const DEFAULT_FORMAT_OPTIONS: FormatOptions = {
  indentStyle: 'space',
  indentSize: 2,
  maxLineLength: 80,
  semicolons: true,
  simplifyExpressions: true,
  compact: false,
}

const INITIAL_STATE: AppState = {
  inputCode: '',
  outputCode: '',
  formattingOptions: DEFAULT_FORMAT_OPTIONS,
  variableSuggestions: new Map(),
  fileName: null,
  error: null,
  isProcessing: false,
  outputHistory: [],
  historyIndex: -1,
  appliedRenames: new Map(), // Track all applied renames to avoid conflicts
}

/**
 * Main App component
 */
export function App() {
  const [state, setState] = useState<AppState>(INITIAL_STATE)
  const transformationPanelRef = useRef<TransformationPanelRef>(null)

  /**
   * Handle reveal variable position in output editor
   */
  const handleRevealVariable = useCallback((position: { line: number; column: number }) => {
    transformationPanelRef.current?.revealInOutput(position.line, position.column)
  }, [])

  /**
   * Debounced format function
   */
  const debouncedFormat = useMemo(
    () =>
      debounce((code: string, options: FormatOptions) => {
        setState((prev) => ({ ...prev, isProcessing: true, error: null }))

        try {
          // Parse code
          const parseResult = parser.parseCode(code)
          if (!parseResult.success) {
            throw new Error(parseResult.error?.message || 'Parse failed')
          }

          // Format code
          const formatResult = formatter.formatAST(parseResult.ast, options)
          if (!formatResult.success) {
            throw new Error(formatResult.error?.message || 'Format failed')
          }

          // Analyze variables
          const suggestions = renamer.analyzeVariables(parseResult.ast)

          setState((prev) => {
            // Add to history (truncate any forward history)
            const newHistory = prev.outputHistory.slice(0, prev.historyIndex + 1)
            newHistory.push(formatResult.code)
            // Limit history to 50 items
            if (newHistory.length > 50) {
              newHistory.shift()
            }

            return {
              ...prev,
              outputCode: formatResult.code,
              variableSuggestions: suggestions,
              isProcessing: false,
              outputHistory: newHistory,
              historyIndex: newHistory.length - 1,
            }
          })
        } catch (error) {
          setState((prev) => ({
            ...prev,
            error: error instanceof Error ? error : new Error('Unknown error'),
            isProcessing: false,
          }))
        }
      }, 300),
    [],
  )

  /**
   * Handle input code change
   */
  const handleInputChange = useCallback(
    (value: string) => {
      setState((prev) => ({ ...prev, inputCode: value }))
      debouncedFormat(value, state.formattingOptions)
    },
    [state.formattingOptions, debouncedFormat],
  )

  /**
   * Handle output code change
   */
  const handleOutputChange = useCallback((value: string) => {
    setState((prev) => ({ ...prev, outputCode: value }))
  }, [])

  /**
   * Handle formatting options change
   */
  const handleFormatOptionsChange = useCallback(
    (options: FormatOptions) => {
      setState((prev) => ({ ...prev, formattingOptions: options }))
      if (state.inputCode) {
        debouncedFormat(state.inputCode, options)
      }
    },
    [state.inputCode, debouncedFormat],
  )

  /**
   * Handle clear
   */
  const handleClear = useCallback(() => {
    setState(INITIAL_STATE)
  }, [])

  /**
   * Handle file upload
   */
  const handleFileUpload = useCallback(
    async (file: File) => {
      setState((prev) => ({ ...prev, isProcessing: true, error: null }))

      try {
        // Validate file
        const validation = fileIO.validateFile(file)
        if (!validation.valid) {
          throw new Error(validation.error || 'Invalid file')
        }

        // Read file content
        const content = await fileIO.readFileContent(file)

        setState((prev) => ({
          ...prev,
          inputCode: content,
          fileName: file.name,
          isProcessing: false,
        }))

        // Format the content
        debouncedFormat(content, state.formattingOptions)
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Failed to load file'),
          isProcessing: false,
        }))
      }
    },
    [state.formattingOptions, debouncedFormat],
  )

  /**
   * Handle download
   */
  const handleDownload = useCallback(() => {
    const filename = state.fileName || 'code.js'
    fileIO.downloadFormattedCode(state.outputCode, filename)
  }, [state.outputCode, state.fileName])

  /**
   * Handle copy to clipboard
   */
  const handleCopy = useCallback(async () => {
    try {
      await fileIO.copyToClipboard(state.outputCode)
      // Could show a success message here
    } catch {
      setState((prev) => ({
        ...prev,
        error: new Error('Failed to copy to clipboard'),
      }))
    }
  }, [state.outputCode])

  /**
   * Handle apply single rename - applies to outputCode, not inputCode
   */
  const handleApplyRename = useCallback(
    (originalName: string, newName: string) => {
      // Apply rename to the current output code (formatted version)
      const renamedCode = renamer.applyRenames(state.outputCode, [
        { originalName, newName },
      ])

      // Update state with history and track applied rename
      setState((prev) => {
        // Add to history (truncate any forward history)
        const newHistory = prev.outputHistory.slice(0, prev.historyIndex + 1)
        newHistory.push(renamedCode)
        if (newHistory.length > 50) {
          newHistory.shift()
        }

        // Update applied renames map
        const newAppliedRenames = new Map(prev.appliedRenames)
        newAppliedRenames.set(originalName, newName)

        return {
          ...prev,
          outputCode: renamedCode,
          outputHistory: newHistory,
          historyIndex: newHistory.length - 1,
          appliedRenames: newAppliedRenames,
        }
      })

      // Re-analyze variables on the renamed output, passing taken names
      try {
        const parseResult = parser.parseCode(renamedCode)
        if (parseResult.success) {
          // Get all applied new names as taken names
          const takenNames = new Set<string>()
          state.appliedRenames.forEach((appliedNewName) => {
            takenNames.add(appliedNewName)
          })
          takenNames.add(newName) // Also add the newly applied name

          const suggestions = renamer.analyzeVariables(parseResult.ast, takenNames)
          setState((prev) => ({ ...prev, variableSuggestions: suggestions }))
        }
      } catch {
        // Ignore parse errors during re-analysis
      }
    },
    [state.outputCode, state.appliedRenames],
  )

  /**
   * Handle apply all renames - applies to outputCode, not inputCode
   */
  const handleApplyAllRenames = useCallback(
    (renames: Array<{ originalName: string; newName: string }>) => {
      // Apply renames to the current output code (formatted version)
      const renamedCode = renamer.applyRenames(state.outputCode, renames)

      // Update state with history and track applied renames
      setState((prev) => {
        // Add to history (truncate any forward history)
        const newHistory = prev.outputHistory.slice(0, prev.historyIndex + 1)
        newHistory.push(renamedCode)
        if (newHistory.length > 50) {
          newHistory.shift()
        }

        // Update applied renames map
        const newAppliedRenames = new Map(prev.appliedRenames)
        renames.forEach(({ originalName, newName }) => {
          newAppliedRenames.set(originalName, newName)
        })

        return {
          ...prev,
          outputCode: renamedCode,
          outputHistory: newHistory,
          historyIndex: newHistory.length - 1,
          appliedRenames: newAppliedRenames,
        }
      })

      // Re-analyze variables on the renamed output, passing taken names
      try {
        const parseResult = parser.parseCode(renamedCode)
        if (parseResult.success) {
          // Get all applied new names as taken names
          const takenNames = new Set<string>()
          state.appliedRenames.forEach((appliedNewName) => {
            takenNames.add(appliedNewName)
          })
          renames.forEach(({ newName }) => {
            takenNames.add(newName)
          })

          const suggestions = renamer.analyzeVariables(parseResult.ast, takenNames)
          setState((prev) => ({ ...prev, variableSuggestions: suggestions }))
        }
      } catch {
        // Ignore parse errors during re-analysis
      }
    },
    [state.outputCode, state.appliedRenames],
  )

  /**
   * Handle undo - go back in history
   */
  const handleUndo = useCallback(() => {
    setState((prev) => {
      if (prev.historyIndex <= 0) {
        return prev
      }
      const newIndex = prev.historyIndex - 1
      const newOutputCode = prev.outputHistory[newIndex]

      // Re-analyze variables
      let suggestions = prev.variableSuggestions
      try {
        const parseResult = parser.parseCode(newOutputCode)
        if (parseResult.success) {
          // Clear applied renames on undo and re-analyze from scratch
          // The code itself reflects the current state
          suggestions = renamer.analyzeVariables(parseResult.ast)
        }
      } catch {
        // Ignore
      }

      return {
        ...prev,
        outputCode: newOutputCode,
        historyIndex: newIndex,
        variableSuggestions: suggestions,
        appliedRenames: new Map(), // Reset on undo
      }
    })
  }, [])

  /**
   * Handle redo - go forward in history
   */
  const handleRedo = useCallback(() => {
    setState((prev) => {
      if (prev.historyIndex >= prev.outputHistory.length - 1) {
        return prev
      }
      const newIndex = prev.historyIndex + 1
      const newOutputCode = prev.outputHistory[newIndex]

      // Re-analyze variables
      let suggestions = prev.variableSuggestions
      try {
        const parseResult = parser.parseCode(newOutputCode)
        if (parseResult.success) {
          // Clear applied renames on redo and re-analyze from scratch
          // The code itself reflects the current state
          suggestions = renamer.analyzeVariables(parseResult.ast)
        }
      } catch {
        // Ignore
      }

      return {
        ...prev,
        outputCode: newOutputCode,
        historyIndex: newIndex,
        variableSuggestions: suggestions,
        appliedRenames: new Map(), // Reset on redo
      }
    })
  }, [])

  // Check if undo/redo is available
  const canUndo = state.historyIndex > 0
  const canRedo = state.historyIndex < state.outputHistory.length - 1

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        backgroundColor: '#1e1e1e',
        color: '#ccc',
        fontFamily: 'sans-serif',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 24px',
          backgroundColor: '#252526',
          borderBottom: '1px solid #3c3c3c',
        }}
      >
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 500 }}>Restitute.js</h1>
        <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#888' }}>
          JavaScript Deobfuscator & Beautifier
        </p>
      </div>

      {/* Formatting Options */}
      <FormattingOptions
        options={state.formattingOptions}
        onChange={handleFormatOptionsChange}
        disabled={state.isProcessing}
      />

      {/* Error Display */}
      {state.error && (
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: '#5a1d1d',
            borderBottom: '1px solid #3c3c3c',
            color: '#f48771',
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{state.error.message}</span>
          <button
            onClick={() => setState((prev) => ({ ...prev, error: null }))}
            style={{
              background: 'none',
              border: 'none',
              color: '#f48771',
              cursor: 'pointer',
              fontSize: '16px',
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Main Editor with Variable Suggestions Sidebar */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <TransformationPanel
            ref={transformationPanelRef}
            inputCode={state.inputCode}
            outputCode={state.outputCode}
            onInputChange={handleInputChange}
            onOutputChange={handleOutputChange}
            isProcessing={state.isProcessing}
            onClear={handleClear}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={handleUndo}
            onRedo={handleRedo}
          />
        </div>
        {state.outputCode && (
          <VariableSuggestions
            suggestions={state.variableSuggestions}
            onApplyRename={handleApplyRename}
            onApplyAll={handleApplyAllRenames}
            onRevealVariable={handleRevealVariable}
            disabled={state.isProcessing}
          />
        )}
      </div>

      {/* Toolbar */}
      <div
        style={{
          padding: '12px 24px',
          backgroundColor: '#252526',
          borderTop: '1px solid #3c3c3c',
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
        }}
      >
        <label
          htmlFor="file-upload"
          style={{
            padding: '8px 16px',
            fontSize: '13px',
            backgroundColor: '#007acc',
            border: 'none',
            borderRadius: '2px',
            color: '#fff',
            cursor: 'pointer',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#005a9e'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#007acc'
          }}
        >
          Upload File
        </label>
        <input
          id="file-upload"
          type="file"
          accept=".js,.mjs,.cjs,.ts,.jsx,.tsx"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) {
              handleFileUpload(file)
            }
            // Reset input
            e.target.value = ''
          }}
        />

        <button
          onClick={handleDownload}
          disabled={!state.outputCode}
          style={{
            padding: '8px 16px',
            fontSize: '13px',
            backgroundColor: state.outputCode ? '#007acc' : '#3c3c3c',
            border: 'none',
            borderRadius: '2px',
            color: '#fff',
            cursor: state.outputCode ? 'pointer' : 'not-allowed',
            opacity: state.outputCode ? 1 : 0.5,
          }}
          onMouseEnter={(e) => {
            if (state.outputCode) {
              e.currentTarget.style.backgroundColor = '#005a9e'
            }
          }}
          onMouseLeave={(e) => {
            if (state.outputCode) {
              e.currentTarget.style.backgroundColor = '#007acc'
            }
          }}
        >
          Download
        </button>

        <button
          onClick={handleCopy}
          disabled={!state.outputCode}
          style={{
            padding: '8px 16px',
            fontSize: '13px',
            backgroundColor: state.outputCode ? '#007acc' : '#3c3c3c',
            border: 'none',
            borderRadius: '2px',
            color: '#fff',
            cursor: state.outputCode ? 'pointer' : 'not-allowed',
            opacity: state.outputCode ? 1 : 0.5,
          }}
          onMouseEnter={(e) => {
            if (state.outputCode) {
              e.currentTarget.style.backgroundColor = '#005a9e'
            }
          }}
          onMouseLeave={(e) => {
            if (state.outputCode) {
              e.currentTarget.style.backgroundColor = '#007acc'
            }
          }}
        >
          Copy
        </button>

        <div style={{ flex: 1 }} />

        {state.fileName && (
          <span style={{ fontSize: '12px', color: '#888' }}>{state.fileName}</span>
        )}
      </div>
    </div>
  )
}

export default App
