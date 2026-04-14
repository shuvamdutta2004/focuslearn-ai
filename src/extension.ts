import * as vscode from "vscode";

type TopicKey =
  | "binary search"
  | "bfs"
  | "dfs"
  | "linked list"
  | "react"
  | "useeffect"
  | "sql"
  | "select";

interface TopicInfo {
  topic: string;
  concept: string;
  timeComplexity?: string;
  hint: string;
  commonMistake: string;
  challenge?: {
    question: string;
    options: string[];
    correct: string;
  };
}

interface ProgressState {
  topicsDetectedCount: number;
  correctAnswers: number;
}

const PROGRESS_KEY = "focuslearn.progress";
const POPUP_COOLDOWN_MS = 45_000;

const TOPICS: Record<TopicKey, TopicInfo> = {
  "binary search": {
    topic: "Binary Search",
    concept: "Divide and Conquer",
    timeComplexity: "O(log n)",
    hint: "Works on sorted arrays",
    commonMistake: "mid overflow",
    challenge: {
      question: "Quick Challenge: What is the time complexity of binary search?",
      options: ["O(n)", "O(log n)", "O(n log n)"],
      correct: "O(log n)",
    },
  },
  bfs: {
    topic: "Breadth-First Search (BFS)",
    concept: "Graph traversal level by level using a queue",
    timeComplexity: "O(V + E)",
    hint: "Great for shortest path in unweighted graphs",
    commonMistake: "Forgetting to mark nodes as visited early",
    challenge: {
      question: "Quick Challenge: Which data structure is primarily used in BFS?",
      options: ["Stack", "Queue", "Heap"],
      correct: "Queue",
    },
  },
  dfs: {
    topic: "Depth-First Search (DFS)",
    concept: "Graph traversal by exploring depth first",
    timeComplexity: "O(V + E)",
    hint: "Use recursion or an explicit stack",
    commonMistake: "Not handling visited checks, causing cycles",
    challenge: {
      question: "Quick Challenge: DFS is typically implemented with recursion or which structure?",
      options: ["Queue", "Stack", "Priority Queue"],
      correct: "Stack",
    },
  },
  "linked list": {
    topic: "Linked List",
    concept: "Linear collection of nodes connected by pointers",
    timeComplexity: "Search: O(n), Insert/Delete at head: O(1)",
    hint: "Each node stores data and next reference",
    commonMistake: "Losing head pointer during updates",
    challenge: {
      question: "Quick Challenge: What is worst-case search time in a singly linked list?",
      options: ["O(1)", "O(log n)", "O(n)"],
      correct: "O(n)",
    },
  },
  react: {
    topic: "React",
    concept: "Component-based UI development",
    hint: "State updates trigger re-rendering",
    commonMistake: "Mutating state directly",
    challenge: {
      question: "Quick Challenge: React UI is primarily built from what?",
      options: ["Classes only", "Components", "SQL queries"],
      correct: "Components",
    },
  },
  useeffect: {
    topic: "useEffect Hook",
    concept: "Runs side effects in function components",
    hint: "Dependency array controls when it runs",
    commonMistake: "Missing dependencies, leading to stale values",
    challenge: {
      question: "Quick Challenge: An empty dependency array in useEffect means it runs...",
      options: ["On every render", "Once after mount", "Never"],
      correct: "Once after mount",
    },
  },
  sql: {
    topic: "SQL",
    concept: "Language for querying relational databases",
    hint: "Use WHERE filters to narrow records",
    commonMistake: "Forgetting constraints and indexes",
    challenge: {
      question: "Quick Challenge: Which SQL clause filters rows?",
      options: ["ORDER BY", "WHERE", "GROUP BY"],
      correct: "WHERE",
    },
  },
  select: {
    topic: "SQL SELECT",
    concept: "Retrieve columns and rows from tables",
    hint: "Specify only needed columns when possible",
    commonMistake: "Overusing SELECT * in production queries",
    challenge: {
      question: "Quick Challenge: SELECT * returns...",
      options: ["All columns", "Only keys", "Only indexed rows"],
      correct: "All columns",
    },
  },
};

export function activate(context: vscode.ExtensionContext): void {
  const statusBarItem = createStatusBarItem(context);
  const detectionState = {
    lastDetectedTopic: "",
    lastShownAtMs: 0,
  };

  // Command: Start FocusLearn AI.
  const startCommand = vscode.commands.registerCommand("focuslearn.start", async () => {
    try {
      await vscode.window.showInformationMessage("FocusLearn AI Activated 🚀");
      statusBarItem.show();
    } catch (error) {
      void vscode.window.showErrorMessage(`FocusLearn failed to start: ${toErrorMessage(error)}`);
    }
  });

  // Command: Explain selected code from context menu.
  const explainCodeCommand = vscode.commands.registerCommand(
    "focuslearn.explainSelection",
    async () => {
      try {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
          void vscode.window.showWarningMessage("Open a file and select code first.");
          return;
        }

        const selectedText = editor.document.getText(editor.selection).trim();
        if (!selectedText) {
          void vscode.window.showWarningMessage("Please select some code to explain.");
          return;
        }

        const explanation = buildStaticExplanation(selectedText);
        void vscode.window.showInformationMessage(explanation);
      } catch (error) {
        void vscode.window.showErrorMessage(`Could not explain selected code: ${toErrorMessage(error)}`);
      }
    }
  );

  // Listener: Detect topic keywords when switching active editors.
  const activeEditorListener = vscode.window.onDidChangeActiveTextEditor(async (editor) => {
    try {
      if (!editor) {
        return;
      }
      await detectAndHandleTopic(context, editor.document.getText(), detectionState);
    } catch (error) {
      void vscode.window.showErrorMessage(`FocusLearn detection error: ${toErrorMessage(error)}`);
    }
  });

  // Listener: Detect topic keywords as the document changes.
  const documentChangeListener = vscode.workspace.onDidChangeTextDocument(async (event) => {
    try {
      await detectAndHandleTopic(context, event.document.getText(), detectionState);
    } catch (error) {
      void vscode.window.showErrorMessage(`FocusLearn text monitoring error: ${toErrorMessage(error)}`);
    }
  });

  context.subscriptions.push(
    statusBarItem,
    startCommand,
    explainCodeCommand,
    activeEditorListener,
    documentChangeListener
  );
}

function createStatusBarItem(context: vscode.ExtensionContext): vscode.StatusBarItem {
  const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBarItem.text = "$(book) FocusLearn Active";
  statusBarItem.tooltip = "FocusLearn AI is monitoring code context";
  statusBarItem.command = "focuslearn.start";
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);
  return statusBarItem;
}

async function detectAndHandleTopic(
  context: vscode.ExtensionContext,
  text: string,
  detectionState: { lastDetectedTopic: string; lastShownAtMs: number }
): Promise<void> {
  const normalizedText = text.toLowerCase();
  const matchedTopicKey = findMatchedTopic(normalizedText);
  if (!matchedTopicKey) {
    return;
  }

  const now = Date.now();
  const isCooldownActive = now - detectionState.lastShownAtMs < POPUP_COOLDOWN_MS;
  if (isCooldownActive && detectionState.lastDetectedTopic === matchedTopicKey) {
    return;
  }

  detectionState.lastDetectedTopic = matchedTopicKey;
  detectionState.lastShownAtMs = now;

  await incrementTopicDetection(context);
  await showLearningPopup(context, TOPICS[matchedTopicKey]);
}

function findMatchedTopic(text: string): TopicKey | undefined {
  const orderedKeywords: TopicKey[] = [
    "binary search",
    "linked list",
    "useeffect",
    "react",
    "bfs",
    "dfs",
    "select",
    "sql",
  ];

  return orderedKeywords.find((keyword) => text.includes(keyword));
}

async function showLearningPopup(context: vscode.ExtensionContext, topicInfo: TopicInfo): Promise<void> {
  const contentLines = [
    `Topic: ${topicInfo.topic}`,
    `Concept: ${topicInfo.concept}`,
    ...(topicInfo.timeComplexity ? [`Time Complexity: ${topicInfo.timeComplexity}`] : []),
    `Hint: ${topicInfo.hint}`,
    `Common Mistake: ${topicInfo.commonMistake}`,
  ];

  void vscode.window.showInformationMessage(contentLines.join(" | "));

  if (!topicInfo.challenge) {
    return;
  }

  const selectedOption = await vscode.window.showQuickPick(topicInfo.challenge.options, {
    title: topicInfo.challenge.question,
    placeHolder: "Pick your answer",
    ignoreFocusOut: true,
  });

  if (!selectedOption) {
    return;
  }

  if (selectedOption === topicInfo.challenge.correct) {
    await incrementCorrectAnswers(context);
    void vscode.window.showInformationMessage("Correct answer. Nice work!");
    return;
  }

  void vscode.window.showWarningMessage(
    `Not quite. Correct answer: ${topicInfo.challenge.correct}`
  );
}

function buildStaticExplanation(selectedCode: string): string {
  const lineCount = selectedCode.split(/\r?\n/).length;
  const hasLoop = /\b(for|while)\b/.test(selectedCode);
  const hasCondition = /\b(if|switch|case)\b/.test(selectedCode);
  const hasFunction = /\b(function|=>|def\b|class\b)\b/.test(selectedCode);

  const observations: string[] = [
    `Selection has ${lineCount} line(s).`,
    hasLoop ? "It appears to include iteration logic." : "No obvious loop structure detected.",
    hasCondition
      ? "Conditional branching is present (if/switch-like logic)."
      : "No obvious conditional branching detected.",
    hasFunction
      ? "This looks like part of a function or reusable block."
      : "This appears to be direct statements or expressions.",
  ];

  return `FocusLearn Explanation: ${observations.join(" ")}`;
}

async function incrementTopicDetection(context: vscode.ExtensionContext): Promise<void> {
  const progress = getProgress(context);
  progress.topicsDetectedCount += 1;
  await context.globalState.update(PROGRESS_KEY, progress);
}

async function incrementCorrectAnswers(context: vscode.ExtensionContext): Promise<void> {
  const progress = getProgress(context);
  progress.correctAnswers += 1;
  await context.globalState.update(PROGRESS_KEY, progress);
}

function getProgress(context: vscode.ExtensionContext): ProgressState {
  return (
    context.globalState.get<ProgressState>(PROGRESS_KEY) ?? {
      topicsDetectedCount: 0,
      correctAnswers: 0,
    }
  );
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export function deactivate(): void {
  // No-op: VS Code disposes subscriptions automatically.
}
