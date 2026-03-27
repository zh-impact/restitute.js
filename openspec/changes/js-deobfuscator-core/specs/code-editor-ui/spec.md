# Code Editor UI Specification

## ADDED Requirements

### Requirement: Dual-panel editor layout
The system SHALL provide a dual-panel interface with input and output code editors side by side.

#### Scenario: Display input and output panels
- **WHEN** user opens the application
- **THEN** left panel shows input code editor
- **AND** right panel shows formatted output code

#### Scenario: Responsive layout
- **WHEN** user resizes the browser window
- **THEN** panels adjust proportionally
- **AND** minimum width is maintained for readability

#### Scenario: Adjust panel split
- **WHEN** user drags the divider between panels
- **THEN** panels resize smoothly
- **AND** new split ratio is maintained during session

### Requirement: Input panel features
The input panel SHALL support code input with syntax highlighting and editing capabilities.

#### Scenario: Paste code into input
- **WHEN** user pastes JavaScript code into input panel
- **THEN** code is displayed with syntax highlighting
- **AND** line numbers are shown

#### Scenario: Edit input code
- **WHEN** user types or edits code in input panel
- **THEN** editor provides syntax highlighting
- **AND** editor supports auto-indentation

#### Scenario: Clear input panel
- **WHEN** user clicks "Clear" button
- **THEN** input panel is emptied
- **AND** output panel is also cleared

### Requirement: Output panel features
The output panel SHALL display formatted code with read-only or editable options.

#### Scenario: Display formatted output
- **WHEN** formatting operation completes
- **THEN** output panel displays the formatted code
- **AND** code is syntax-highlighted

#### Scenario: Read-only mode default
- **WHEN** output is first displayed
- **THEN** output panel is in read-only mode
- **AND** user cannot accidentally modify output

#### Scenario: Enable output editing
- **WHEN** user enables "Edit Output" mode
- **THEN** output panel becomes editable
- **AND** user can make manual adjustments

### Requirement: Real-time preview
The system SHALL update output panel when formatting options change.

#### Scenario: Update on option change
- **WHEN** user changes a formatting option (e.g., indentation size)
- **THEN** output panel updates automatically with new formatting
- **AND** update completes within 500ms

#### Scenario: Debounce rapid changes
- **WHEN** user makes multiple rapid changes to options
- **THEN** system debounces updates to avoid excessive re-rendering

### Requirement: Monaco Language Service integration
The system SHALL integrate Monaco's built-in language services for advanced editing features.

#### Scenario: Variable rename refactoring
- **WHEN** user invokes "Rename Symbol" command (F2)
- **THEN** Monaco prompts for new name
- **AND** all references are updated automatically

#### Scenario: Find references
- **WHEN** user selects a variable and invokes "Find References"
- **THEN** editor highlights all references
- **AND** shows reference count

#### Scenario: Go to definition
- **WHEN** user right-clicks a variable and selects "Go to Definition"
- **THEN** editor navigates to the variable declaration

### Requirement: Syntax highlighting and diagnostics
The system SHALL provide syntax highlighting and real-time error checking.

#### Scenario: JavaScript syntax highlighting
- **WHEN** code is displayed in either panel
- **THEN** JavaScript keywords, strings, comments are colored
- **AND** highlighting uses Monaco's JavaScript theme

#### Scenario: Real-time error diagnostics
- **WHEN** input code contains syntax errors
- **THEN** red underline appears under error location
- **AND** hover tooltip explains the error

### Requirement: Code navigation features
The system SHALL support code navigation for large files.

#### Scenario: Display line numbers
- **WHEN** code is displayed in either panel
- **THEN** line numbers are shown in the gutter

#### Scenario: Code folding
- **WHEN** code contains functions, objects, or blocks
- **THEN** user can collapse and expand these regions
- **AND** folding state is maintained during editing

#### Scenario: Jump to line
- **WHEN** user uses "Go to Line" command (Ctrl+G)
- **THEN** editor prompts for line number
- **AND** cursor moves to specified line

### Requirement: VS Code-style keyboard shortcuts
The system SHALL support common keyboard shortcuts familiar to VS Code users.

#### Scenario: Multi-cursor editing
- **WHEN** user holds Alt and clicks multiple locations
- **THEN** editor creates cursors at each location
- **AND** typing affects all cursor positions simultaneously

#### Scenario: Command palette
- **WHEN** user presses Ctrl+Shift+P
- **THEN** command palette appears with available commands

#### Scenario: Save keyboard shortcut
- **WHEN** user presses Ctrl+S
- **THEN** system triggers download/save action for output code
