/**
 * TransformationPanel Component - Dual-pane code editor layout
 * Provides side-by-side input and output panels with resize functionality
 */

import { useState, useCallback, useRef, useEffect, forwardRef, useImperativeHandle } from 'react'
import { CodeEditor, type CodeEditorRef } from './CodeEditor'

export interface TransformationPanelRef {
  /**
   * Reveal a position in the output editor
   */
  revealInOutput: (line: number, column: number) => void
}

interface TransformationPanelProps {
  inputCode: string
  outputCode: string
  onInputChange?: (value: string) => void
  onOutputChange?: (value: string) => void
  isProcessing?: boolean
  readOnlyInput?: boolean
  readOnlyOutput?: boolean
  onClear?: () => void
  // Undo/Redo props
  canUndo?: boolean
  canRedo?: boolean
  onUndo?: () => void
  onRedo?: () => void
}

/**
 * TransformationPanel with resizable dual-pane layout
 */
export const TransformationPanel = forwardRef<TransformationPanelRef, TransformationPanelProps>(
  function TransformationPanel(
    {
      inputCode,
      outputCode,
      onInputChange,
      onOutputChange,
      isProcessing = false,
      readOnlyInput = false,
      readOnlyOutput = true,
      onClear,
      canUndo = false,
      canRedo = false,
      onUndo,
      onRedo,
    },
    ref
  ) {
    const [splitPosition, setSplitPosition] = useState(50)
    const [isDragging, setIsDragging] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)
    const outputEditorRef = useRef<CodeEditorRef>(null)

    // Expose revealInOutput method via ref
    useImperativeHandle(
      ref,
      () => ({
        revealInOutput: (line: number, column: number) => {
          outputEditorRef.current?.revealPosition(line, column)
        },
      }),
      []
    )

    /**
     * Handle drag start
     */
    const handleDragStart = useCallback(() => {
      setIsDragging(true)
    }, [])

    /**
     * Handle drag move
     */
    useEffect(() => {
      if (!isDragging || !containerRef.current) return

      const handleMouseMove = (e: MouseEvent) => {
        const container = containerRef.current
        if (!container) return

        const rect = container.getBoundingClientRect()
        const x = e.clientX - rect.left
        const percentage = (x / rect.width) * 100

        // Clamp between 20% and 80%
        const clamped = Math.max(20, Math.min(80, percentage))
        setSplitPosition(clamped)
      }

      const handleMouseUp = () => {
        setIsDragging(false)
      }

      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }, [isDragging])

    /**
     * Handle clear button click
     */
    const handleClear = useCallback(() => {
      if (onClear) {
        onClear()
      }
    }, [onClear])

    return (
      <div
        ref={containerRef}
        className="transformation-panel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          width: '100%',
          overflow: 'hidden',
          backgroundColor: '#1e1e1e',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 16px',
            borderBottom: '1px solid #3c3c3c',
            backgroundColor: '#252526',
          }}
        >
          <div style={{ display: 'flex', gap: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 500 }}>
              Code Transformation
            </h3>
            {isProcessing && (
              <span style={{ color: '#4ec9b0', fontSize: '12px' }}>Processing...</span>
            )}
          </div>
          <button
            onClick={handleClear}
            style={{
              padding: '4px 12px',
              fontSize: '12px',
              backgroundColor: '#3c3c3c',
              border: '1px solid #555',
              borderRadius: '2px',
              color: '#ccc',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#4c4c4c'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#3c3c3c'
            }}
          >
            Clear All
          </button>
        </div>

        {/* Panel Container */}
        <div
          style={{
            display: 'flex',
            flex: 1,
            overflow: 'hidden',
          }}
        >
          {/* Input Panel */}
          <div
            style={{
              flex: `${splitPosition}`,
              display: 'flex',
              flexDirection: 'column',
              minWidth: 0,
            }}
          >
            <div
              style={{
                padding: '8px 16px',
                backgroundColor: '#2d2d2d',
                borderBottom: '1px solid #3c3c3c',
                fontSize: '12px',
                fontWeight: 500,
                color: '#ccc',
              }}
            >
              Input
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <CodeEditor
                value={inputCode}
                onChange={onInputChange}
                language="javascript"
                readOnly={readOnlyInput}
                minimap={false}
              />
            </div>
          </div>

          {/* Resizer */}
          <div
            onMouseDown={handleDragStart}
            style={{
              width: '4px',
              backgroundColor: isDragging ? '#007acc' : '#3c3c3c',
              cursor: 'col-resize',
              transition: isDragging ? 'none' : 'background-color 0.15s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '2px',
                height: '32px',
                backgroundColor: '#666',
                borderRadius: '1px',
              }}
            />
          </div>

          {/* Output Panel */}
          <div
            style={{
              flex: `${100 - splitPosition}`,
              display: 'flex',
              flexDirection: 'column',
              minWidth: 0,
            }}
          >
            <div
              style={{
                padding: '8px 16px',
                backgroundColor: '#2d2d2d',
                borderBottom: '1px solid #3c3c3c',
                fontSize: '12px',
                fontWeight: 500,
                color: '#ccc',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>Output</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                {/* Undo Button */}
                <button
                  onClick={onUndo}
                  disabled={!canUndo}
                  title="Undo (Ctrl+Z)"
                  style={{
                    padding: '2px 8px',
                    fontSize: '11px',
                    backgroundColor: canUndo ? '#3c3c3c' : '#2d2d2d',
                    border: '1px solid #555',
                    borderRadius: '2px',
                    color: canUndo ? '#ccc' : '#666',
                    cursor: canUndo ? 'pointer' : 'not-allowed',
                    opacity: canUndo ? 1 : 0.5,
                  }}
                >
                  ↶ Undo
                </button>
                {/* Redo Button */}
                <button
                  onClick={onRedo}
                  disabled={!canRedo}
                  title="Redo (Ctrl+Y)"
                  style={{
                    padding: '2px 8px',
                    fontSize: '11px',
                    backgroundColor: canRedo ? '#3c3c3c' : '#2d2d2d',
                    border: '1px solid #555',
                    borderRadius: '2px',
                    color: canRedo ? '#ccc' : '#666',
                    cursor: canRedo ? 'pointer' : 'not-allowed',
                    opacity: canRedo ? 1 : 0.5,
                  }}
                >
                  ↷ Redo
                </button>
              </div>
            </div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <CodeEditor
                ref={outputEditorRef}
                value={outputCode}
                onChange={onOutputChange}
                language="javascript"
                readOnly={readOnlyOutput}
                minimap={false}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }
)

export default TransformationPanel
