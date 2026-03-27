# Design: JS Deobfuscator Core

## Context

### Current State
The project is a fresh Vite + React + TypeScript application with default template code. There is no existing codebase to build upon or migrate from.

### Constraints
- **Browser-only**: All processing must run client-side without a backend
- **Performance target**: Format 1000 lines in < 2 seconds
- **File size limit**: Handle files up to 5MB efficiently
- **Monaco bundle size**: Accept ~2MB gzipped for Monaco Editor
- **No Web Workers (MVP)**: All AST processing on main thread

### Stakeholders
- **Primary**: Developers and security researchers analyzing obfuscated JavaScript
- **Secondary**: Students learning JavaScript through code analysis

## Goals / Non-Goals

**Goals:**
- Provide a dual-pane editor for viewing obfuscated and formatted code side-by-side
- Parse any JavaScript/TypeScript code (minified or obfuscated) into AST
- Format AST into readable, indented code with configurable options
- Analyze variable scopes and suggest semantic names based on usage patterns
- Support manual variable renaming with automatic reference updates
- Enable common VS Code-style refactoring operations via Monaco
- Handle single file upload/download (.js, .mjs, .cjs, .ts)

**Non-Goals:**
- Multi-file project analysis or webpack/vite bundle unpacking (Phase 2)
- Source map parsing and integration (Phase 2)
- Web Worker offloading for AST processing (Phase 2)
- Server-side code processing or cloud storage
- Advanced deobfuscation techniques (e.g., control flow flattening, string decoding)
- Real-time collaboration features

## Decisions

### 1. Monaco Editor for Code Editing

**Decision**: Use Monaco Editor (`@monaco-editor/react`) instead of CodeMirror 6

**Rationale**:
- **Built-in language services**: TypeScript/JavaScript Language Service provides refactoring (rename, find references, go to definition) out-of-the-box
- **Development time**: Saves weeks of implementing AST-based refactoring manually
- **User familiarity**: VS Code-style interaction reduces learning curve
- **Feature completeness**: IntelliSense, diagnostics, and command palette included

**Trade-off**: 2MB gzipped bundle size vs 200KB for CodeMirror
**Mitigation**: Lazy load Monaco on first editor mount, use dynamic imports

**Alternatives considered**:
- **CodeMirror 6**: Lighter but requires building custom refactoring logic using Babel traverse
- **Ace Editor**: Older ecosystem, less active maintenance
- **Textarea + Prism.js**: No refactoring support, insufficient for interactive editing

---

### 2. AST Processing Architecture

**Decision**: Use Babel ecosystem (`@babel/parser`, `@babel/traverse`, `@babel/generator`) for all AST operations

**Rationale**:
- **Comprehensive syntax support**: Handles ES5-ES2024+, TypeScript, JSX
- **Battle-tested**: Used by major tools (Babel, Prettier, ESLint)
- **Browser-compatible**: All packages work in browser environment
- **Mature API**: Well-documented traverse API for scope analysis

**Implementation approach**:
```typescript
// Parser: Code → AST
const ast = parser.parse(code, {
  sourceType: 'module',
  plugins: ['jsx', 'typescript']
});

// Traverse: Analyze/Transform AST
traverse(ast, {
  Identifier(path) {
    // Variable analysis and renaming logic
  }
});

// Generator: AST → Formatted Code
const output = generator(ast, {
  indent: '  ',
  compact: false
}).code;
```

**Alternatives considered**:
- **Esprima**: Good but TypeScript support requires separate plugin
- **Acorn**: Extensible but less feature-rich than Babel
- **Shift Parser**: Experimental, smaller ecosystem

---

### 3. Variable Renaming Strategy

**Decision**: Hybrid approach combining Babel scope analysis for auto-inference and Monaco's native rename for user interaction

**Two-phase approach**:

**Phase 1: Auto-inference (Babel-based)**
- Use `@babel/traverse` scope analysis to identify variable bindings
- Pattern matching to suggest names (e.g., `for` loop → `index`, `i`)
- Store suggestions in a map for UI display

**Phase 2: User-initiated rename (Monaco-based)**
- User invokes Monaco's "Rename Symbol" (F2)
- Monaco handles reference updates and UI interaction
- Babel not involved in user-driven renames

**Why hybrid?**
- Monaco's rename is production-ready with edge-case handling
- Babel excels at static analysis for pattern matching
- Avoids reimplementing complex rename logic in Babel

**Implementation sketch**:
```typescript
// Auto-inference phase
const suggestions = new Map<Binding, string>();

traverse(ast, {
  VariableDeclarator(path) {
    const binding = path.scope.getBinding(path.node.id.name);
    if (isLoopVariable(binding)) {
      suggestions.set(binding, 'index');
    }
  }
});

// User-driven rename handled by Monaco
// No Babel intervention needed
```

---

### 4. State Management

**Decision**: React built-in state (useState, useReducer) for MVP

**Rationale**:
- **Simple data flow**: Single direction (input → parser → formatter → output)
- **No async complexity**: All operations synchronous on main thread
- **No time-travel needed**: Don't need undo/redo history yet
- **Avoid premature abstraction**: Don't need Redux/Zustand for this scope

**State structure**:
```typescript
interface AppState {
  inputCode: string;
  outputCode: string;
  formattingOptions: {
    indentSize: 2 | 4;
    maxLineLength: number;
    semicolons: boolean;
  };
  variableSuggestions: Map<string, string>; // oldName → newName
  fileName: string | null;
}
```

**When to upgrade**: If state grows beyond 10 fields or we need:
- Undo/redo history
- Persistent settings across sessions
- Complex derived state

**Alternatives considered**:
- **Zustand**: Overkill for current scope
- **Redux**: Too boilerplate-heavy for simple state
- **React Context**: Useful for prop drilling, not global state

---

### 5. Module Structure

**Decision**: Feature-based organization under `src/`

```
src/
├── core/                    # AST processing logic
│   ├── parser.ts           # Wrapper around @babel/parser
│   ├── formatter.ts        # AST → code transformation
│   ├── renamer.ts          # Variable analysis and suggestions
│   └── ast-helpers.ts      # Utility functions for AST operations
├── components/              # React components
│   ├── CodeEditor.tsx      # Monaco editor wrapper
│   ├── TransformationPanel.tsx  # Dual-pane layout
│   ├── FormattingOptions.tsx    # Settings controls
│   └── VariableSuggestions.tsx  # Rename suggestions UI
├── utils/
│   ├── file-io.ts          # File upload/download logic
│   └── performance.ts      # Debouncing, progress tracking
├── types/                   # TypeScript definitions
│   └── ast.ts             # AST-related types
└── App.tsx                  # Root component
```

**Rationale**:
- **Clear separation**: Core logic separated from UI
- **Testability**: Pure functions in `core/` easy to unit test
- **Scalability**: Easy to add new features under `components/`

---

### 6. Error Handling Strategy

**Decision**: Centralized error boundary + specific error types

**Implementation**:
```typescript
// Custom error types
class ParseError extends Error {
  constructor(message: string, public line: number, public column: number) {
    super(message);
  }
}

class FileSizeError extends Error {
  constructor(public fileSize: number, public maxSize: number) {
    super(`File size ${fileSize}MB exceeds limit of ${maxSize}MB`);
  }
}

// Error Boundary Component
class EditorErrorBoundary extends React.Component {
  componentDidCatch(error: Error) {
    if (error instanceof ParseError) {
      // Show syntax error overlay in Monaco
      monaco.editor.setModelMarkers(model, 'javascript', [{
        message: error.message,
        startLineNumber: error.line,
        startColumn: error.column,
      }]);
    }
  }
}
```

**Why centralize?**
- Consistent error UI across the app
- Easier to add error tracking (Sentry) later
- Prevents cascading failures

---

## Risks / Trade-offs

### Risk 1: Main Thread Blocking

**Risk**: Large file parsing (>5MB) freezes UI

**Mitigation**:
- Parse in chunks with `requestAnimationFrame` breaks
- Show progress indicator during parsing
- Limit input to 10MB hard cap
- Phase 2: Move to Web Worker

---

### Risk 2: Monaco Bundle Size

**Risk**: 2MB initial load affects perceived performance

**Mitigation**:
- Dynamic import: `const Editor = await import('@monaco-editor/react')`
- Code splitting: Load Monaco only when user navigates to editor
- Consider CDN hosting for Monaco (unpkg/jsdelivr)

---

### Risk 3: Variable Name Conflicts

**Risk**: Auto-inferred names collide with existing names

**Mitigation**:
- Check `path.scope.hasBinding(name)` before suggesting
- Fallback to numbered suffix: `index2`, `item3`
- User must approve all auto-renames (no silent changes)

---

### Risk 4: Complex Expression Simplification

**Risk**: Over-aggressive simplification changes code behavior

**Mitigation**:
- Conservative rules: Only simplify provably-safe transformations
  - `!0` → `true` (safe)
  - `a && b || c` → don't touch (depends on precedence)
- Test suite with edge cases before implementing each rule
- Option to disable simplification entirely

---

### Trade-off: Privacy vs Analytics

**Decision**: No telemetry, analytics, or crash reporting

**Rationale**:
- Target users (security researchers) prioritize privacy
- Code processed may contain sensitive intellectual property
- "Local-only" is a key selling point

**Impact**:
- Can't track usage metrics or common errors
- Must rely on manual user feedback for improvements

---

## Migration Plan

### Phase 1: MVP (This Implementation)

**Week 1**: Core setup
- Install dependencies (Babel, Monaco)
- Set up module structure
- Implement parser wrapper

**Week 2**: Basic formatting
- Implement formatter with Babel generator
- Build dual-pane Monaco UI
- Add file upload/download

**Week 3**: Variable renaming
- Implement scope analysis and auto-inference
- Build variable suggestions UI
- Test with common obfuscation patterns

**Week 4**: Polish
- Error handling and validation
- Performance optimization
- Documentation and examples

---

### Phase 2: Advanced Features (Future)

- Web Worker offloading for large files
- Source map integration
- Multi-file project analysis
- Advanced deobfuscation (string decoding, control flow)

---

## Open Questions

1. **Format persistence**: Should formatting options persist in localStorage?
   - **Decision**: Yes, persist options but not code content (privacy)

2. **Monaco workers**: Monaco uses web workers for language services
   - **Question**: Will this conflict with our "no worker" MVP constraint?
   - **Answer**: No, Monaco's internal workers are separate from our AST processing

3. **Expression simplification rules**: Which rules are safe?
   - **Need**: Test suite with obfuscated code samples
   - **Decision**: Start conservative, add rules incrementally with tests

4. **Performance baseline**: What's acceptable for 1000 lines?
   - **Current target**: < 2 seconds
   - **Need**: Benchmark with real obfuscated code to validate

---

## Performance Considerations

### Optimization Targets

| Operation | Target | Strategy |
|-----------|--------|----------|
| Parse 1000 lines | < 500ms | Babel parser is fast, minimal overhead |
| Format 1000 lines | < 500ms | Use generator's compact: false option |
| Variable analysis | < 1000ms | Single-pass traversal with memoization |
| Monaco mount | < 1000ms | Lazy load, defer non-critical features |

### Debouncing Strategy

```typescript
// Debounce format on option change
const debouncedFormat = useMemo(
  () => debounce((code: string) => formatCode(code), 300),
  []
);
```

### Memory Management

- Release AST references after formatting: `ast = null`
- Clear Monaco models on unmount
- Avoid storing full AST in state (store formatted string only)

---

## Security Considerations

### Input Sanitization

**Risk**: Malformed input causes parser to hang or crash

**Mitigation**:
- Set Babel parser timeout using `AbortController` pattern
- Validate file size before parsing
- Error boundary prevents app-wide crashes

### XSS Prevention

**Risk**: Rendered code contains malicious scripts

**Mitigation**:
- Monaco editor renders as text, not HTML
- No `innerHTML` usage anywhere in app
- File download uses `blob:` URLs, not `javascript:`

---

## Accessibility

**Requirements** (from specs):
- Keyboard navigation for all features
- Screen reader support for Monaco (built-in)
- High contrast mode support
- Focus indicators in all interactive elements

**Implementation**:
- Use ARIA labels for custom controls
- Ensure Monaco theme has sufficient contrast
- Test with screen reader (NVDA/VoiceOver)
