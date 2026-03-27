/**
 * VariableSuggestions Component - Displays variable renaming suggestions
 * Shows suggested names with scope info and allows one-click apply
 */

import { useState, useMemo, useCallback } from 'react'
import type { VariableSuggestions as VariableSuggestionsMap, VariableInfo, PositionInfo } from '../types/ast'

interface VariableSuggestionsProps {
  suggestions: VariableSuggestionsMap
  onApplyRename: (originalName: string, newName: string) => void
  onApplyAll: (renames: Array<{ originalName: string; newName: string }>) => void
  onRevealVariable?: (position: PositionInfo) => void
  disabled?: boolean
}

/**
 * VariableSuggestions component with sidebar panel
 */
export function VariableSuggestions({
  suggestions,
  onApplyRename,
  onApplyAll,
  onRevealVariable,
  disabled = false,
}: VariableSuggestionsProps) {
  const [selectedNames, setSelectedNames] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [pendingRenames, setPendingRenames] = useState<Array<{ originalName: string; newName: string }>>([])

  // Convert map to array for rendering
  const suggestionList = useMemo(() => {
    return Array.from(suggestions.values())
  }, [suggestions])

  // Filter suggestions
  const filteredSuggestions = useMemo(() => {
    if (!filter) return suggestionList
    const lowerFilter = filter.toLowerCase()
    return suggestionList.filter(
      (info) =>
        info.originalName.toLowerCase().includes(lowerFilter) ||
        info.suggestedName.toLowerCase().includes(lowerFilter),
    )
  }, [suggestionList, filter])

  // Toggle selection
  const toggleSelection = useCallback((originalName: string) => {
    setSelectedNames((prev) => {
      const next = new Set(prev)
      if (next.has(originalName)) {
        next.delete(originalName)
      } else {
        next.add(originalName)
      }
      return next
    })
  }, [])

  // Select all filtered
  const selectAll = useCallback(() => {
    setSelectedNames(new Set(filteredSuggestions.map((info) => info.originalName)))
  }, [filteredSuggestions])

  // Clear selection
  const clearSelection = useCallback(() => {
    setSelectedNames(new Set())
  }, [])

  // Apply selected renames
  const applySelected = useCallback(() => {
    const renames = Array.from(selectedNames)
      .map((name) => suggestions.get(name))
      .filter((info): info is VariableInfo => info !== undefined)
      .map((info) => ({
        originalName: info.originalName,
        newName: info.suggestedName,
      }))

    if (renames.length > 0) {
      setPendingRenames(renames)
      setShowConfirm(true)
    }
  }, [selectedNames, suggestions])

  // Confirm batch apply
  const confirmApply = useCallback(() => {
    onApplyAll(pendingRenames)
    setShowConfirm(false)
    setPendingRenames([])
    setSelectedNames(new Set())
  }, [onApplyAll, pendingRenames])

  // Cancel batch apply
  const cancelApply = useCallback(() => {
    setShowConfirm(false)
    setPendingRenames([])
  }, [])

  // Get type badge color
  const getTypeColor = (type: string): string => {
    switch (type) {
      case 'loop_index':
        return '#4ec9b0'
      case 'loop_item':
        return '#ce9178'
      case 'boolean':
        return '#569cd6'
      case 'array':
        return '#dcdcaa'
      case 'error':
        return '#f14c4c'
      case 'data':
        return '#6a9955'
      default:
        return '#808080'
    }
  }

  if (suggestionList.length === 0) {
    return (
      <div
        style={{
          width: '280px',
          backgroundColor: '#252526',
          borderLeft: '1px solid #3c3c3c',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid #3c3c3c',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 500 }}>Variables</h3>
          <span
            style={{
              fontSize: '12px',
              color: '#888',
              backgroundColor: '#3c3c3c',
              padding: '2px 6px',
              borderRadius: '10px',
            }}
          >
            0
          </span>
        </div>

        {/* Empty State */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: '32px',
              marginBottom: '12px',
              opacity: 0.5,
            }}
          >
            ✓
          </div>
          <p
            style={{
              margin: 0,
              fontSize: '13px',
              color: '#888',
            }}
          >
            All variables have meaningful names
          </p>
          <p
            style={{
              margin: '8px 0 0 0',
              fontSize: '11px',
              color: '#666',
            }}
          >
            No rename suggestions available
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        width: '280px',
        backgroundColor: '#252526',
        borderLeft: '1px solid #3c3c3c',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid #3c3c3c',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 500 }}>Variables</h3>
        <span
          style={{
            fontSize: '12px',
            color: '#888',
            backgroundColor: '#3c3c3c',
            padding: '2px 6px',
            borderRadius: '10px',
          }}
        >
          {suggestionList.length}
        </span>
      </div>

      {/* Filter */}
      <div style={{ padding: '8px 16px', borderBottom: '1px solid #3c3c3c' }}>
        <input
          type="text"
          placeholder="Filter variables..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{
            width: '100%',
            padding: '6px 10px',
            fontSize: '12px',
            backgroundColor: '#3c3c3c',
            border: '1px solid #555',
            borderRadius: '2px',
            color: '#ccc',
            outline: 'none',
          }}
        />
      </div>

      {/* Actions */}
      <div
        style={{
          padding: '8px 16px',
          borderBottom: '1px solid #3c3c3c',
          display: 'flex',
          gap: '8px',
        }}
      >
        <button
          onClick={selectAll}
          disabled={disabled}
          style={{
            flex: 1,
            padding: '4px 8px',
            fontSize: '11px',
            backgroundColor: '#3c3c3c',
            border: '1px solid #555',
            borderRadius: '2px',
            color: '#ccc',
            cursor: disabled ? 'not-allowed' : 'pointer',
          }}
        >
          Select All
        </button>
        <button
          onClick={clearSelection}
          disabled={disabled || selectedNames.size === 0}
          style={{
            flex: 1,
            padding: '4px 8px',
            fontSize: '11px',
            backgroundColor: '#3c3c3c',
            border: '1px solid #555',
            borderRadius: '2px',
            color: '#ccc',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled || selectedNames.size === 0 ? 0.5 : 1,
          }}
        >
          Clear
        </button>
      </div>

      {/* Variable List */}
      <div style={{ flex: 1, overflow: 'auto', padding: '8px 0' }}>
        {filteredSuggestions.map((info) => (
          <div
            key={info.originalName}
            style={{
              padding: '8px 16px',
              backgroundColor: selectedNames.has(info.originalName) ? '#094771' : 'transparent',
              borderBottom: '1px solid #2d2d2d',
              cursor: 'pointer',
            }}
            onClick={() => toggleSelection(info.originalName)}
          >
            {/* Variable names */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '4px',
              }}
            >
              {/* Checkbox */}
              <input
                type="checkbox"
                checked={selectedNames.has(info.originalName)}
                onChange={() => toggleSelection(info.originalName)}
                onClick={(e) => e.stopPropagation()}
                style={{ cursor: 'pointer' }}
              />

              {/* Original name - clickable to reveal position */}
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  if (onRevealVariable && info.declarationPosition) {
                    onRevealVariable(info.declarationPosition)
                  }
                }}
                style={{
                  fontSize: '13px',
                  color: '#d4d4d4',
                  textDecoration: 'line-through',
                  opacity: 0.6,
                  cursor: onRevealVariable && info.declarationPosition ? 'pointer' : 'default',
                }}
                title={info.declarationPosition ? `Click to reveal at line ${info.declarationPosition.line}` : undefined}
              >
                {info.originalName}
              </span>

              {/* Arrow */}
              <span style={{ color: '#555', fontSize: '12px' }}>→</span>

              {/* Suggested name */}
              <span
                style={{
                  fontSize: '13px',
                  color: '#4ec9b0',
                  fontWeight: 500,
                }}
              >
                {info.suggestedName}
              </span>
            </div>

            {/* Meta info */}
            <div
              style={{
                display: 'flex',
                gap: '8px',
                alignItems: 'center',
                marginLeft: '24px',
                fontSize: '11px',
              }}
            >
              {/* Type badge */}
              <span
                style={{
                  color: getTypeColor(info.type),
                  backgroundColor: `${getTypeColor(info.type)}20`,
                  padding: '1px 6px',
                  borderRadius: '2px',
                }}
              >
                {info.type}
              </span>

              {/* Scope */}
              <span style={{ color: '#888' }}>{info.scopeName}</span>

              {/* Reference count */}
              <span style={{ color: '#888' }}>refs: {info.referenceCount}</span>
            </div>

            {/* Apply button */}
            {selectedNames.has(info.originalName) && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onApplyRename(info.originalName, info.suggestedName)
                }}
                disabled={disabled}
                style={{
                  marginTop: '6px',
                  marginLeft: '24px',
                  padding: '4px 12px',
                  fontSize: '11px',
                  backgroundColor: '#007acc',
                  border: 'none',
                  borderRadius: '2px',
                  color: '#fff',
                  cursor: disabled ? 'not-allowed' : 'pointer',
                }}
              >
                Apply
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Batch Apply Footer */}
      {selectedNames.size > 0 && (
        <div
          style={{
            padding: '12px 16px',
            borderTop: '1px solid #3c3c3c',
            backgroundColor: '#2d2d2d',
          }}
        >
          <button
            onClick={applySelected}
            disabled={disabled}
            style={{
              width: '100%',
              padding: '8px 16px',
              fontSize: '12px',
              backgroundColor: '#007acc',
              border: 'none',
              borderRadius: '2px',
              color: '#fff',
              cursor: disabled ? 'not-allowed' : 'pointer',
              fontWeight: 500,
            }}
          >
            Apply {selectedNames.size} Renames
          </button>
        </div>
      )}

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#252526',
              border: '1px solid #3c3c3c',
              borderRadius: '4px',
              padding: '20px',
              maxWidth: '300px',
            }}
          >
            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px' }}>Confirm Renames</h4>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#888' }}>
              Apply {pendingRenames.length} variable rename(s)?
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={cancelApply}
                style={{
                  padding: '6px 16px',
                  fontSize: '12px',
                  backgroundColor: '#3c3c3c',
                  border: '1px solid #555',
                  borderRadius: '2px',
                  color: '#ccc',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmApply}
                style={{
                  padding: '6px 16px',
                  fontSize: '12px',
                  backgroundColor: '#007acc',
                  border: 'none',
                  borderRadius: '2px',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default VariableSuggestions
