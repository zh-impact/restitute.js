// @ts-nocheck
/**
 * CodeEditor Component - Monaco Editor wrapper
 * Provides syntax highlighting, code editing, and refactoring support
 */

import { useState, useCallback, useRef, useEffect, forwardRef, useImperativeHandle } from 'react'
import type { OnMount, OnChange } from '@monaco-editor/react'
import Editor from '@monaco-editor/react'
import * as monaco from 'monaco-editor'

export interface CodeEditorRef {
  /**
   * Reveal and highlight a position in the editor
   */
  revealPosition: (line: number, column: number) => void
}

interface CodeEditorProps {
  value: string
  onChange?: (value: string) => void
  language?: 'javascript' | 'typescript' | 'jsx' | 'tsx'
  readOnly?: boolean
  minimap?: boolean
  lineNumbers?: 'on' | 'off' | 'relative'
  fontSize?: number
  theme?: 'vs-dark' | 'light' | 'vs'
  height?: string | number
  width?: string | number
  onMount?: (editor: monaco.editor.IStandaloneCodeEditor, monacoApi: typeof monaco) => void
}

/**
 * CodeEditor component with Monaco Editor integration
 * Supports lazy loading and built-in refactoring commands
 */
export const CodeEditor = forwardRef<CodeEditorRef, CodeEditorProps>(function CodeEditor(
  {
    value,
    onChange,
    language = 'javascript',
    readOnly = false,
    minimap = true,
    lineNumbers = 'on',
    fontSize = 14,
    theme = 'vs-dark',
    height = '100%',
    width = '100%',
    onMount,
  },
  ref
) {
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const decorationsRef = useRef<string[]>([])

  // Expose revealPosition method via ref
  useImperativeHandle(ref, () => ({
    revealPosition: (line: number, column: number) => {
      if (!editor) return

      // Reveal the line in center
      editor.revealLineInCenter(line)

      // Set cursor position
      editor.setPosition({ lineNumber: line, column })

      // Focus the editor
      editor.focus()

      // Add highlight decoration
      const newDecorations = [
        {
          range: new monaco.Range(line, 1, line, 1),
          options: {
            isWholeLine: true,
            className: 'highlighted-line',
            glyphMarginClassName: 'highlighted-line-glyph',
          },
        },
      ]

      // Update decorations (replace old ones)
      decorationsRef.current = editor.deltaDecorations(decorationsRef.current, newDecorations)

      // Remove highlight after 2 seconds
      setTimeout(() => {
        if (editor) {
          decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [])
        }
      }, 2000)
    },
  }), [editor])

  /**
   * Handle editor mount
   */
  const handleEditorDidMount: OnMount = useCallback((
    editor: monaco.editor.IStandaloneCodeEditor,
    monacoApi: typeof monaco
  ) => {
    setEditor(editor)

    // Enable built-in refactoring commands
    editor.addAction({
      id: 'rename-symbol',
      label: 'Rename Symbol',
      keybindings: [monacoApi.KeyCode.F2],
      contextMenuGroupId: 'navigation',
      run: (ed) => {
        ed.trigger('keyboard', 'editor.action.rename', {})
      },
    })

    // Add find references action
    editor.addAction({
      id: 'find-references',
      label: 'Find References',
      keybindings: [
        monacoApi.KeyMod.Shift | monacoApi.KeyCode.F12,
      ],
      contextMenuGroupId: 'navigation',
      run: (ed) => {
        ed.trigger('keyboard', 'editor.action.goToReferences', {})
      },
    })

    // Add go to definition action
    editor.addAction({
      id: 'go-to-definition',
      label: 'Go to Definition',
      keybindings: [monacoApi.KeyCode.F12],
      contextMenuGroupId: 'navigation',
      run: (ed) => {
        ed.trigger('keyboard', 'editor.action.goToDeclaration', {})
      },
    })

    // Call custom onMount callback if provided
    if (onMount) {
      onMount(editor, monacoApi)
    }
  }, [onMount])

  /**
   * Handle code changes
   */
  const handleEditorChange: OnChange = useCallback((value) => {
    if (onChange && value !== undefined) {
      onChange(value)
    }
  }, [onChange])

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (editor) {
        editor.dispose()
      }
    }
  }, [editor])

  return (
    <div ref={containerRef} style={{ height, width }}>
      <Editor
        height={height}
        width={width}
        value={value}
        language={language}
        theme={theme}
        options={{
          readOnly,
          minimap: { enabled: minimap },
          lineNumbers,
          fontSize,
          fontFamily: 'JetBrains Mono, Fira Code, Consolas, Monaco, monospace',
          automaticLayout: true,
          codeLens: false,
          contextmenu: true,
          folding: true,
          foldingStrategy: 'auto',
          foldingHighlight: true,
          showFoldingControls: 'always',
          formatOnPaste: true,
          formatOnType: true,
          autoIndent: 'full',
          suggest: {
            showKeywords: true,
            showSnippets: true,
          },
          bracketPairColorization: {
            enabled: true,
          },
          guides: {
            bracketPairs: true,
            indentation: true,
          },
          // Enable built-in refactoring
          renameOnType: true,
          // Error diagnostics
          acceptSuggestionOnCommitCharacter: true,
          acceptSuggestionOnEnter: 'on',
          tabCompletion: 'on',
          wordWrap: 'on',
          // Performance
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          renderLineHighlight: 'all',
          renderWhitespace: 'selection',
        }}
        onMount={handleEditorDidMount}
        onChange={handleEditorChange}
        loading={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: '#888',
            }}
          >
            Loading editor...
          </div>
        }
      />
    </div>
  )
})

/**
 * Lazy-loaded CodeEditor component
 * Loads Monaco Editor only when needed
 */
export const LazyCodeEditor = forwardRef<CodeEditorRef, CodeEditorProps>(function LazyCodeEditor(
  props,
  ref
) {
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    // Small delay to allow UI to render first
    const timer = setTimeout(() => setIsLoaded(true), 0)
    return () => clearTimeout(timer)
  }, [])

  if (!isLoaded) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: props.height || '100%',
          width: props.width || '100%',
          backgroundColor: 'var(--vscode-editor-background)',
        }}
      >
        <div style={{ color: '#888' }}>Loading editor...</div>
      </div>
    )
  }

  return <CodeEditor {...props} ref={ref} />
})

export default CodeEditor
