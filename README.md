# FocusLearn AI

FocusLearn AI is a context-aware VS Code extension that turns your editor into a lightweight learning assistant while you code.

It detects what topic you are currently working on and instantly provides:
- concept explanation
- time complexity (for DSA topics)
- common mistakes
- short micro challenges

No external APIs. No account setup. Just install and start coding.

## Table of Contents

- [Why FocusLearn AI](#why-focuslearn-ai)
- [Features](#features)
- [Detected Topics](#detected-topics)
- [Commands](#commands)
- [How It Works](#how-it-works)
- [Setup Guide (Developer)](#setup-guide-developer)
- [Local Install Guide (Friend/Teammate)](#local-install-guide-friendteammate)
- [Testing Checklist](#testing-checklist)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Troubleshooting](#troubleshooting)
- [Versioning and Release](#versioning-and-release)
- [License](#license)

## Why FocusLearn AI

Most learning tools require leaving the editor. FocusLearn AI keeps learning in-context by reacting to the code you are already writing.

## Features

### 1) Start Command
- Command: `focuslearn.start`
- Shows welcome message: `FocusLearn AI Activated`

### 2) Context Detection (Core)
- Continuously monitors active editor and text changes.
- Detects relevant keywords and triggers learning popups automatically.
- Includes topic-based popup cooldown to avoid spam.

### 3) Learning Popup
- Uses `vscode.window.showInformationMessage()`.
- Displays:
  - Topic
  - Concept
  - Time Complexity (when relevant)
  - Hint
  - Common Mistake

### 4) Micro Challenge
- After explanation, asks a quick multiple-choice question.
- Gives immediate feedback: correct/incorrect.
- Increments progress on correct answers.

### 5) Code Selection Explainer
- Right-click selected code -> `Explain Code (FocusLearn)`.
- Provides static explanation based on code patterns (loops, conditions, function-like blocks).

### 6) Progress Tracker
- Stored in extension `globalState`.
- Tracks:
  - `topicsDetectedCount`
  - `correctAnswers`

### 7) Status Bar Indicator
- Shows: `FocusLearn Active` in the status bar.

## Detected Topics

Current keyword set:
- `binary search`
- `bfs`
- `dfs`
- `linked list`
- `react`
- `useEffect`
- `sql`
- `select`

## Commands

| Command ID | Title in VS Code | Description |
|---|---|---|
| `focuslearn.start` | FocusLearn: Start | Activates extension and shows welcome message |
| `focuslearn.explainSelection` | Explain Code (FocusLearn) | Explains currently selected code |

## How It Works

1. You type in the editor.
2. FocusLearn scans current text for known topic keywords.
3. On match, it shows a learning popup.
4. It then asks a micro challenge question.
5. It records detection and answer progress in `globalState`.

## Setup Guide (Developer)

### Prerequisites
- Node.js 18+
- VS Code 1.95+
- npm

### Run from Source

```bash
npm install
npm run compile
```

Then in VS Code:
1. Open this project folder.
2. Press `F5` to launch an Extension Development Host.
3. In the new window, run `FocusLearn: Start` from Command Palette.

## Local Install Guide (Friend/Teammate)

### Build VSIX

From project root:

```bash
npx @vscode/vsce package --allow-missing-repository --skip-license
```

This creates:

```text
focuslearn-ai-1.0.0.vsix
```

### Install VSIX in VS Code

Option A (UI):
1. Open VS Code.
2. Go to Extensions view.
3. Click `...` menu.
4. Select `Install from VSIX...`.
5. Choose the `.vsix` file.

Option B (CLI):

```bash
code --install-extension focuslearn-ai-1.0.0.vsix
```

## Testing Checklist

1. Run `FocusLearn: Start`.
2. Open any file and type one keyword (for example `binary search`).
3. Confirm learning popup appears.
4. Confirm micro challenge appears.
5. Select code and run `Explain Code (FocusLearn)` from editor context menu.
6. Confirm status bar shows `FocusLearn Active`.

## Project Structure

```text
.
├─ .vscode/
│  ├─ launch.json
│  └─ tasks.json
├─ src/
│  └─ extension.ts
├─ out/
├─ package.json
├─ tsconfig.json
└─ README.md
```

## Tech Stack

- TypeScript
- VS Code Extension API
- Node.js tooling (`npm`, `tsc`)

## Troubleshooting

### Command not found in terminal
`FocusLearn: Start` is a Command Palette command, not a PowerShell command.

Use:
- `Ctrl + Shift + P` -> `FocusLearn: Start`

### Popups not showing
- Make sure you are typing in the Extension Development Host window (opened by `F5`).
- Confirm you typed one of the configured keywords.
- Check that extension host started without compile errors.

### Rebuild issues

```bash
npm install
npm run compile
```

## Versioning and Release

Suggested flow:
1. Update version in `package.json`.
2. Run compile.
3. Package with `vsce`.
4. Attach `.vsix` to GitHub release or share privately.

## License

No license file is currently included in this repository.
