import { Composition, Folder } from "remotion";
import { Main } from "./Main";

import { calculateMetadata } from "./calculate-metadata/calculate-metadata";
import { schema } from "./calculate-metadata/schema";

import { CodeTutorialMain } from "./CodeTutorial/CodeTutorialMain";
import { calculateCodeTutorialMetadata } from "./CodeTutorial/calculate-metadata";
import { codeTutorialSchema } from "./CodeTutorial/schema";

// ─────────────────────────────────────────────────────────────────────────────
// Intensive tutorial: building a task manager hook + UI from scratch
// Each patch is cumulative (full file at that point in time).
// highlightLines marks the NEW lines added in that step.
// ─────────────────────────────────────────────────────────────────────────────

const TUTORIAL_PATCHES = [
  // ── Patch 1: Define the Task type ─────────────────────────────────────────
  {
    code: `// task-manager/types.ts

export type TaskStatus = "todo" | "in-progress" | "done";

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  createdAt: number;
}`,
    highlightLines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    activeFile: "task-manager/types.ts",
    durationInSeconds: 4,
  },

  // ── Patch 2: Scaffold useTaskManager hook ─────────────────────────────────
  {
    code: `// task-manager/useTaskManager.ts
import { useCallback, useState } from "react";
import type { Task, TaskStatus } from "./types";

function makeId(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function useTaskManager(initial: Task[] = []) {
  const [tasks, setTasks] = useState<Task[]>(initial);

  return { tasks };
}`,
    highlightLines: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
    activeFile: "task-manager/useTaskManager.ts",
    durationInSeconds: 4,
  },

  // ── Patch 3: Add task mutation ─────────────────────────────────────────────
  {
    code: `// task-manager/useTaskManager.ts
import { useCallback, useState } from "react";
import type { Task, TaskStatus } from "./types";

function makeId(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function useTaskManager(initial: Task[] = []) {
  const [tasks, setTasks] = useState<Task[]>(initial);

  const addTask = useCallback((title: string) => {
    setTasks((prev) => [
      ...prev,
      { id: makeId(), title, status: "todo", createdAt: Date.now() },
    ]);
  }, []);

  return { tasks, addTask };
}`,
    highlightLines: [12, 13, 14, 15, 16, 17, 18, 19],
    activeFile: "task-manager/useTaskManager.ts",
    durationInSeconds: 4,
  },

  // ── Patch 4: Toggle + remove mutations ────────────────────────────────────
  {
    code: `// task-manager/useTaskManager.ts
import { useCallback, useState } from "react";
import type { Task, TaskStatus } from "./types";

function makeId(): string {
  return Math.random().toString(36).slice(2, 9);
}

const CYCLE: Record<TaskStatus, TaskStatus> = {
  "todo": "in-progress",
  "in-progress": "done",
  "done": "todo",
};

export function useTaskManager(initial: Task[] = []) {
  const [tasks, setTasks] = useState<Task[]>(initial);

  const addTask = useCallback((title: string) => {
    setTasks((prev) => [
      ...prev,
      { id: makeId(), title, status: "todo", createdAt: Date.now() },
    ]);
  }, []);

  const cycleStatus = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: CYCLE[t.status] } : t,
      ),
    );
  }, []);

  const removeTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { tasks, addTask, cycleStatus, removeTask };
}`,
    highlightLines: [
      9, 10, 11, 12, 13, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36,
    ],
    activeFile: "task-manager/useTaskManager.ts",
    durationInSeconds: 5,
  },

  // ── Patch 5: TaskItem component ────────────────────────────────────────────
  {
    code: `// task-manager/TaskItem.tsx
import type { Task } from "./types";

const STATUS_COLORS = {
  "todo":        "#64748b",
  "in-progress": "#f59e0b",
  "done":        "#22c55e",
} as const;

interface TaskItemProps {
  task: Task;
  onCycle: (id: string) => void;
  onRemove: (id: string) => void;
}

export function TaskItem({ task, onCycle, onRemove }: TaskItemProps) {
  return (
    <li
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 16px",
        borderRadius: 8,
        background: "#1e1e2e",
      }}
    >
      <button
        onClick={() => onCycle(task.id)}
        style={{ color: STATUS_COLORS[task.status], fontWeight: 700 }}
      >
        {task.status}
      </button>
      <span style={{ flex: 1 }}>{task.title}</span>
      <button onClick={() => onRemove(task.id)}>✕</button>
    </li>
  );
}`,
    highlightLines: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
      22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39,
    ],
    activeFile: "task-manager/TaskItem.tsx",
    durationInSeconds: 5,
  },

  // ── Patch 6: App – wiring everything together ──────────────────────────────
  {
    code: `// task-manager/App.tsx
import { useState } from "react";
import { TaskItem } from "./TaskItem";
import { useTaskManager } from "./useTaskManager";

export default function App() {
  const { tasks, addTask, cycleStatus, removeTask } = useTaskManager([
    { id: "1", title: "Design the UI", status: "done",        createdAt: 0 },
    { id: "2", title: "Implement API", status: "in-progress", createdAt: 1 },
    { id: "3", title: "Write tests",   status: "todo",        createdAt: 2 },
  ]);

  const [draft, setDraft] = useState("");

  const handleAdd = () => {
    if (!draft.trim()) return;
    addTask(draft.trim());
    setDraft("");
  };

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: 32 }}>
      <h1>Task Manager</h1>

      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="New task…"
        />
        <button onClick={handleAdd}>Add</button>
      </div>

      <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        {tasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            onCycle={cycleStatus}
            onRemove={removeTask}
          />
        ))}
      </ul>
    </main>
  );
}`,
    highlightLines: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
      22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39,
      40, 41, 42, 43, 44, 45,
    ],
    activeFile: "task-manager/App.tsx",
    durationInSeconds: 6,
  },
];

const TUTORIAL_FILE_TREE = [
  { path: "task-manager/types.ts" },
  { path: "task-manager/useTaskManager.ts" },
  { path: "task-manager/TaskItem.tsx" },
  { path: "task-manager/App.tsx" },
];

// ── Root ───────────────────────────────────────────────────────────────────────

export const RemotionRoot = () => {
  return (
    <>
      {/* ── Terminal-style code tutorial ──────────────────────────────── */}
      <Folder name="Code-Tutorial">
        {/* 16:9 landscape (YouTube / presentations) */}
        <Composition
          id="CodeTutorial"
          component={CodeTutorialMain}
          durationInFrames={840}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            language: "tsx",
            title: "Task Manager — React Tutorial",
            patches: TUTORIAL_PATCHES,
            fileTree: TUTORIAL_FILE_TREE,
            defaultStepDurationInSeconds: 4,
            theme: "github-dark" as const,
            highlightedPatches: null as any,
            themeColors: null as any,
            stepDurationsInFrames: null as any,
          }}
          calculateMetadata={calculateCodeTutorialMetadata}
          schema={codeTutorialSchema}
        />

        {/* 9:16 portrait (Shorts / Reels / TikTok) */}
        <Composition
          id="CodeTutorial-Portrait"
          component={CodeTutorialMain}
          durationInFrames={840}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{
            language: "tsx",
            title: "Task Manager — React Tutorial",
            patches: TUTORIAL_PATCHES,
            fileTree: TUTORIAL_FILE_TREE,
            defaultStepDurationInSeconds: 4,
            theme: "github-dark" as const,
            highlightedPatches: null as any,
            themeColors: null as any,
            stepDurationsInFrames: null as any,
          }}
          calculateMetadata={calculateCodeTutorialMetadata}
          schema={codeTutorialSchema}
        />
      </Folder>

      {/* ── Original animated code-diff composition ───────────────────── */}
      <Folder name="Code-Diff">
        <Composition
          id="Main"
          component={Main}
          defaultProps={{
            steps: null,
            themeColors: null,
            theme: "github-dark" as const,
            codeWidth: null,
            width: { type: "auto" as const },
          }}
          fps={30}
          height={1080}
          calculateMetadata={calculateMetadata}
          schema={schema}
        />
      </Folder>
    </>
  );
};
