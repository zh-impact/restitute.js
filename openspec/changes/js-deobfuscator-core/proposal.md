# Proposal: JS Deobfuscator Core

## Why

开发者和安全研究员经常需要分析和理解混淆或压缩后的 JavaScript 代码，但这些代码几乎无法直接阅读。现有的反混淆工具要么功能过于复杂，要么缺乏良好的 Web 界面。我们需要一个现代的、基于浏览器的工具来快速将混淆的 JS 代码转换为可读格式，使代码分析工作更高效。

## What Changes

构建一个基于浏览器的 JavaScript 反混淆和美化工具，提供以下核心功能：

- **代码解析器**：解析任意混淆/压缩的 JS 代码，生成抽象语法树（AST）
- **智能格式化**：自动美化代码结构，处理复杂的嵌套表达式
- **变量名还原**：基于作用域和引用分析推断语义化变量名，支持手动重命名
- **交互式编辑器**：双面板代码编辑器，支持实时代码转换预览
- **文件 I/O**：支持单文件上传、下载和代码导出

## Capabilities

### New Capabilities

- **`code-parsing`**: JavaScript 代码解析和 AST 生成功能
  - 使用 `@babel/parser` 解析各种 JS/TS 代码
  - 处理压缩代码（minified）和基础混淆代码
  - 错误处理和语法诊断

- **`code-formatting`**: 代码格式化和美化输出
  - 基于 AST 的智能缩进和换行
  - 复杂表达式拆解和简化
  - 可配置的格式化选项（缩进大小、单行长度等）

- **`variable-renaming`**: 变量名识别和重命名功能
  - 作用域分析：识别变量声明、引用和作用域边界
  - 自动推断：基于变量使用模式（如循环变量、回调参数等）生成语义化名称
  - 手动重命名：用户交互式重命名变量，自动更新所有引用
  - 批量操作：支持选择多个变量进行批量重命名

- **`code-editor-ui`**: 双面板代码编辑器界面
  - 输入面板：支持粘贴或加载混淆代码，语法高亮
  - 输出面板：显示格式化后的代码，只读或可编辑
  - 实时预览：修改格式化选项时即时更新输出
  - 内置重构支持：变量重命名、引用查找、转到定义（基于 Monaco Language Service）
  - 智能提示和错误诊断：实时语法检查和类型推断
  - 行号和代码折叠：便于导航大文件
  - VS Code 风格交互：多光标、快捷键、命令面板

- **`file-io`**: 文件上传下载功能
  - 单文件上传：支持 .js, .mjs, .cjs 等文件格式
  - 代码导出：下载格式化后的代码
  - 拖拽上传：直接拖拽文件到编辑器

### Modified Capabilities

None - this is a new feature

## Impact

### 代码结构
- 新增核心模块：`src/core/parser.ts`, `src/core/formatter.ts`, `src/core/renamer.ts`
- 新增 UI 组件：`src/components/CodeEditor.tsx`, `src/components/TransformationPanel.tsx`
- 新增工具类：`src/utils/file-io.ts`, `src/utils/ast-helpers.ts`

### 依赖添加
```json
{
  "@babel/parser": "^7.x",
  "@babel/traverse": "^7.x",
  "@babel/generator": "^7.x",
  "@babel/types": "^7.x",
  "@monaco-editor/react": "^4.6.0",
  "monaco-editor": "^0.45.0"
}
```

**编辑器选择理由**：
- **Monaco Editor**（VS Code 同款）：内置 TypeScript/JavaScript Language Service
  - 原生支持重构操作（重命名、引用查找、格式化）
  - 智能提示和错误诊断
  - 更专业的开发体验
- 权衡：体积较大（~2MB gzipped），但节省大量开发时间

### 技术约束
- 所有 AST 处理在浏览器主线程运行（MVP 不使用 Web Worker）
- 单文件大小限制：建议 < 5MB（避免浏览器卡顿）
- 不支持 Source Map 解析（后续版本添加）

### 非功能考虑
- 性能：1000 行代码应在 < 2 秒完成格式化
- 可访问性：支持键盘快捷键和屏幕阅读器
- 隐私：所有处理在本地完成，不发送代码到服务器
