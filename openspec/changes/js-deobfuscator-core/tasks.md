# Implementation Tasks: JS Deobfuscator Core

## 1. Project Setup and Dependencies

- [x] 1.1 Install Babel packages (@babel/parser, @babel/traverse, @babel/generator, @babel/types)
- [x] 1.2 Install Monaco Editor packages (@monaco-editor/react, monaco-editor)
- [x] 1.3 Create TypeScript type definitions for AST operations (src/types/ast.ts)
- [x] 1.4 Set up module directory structure (src/core/, src/components/, src/utils/)
- [x] 1.5 Create utility functions for AST helpers (src/utils/ast-helpers.ts)

## 2. Code Parsing Module

- [x] 2.1 Implement parser wrapper (src/core/parser.ts)
- [x] 2.2 Add support for JavaScript (ES5-ES2024+) parsing
- [x] 2.3 Add TypeScript parsing support with plugin configuration
- [x] 2.4 Add JSX parsing support
- [x] 2.5 Implement syntax error handling with line/column detection
- [x] 2.6 Add support for CommonJS and ES Module formats
- [ ] 2.7 Write unit tests for parser with minified code samples

## 3. Code Formatting Module

- [x] 3.1 Implement formatter using Babel generator (src/core/formatter.ts)
- [x] 3.2 Add configurable indentation options (2/4 spaces, tabs)
- [x] 3.3 Implement maximum line length formatting
- [x] 3.4 Add configurable semicolon insertion option
- [x] 3.5 Implement complex expression simplification
  - [ ] 3.5.1 Convert boolean shortcuts (!0 → true, !1 → false)
  - [ ] 3.5.2 Flatten nested ternary operators with proper parentheses
  - [ ] 3.5.3 Expand shorthand assignments where appropriate
- [ ] 3.6 Add performance optimization (format 1000 lines < 2 seconds)
- [ ] 3.7 Write unit tests for formatter with various code patterns

## 4. Variable Renaming Module

- [x] 4.1 Implement scope analysis using Babel traverse (src/core/renamer.ts)
- [x] 4.2 Create function-level scope detection (var)
- [x] 4.3 Create block-level scope detection (let/const)
- [x] 4.4 Implement variable reference tracking and counting
- [x] 4.5 Add auto-inference pattern matching
  - [x] 4.5.1 Detect and name loop variables (for/while → index, i, item)
  - [x] 4.5.2 Detect and name callback parameters (error, data, result)
  - [x] 4.5.3 Detect boolean variables (is/has/should prefixes)
  - [x] 4.5.4 Detect array/collection variables (plural names)
- [x] 4.6 Implement naming conflict detection and resolution
- [x] 4.7 Add special variable preservation (globals, imports)
- [x] 4.8 Create suggestion map data structure for UI integration
- [ ] 4.9 Write unit tests for renamer with scope edge cases

## 5. Monaco Editor Integration

- [x] 5.1 Create CodeEditor React component wrapper (src/components/CodeEditor.tsx)
- [x] 5.2 Implement lazy loading for Monaco Editor
- [x] 5.3 Configure JavaScript language service with syntax highlighting
- [x] 5.4 Add TypeScript support to Monaco configuration
- [x] 5.5 Enable built-in refactoring commands (F2 rename, find references, go to definition)
- [x] 5.6 Configure error diagnostics with red underlines and hover tooltips
- [x] 5.7 Set up keyboard shortcuts (multi-cursor, command palette, save)
- [x] 5.8 Add code folding and line numbers
- [ ] 5.9 Test Monaco mounting performance (< 1 second)

## 6. Dual-Panel UI Layout

- [x] 6.1 Create TransformationPanel component with dual-pane layout (src/components/TransformationPanel.tsx)
- [x] 6.2 Implement input panel (left) with paste and edit support
- [x] 6.3 Implement output panel (right) with read-only/editable toggle
- [x] 6.4 Add responsive panel resizing with drag handle
- [x] 6.5 Implement "Clear" button for both panels
- [x] 6.6 Add loading states and progress indicators
- [x] 6.7 Style layout with CSS for professional appearance

## 7. Formatting Options UI

- [x] 7.1 Create FormattingOptions component (src/components/FormattingOptions.tsx)
- [x] 7.2 Add indent size selector (2 spaces, 4 spaces, tab)
- [x] 7.3 Add maximum line length input field
- [x] 7.4 Add semicolon insertion toggle
- [x] 7.5 Implement debounced format on option change (300ms)
- [x] 7.6 Persist formatting options to localStorage
- [x] 7.7 Add option to disable expression simplification

## 8. Variable Suggestions UI

- [x] 8.1 Create VariableSuggestions component (src/components/VariableSuggestions.tsx)
- [x] 8.2 Display suggested variable names in a sidebar or panel
- [x] 8.3 Show variable scope information and reference count
- [x] 8.4 Implement one-click apply for individual suggestions
- [x] 8.5 Add batch apply button for multiple suggestions
- [x] 8.6 Add confirmation dialog before applying renames
- [x] 8.7 Highlight affected variables in Monaco editor

## 9. File Upload/Download

- [x] 9.1 Implement file upload utility (src/utils/file-io.ts)
- [x] 9.2 Add file picker button for .js, .mjs, .cjs, .ts files
- [x] 9.3 Implement drag-and-drop file upload to input panel
- [x] 9.4 Add file validation (type checking, size limits)
- [x] 9.5 Implement file size warnings (5-10MB range)
- [x] 9.6 Add file rejection for oversized files (>10MB)
- [x] 9.7 Implement code download button with "-formatted" suffix
- [x] 9.8 Add custom filename option for downloads
- [x] 9.9 Implement copy to clipboard functionality
- [x] 9.10 Handle text encoding (UTF-8, ASCII, auto-detect)

## 10. State Management

- [x] 10.1 Create root App component with state structure
- [x] 10.2 Implement inputCode state with Monaco sync
- [x] 10.3 Implement outputCode state with format trigger
- [x] 10.4 Add formattingOptions state with persistence
- [x] 10.5 Implement variableSuggestions state (Map<oldName, newName>)
- [x] 10.6 Add fileName state for tracking uploads
- [x] 10.7 Create error state for user feedback
- [x] 10.8 Implement output history tracking (up to 50 items)
- [x] 10.9 Add undo/redo functionality for output changes
- [x] 10.10 Implement variable position reveal in output editor

## 11. Error Handling

- [ ] 11.1 Create custom error classes (ParseError, FileSizeError)
- [ ] 11.2 Implement Error Boundary component for React
- [ ] 11.3 Add Monaco error markers for syntax errors
- [ ] 11.4 Display user-friendly error messages
- [ ] 11.5 Implement error recovery (clear state, reset editor)
- [ ] 11.6 Add error logging for debugging

## 12. Performance Optimization

- [x] 12.1 Implement debouncing for format operations (300ms)
- [ ] 12.2 Add requestAnimationFrame breaks for large file parsing
- [ ] 12.3 Implement progress indicator for long operations
- [ ] 12.4 Optimize AST memory usage (release references after format)
- [ ] 12.5 Add Monaco model cleanup on unmount
- [ ] 12.6 Benchmark performance with 1000-line test file
- [ ] 12.7 Profile and optimize hot paths

## 13. Testing

- [ ] 13.1 Write unit tests for parser module (minified, obfuscated samples)
- [ ] 13.2 Write unit tests for formatter (expression simplification)
- [ ] 13.3 Write unit tests for renamer (scope analysis, pattern matching)
- [ ] 13.4 Write integration tests for file upload/download
- [ ] 13.5 Test with real obfuscated code samples
- [ ] 13.6 Performance test with 1000-line file (< 2 second target)
- [ ] 13.7 Cross-browser testing (Chrome, Firefox, Safari, Edge)

## 14. Accessibility

- [ ] 14.1 Add ARIA labels to all custom UI controls
- [ ] 14.2 Ensure keyboard navigation works for all features
- [ ] 14.3 Test with screen reader (NVDA/VoiceOver)
- [ ] 14.4 Verify sufficient color contrast in theme
- [ ] 14.5 Add focus indicators to all interactive elements
- [ ] 14.6 Test Monaco accessibility features

## 15. Documentation and Polish

- [ ] 15.1 Create README.md with setup instructions
- [ ] 15.2 Add example obfuscated code samples for testing
- [ ] 15.3 Write user guide for features (formatting, renaming, refactoring)
- [ ] 15.4 Add keyboard shortcuts reference
- [ ] 15.5 Implement dark/light theme toggle
- [ ] 15.6 Add "About" section with feature overview
- [ ] 15.7 Finalize responsive design for mobile/tablet
- [x] 15.8 Code cleanup and TypeScript type coverage
- [ ] 15.9 Prepare for production build optimization

## 16. Deployment Preparation

- [ ] 16.1 Configure Vite production build settings
- [ ] 16.2 Set up Monaco Editor CDN loading for production
- [ ] 16.3 Verify bundle size and code splitting
- [ ] 16.4 Test production build locally
- [ ] 16.5 Deploy to staging environment
- [ ] 16.6 Final testing on deployed version
- [ ] 16.7 Prepare GitHub release with changelog
