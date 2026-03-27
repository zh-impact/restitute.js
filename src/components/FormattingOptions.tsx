/**
 * FormattingOptions Component - Configuration controls for code formatting
 * Provides settings for indentation, line length, semicolons, and simplification
 */

import { useEffect, useCallback } from 'react'
import type { FormatOptions } from '../types/ast'

interface FormattingOptionsProps {
  options: FormatOptions
  onChange: (options: FormatOptions) => void
  disabled?: boolean
}

const STORAGE_KEY = 'restitute-formatting-options'

/**
 * FormattingOptions component with persistent settings
 */
export function FormattingOptions({ options, onChange, disabled = false }: FormattingOptionsProps) {
  // Load options from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        onChange(parsed)
      } catch (e) {
        console.error('Failed to load formatting options:', e)
      }
    }
  }, [onChange])

  // Save options to localStorage when they change
  const handleChange = useCallback((newOptions: FormatOptions) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newOptions))
    onChange(newOptions)
  }, [onChange])

  const updateOption = <K extends keyof FormatOptions>(
    key: K,
    value: FormatOptions[K]
  ) => {
    handleChange({ ...options, [key]: value })
  }

  return (
    <div
      className="formatting-options"
      style={{
        padding: '16px',
        backgroundColor: '#252526',
        borderBottom: '1px solid #3c3c3c',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '24px',
          alignItems: 'center',
        }}
      >
        {/* Indentation Style */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '12px', color: '#ccc', fontWeight: 500 }}>
            Indentation
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => updateOption('indentStyle', 'space')}
              disabled={disabled}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: options.indentStyle === 'space' ? '#007acc' : '#3c3c3c',
                border: options.indentStyle === 'space' ? '1px solid #007acc' : '1px solid #555',
                borderRadius: '2px',
                color: options.indentStyle === 'space' ? '#fff' : '#ccc',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (!disabled && options.indentStyle !== 'space') {
                  e.currentTarget.style.backgroundColor = '#4c4c4c'
                }
              }}
              onMouseLeave={(e) => {
                if (options.indentStyle !== 'space') {
                  e.currentTarget.style.backgroundColor = '#3c3c3c'
                }
              }}
            >
              Spaces
            </button>
            <button
              onClick={() => updateOption('indentStyle', 'tab')}
              disabled={disabled}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: options.indentStyle === 'tab' ? '#007acc' : '#3c3c3c',
                border: options.indentStyle === 'tab' ? '1px solid #007acc' : '1px solid #555',
                borderRadius: '2px',
                color: options.indentStyle === 'tab' ? '#fff' : '#ccc',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (!disabled && options.indentStyle !== 'tab') {
                  e.currentTarget.style.backgroundColor = '#4c4c4c'
                }
              }}
              onMouseLeave={(e) => {
                if (options.indentStyle !== 'tab') {
                  e.currentTarget.style.backgroundColor = '#3c3c3c'
                }
              }}
            >
              Tabs
            </button>
          </div>
        </div>

        {/* Indent Size */}
        {options.indentStyle === 'space' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '12px', color: '#ccc', fontWeight: 500 }}>
              Size
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => updateOption('indentSize', 2)}
                disabled={disabled}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  backgroundColor: options.indentSize === 2 ? '#007acc' : '#3c3c3c',
                  border: options.indentSize === 2 ? '1px solid #007acc' : '1px solid #555',
                  borderRadius: '2px',
                  color: options.indentSize === 2 ? '#fff' : '#ccc',
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  opacity: disabled ? 0.5 : 1,
                }}
                onMouseEnter={(e) => {
                  if (!disabled && options.indentSize !== 2) {
                    e.currentTarget.style.backgroundColor = '#4c4c4c'
                  }
                }}
                onMouseLeave={(e) => {
                  if (options.indentSize !== 2) {
                    e.currentTarget.style.backgroundColor = '#3c3c3c'
                  }
                }}
              >
                2
              </button>
              <button
                onClick={() => updateOption('indentSize', 4)}
                disabled={disabled}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  backgroundColor: options.indentSize === 4 ? '#007acc' : '#3c3c3c',
                  border: options.indentSize === 4 ? '1px solid #007acc' : '1px solid #555',
                  borderRadius: '2px',
                  color: options.indentSize === 4 ? '#fff' : '#ccc',
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  opacity: disabled ? 0.5 : 1,
                }}
                onMouseEnter={(e) => {
                  if (!disabled && options.indentSize !== 4) {
                    e.currentTarget.style.backgroundColor = '#4c4c4c'
                  }
                }}
                onMouseLeave={(e) => {
                  if (options.indentSize !== 4) {
                    e.currentTarget.style.backgroundColor = '#3c3c3c'
                  }
                }}
              >
                4
              </button>
            </div>
          </div>
        )}

        {/* Semicolons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '12px', color: '#ccc', fontWeight: 500 }}>
            Semicolons
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => updateOption('semicolons', true)}
              disabled={disabled}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: options.semicolons === true ? '#007acc' : '#3c3c3c',
                border: options.semicolons === true ? '1px solid #007acc' : '1px solid #555',
                borderRadius: '2px',
                color: options.semicolons === true ? '#fff' : '#ccc',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (!disabled && options.semicolons !== true) {
                  e.currentTarget.style.backgroundColor = '#4c4c4c'
                }
              }}
              onMouseLeave={(e) => {
                if (options.semicolons !== true) {
                  e.currentTarget.style.backgroundColor = '#3c3c3c'
                }
              }}
            >
              On
            </button>
            <button
              onClick={() => updateOption('semicolons', false)}
              disabled={disabled}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: options.semicolons === false ? '#007acc' : '#3c3c3c',
                border: options.semicolons === false ? '1px solid #007acc' : '1px solid #555',
                borderRadius: '2px',
                color: options.semicolons === false ? '#fff' : '#ccc',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (!disabled && options.semicolons !== false) {
                  e.currentTarget.style.backgroundColor = '#4c4c4c'
                }
              }}
              onMouseLeave={(e) => {
                if (options.semicolons !== false) {
                  e.currentTarget.style.backgroundColor = '#3c3c3c'
                }
              }}
            >
              Off
            </button>
          </div>
        </div>

        {/* Simplify Expressions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '12px', color: '#ccc', fontWeight: 500 }}>
            Simplify
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => updateOption('simplifyExpressions', true)}
              disabled={disabled}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: options.simplifyExpressions === true ? '#007acc' : '#3c3c3c',
                border: options.simplifyExpressions === true ? '1px solid #007acc' : '1px solid #555',
                borderRadius: '2px',
                color: options.simplifyExpressions === true ? '#fff' : '#ccc',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (!disabled && options.simplifyExpressions !== true) {
                  e.currentTarget.style.backgroundColor = '#4c4c4c'
                }
              }}
              onMouseLeave={(e) => {
                if (options.simplifyExpressions !== true) {
                  e.currentTarget.style.backgroundColor = '#3c3c3c'
                }
              }}
            >
              On
            </button>
            <button
              onClick={() => updateOption('simplifyExpressions', false)}
              disabled={disabled}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: options.simplifyExpressions === false ? '#007acc' : '#3c3c3c',
                border: options.simplifyExpressions === false ? '1px solid #007acc' : '1px solid #555',
                borderRadius: '2px',
                color: options.simplifyExpressions === false ? '#fff' : '#ccc',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (!disabled && options.simplifyExpressions !== false) {
                  e.currentTarget.style.backgroundColor = '#4c4c4c'
                }
              }}
              onMouseLeave={(e) => {
                if (options.simplifyExpressions !== false) {
                  e.currentTarget.style.backgroundColor = '#3c3c3c'
                }
              }}
            >
              Off
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FormattingOptions
