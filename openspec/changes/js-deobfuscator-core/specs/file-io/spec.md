# File I/O Specification

## ADDED Requirements

### Requirement: Single file upload
The system SHALL allow users to upload a single JavaScript file for processing.

#### Scenario: Upload via file picker
- **WHEN** user clicks "Upload File" button and selects a .js file
- **THEN** file contents are loaded into the input panel
- **AND** file name is displayed in the UI

#### Scenario: Drag and drop file
- **WHEN** user drags a .js file and drops it onto the input panel
- **THEN** file contents are loaded into the input panel
- **AND** visual feedback indicates successful drop

#### Scenario: Reject non-JS files
- **WHEN** user attempts to upload a non-JavaScript file (e.g., .png, .pdf)
- **THEN** system rejects the file
- **AND** displays error message indicating supported file types

### Requirement: Support multiple file formats
The system SHALL support common JavaScript file formats.

#### Scenario: Load .js file
- **WHEN** user uploads a file with .js extension
- **THEN** system parses and displays the code

#### Scenario: Load .mjs file (ES Module)
- **WHEN** user uploads a file with .mjs extension
- **THEN** system correctly handles ES module syntax

#### Scenario: Load .cjs file (CommonJS)
- **WHEN** user uploads a file with .cjs extension
- **THEN** system correctly handles CommonJS syntax

#### Scenario: Load .ts file (TypeScript)
- **WHEN** user uploads a file with .ts extension
- **THEN** system parses TypeScript syntax including type annotations

### Requirement: Code export/download
The system SHALL allow users to download the formatted output code.

#### Scenario: Download formatted code
- **WHEN** user clicks "Download" button
- **THEN** browser downloads the output code as a .js file
- **AND** file name is based on original input with "-formatted" suffix

#### Scenario: Download with custom name
- **WHEN** user specifies a custom file name before downloading
- **THEN** downloaded file uses the specified name

#### Scenario: Copy to clipboard
- **WHEN** user clicks "Copy to Clipboard" button
- **THEN** formatted code is copied to system clipboard
- **AND** success message is displayed briefly

### Requirement: File size validation
The system SHALL validate file sizes before processing to prevent browser performance issues.

#### Scenario: Accept files within limit
- **WHEN** user uploads a file smaller than 5MB
- **THEN** file is accepted for processing

#### Scenario: Warn on large files
- **WHEN** user uploads a file between 5MB and 10MB
- **THEN** system displays warning about potential performance impact
- **AND** user can choose to continue or cancel

#### Scenario: Reject oversized files
- **WHEN** user attempts to upload a file larger than 10MB
- **THEN** system rejects the file
- **AND** displays error message suggesting to split the file

### Requirement: File encoding support
The system SHALL correctly handle different text encodings.

#### Scenario: Handle UTF-8 encoding
- **WHEN** uploaded file is UTF-8 encoded
- **THEN** system correctly reads all characters including Unicode

#### Scenario: Handle ASCII encoding
- **WHEN** uploaded file is ASCII encoded
- **THEN** system correctly reads the file

#### Scenario: Detect encoding automatically
- **WHEN** file encoding is not specified
- **THEN** system attempts to detect encoding (defaulting to UTF-8)

### Requirement: Preserve file metadata
The system SHALL preserve relevant file metadata during export.

#### Scenario: Include source map reference
- **WHEN** input file contains a source map reference comment
- **THEN** system preserves the comment in output (unless fully restructured)

#### Scenario: Export with BOM if present
- **WHEN** input file contains byte-order mark (BOM)
- **THEN** exported file includes BOM for compatibility
