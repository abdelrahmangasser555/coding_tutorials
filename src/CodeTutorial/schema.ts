import { z } from "zod";

import { themeSchema } from "../calculate-metadata/theme";

/**
 * A single file-tree entry.
 * Use path separators to represent nesting, e.g. "src/components/Button.tsx".
 */
export const fileItemSchema = z.object({
  path: z.string(),
  active: z.boolean().optional(),
});

export type FileItem = z.infer<typeof fileItemSchema>;

/**
 * A single "patch" – the complete code at one step of the tutorial.
 * highlightLines: 1-based line numbers that should glow green (newly added lines).
 */
export const patchSchema = z.object({
  /** Full code content at this step (cumulative). */
  code: z.string(),
  /** 1-based line numbers to highlight as newly added. */
  highlightLines: z.array(z.number()).optional(),
  /** Override active file in the file tree for this step. */
  activeFile: z.string().optional(),
  /** Override step duration (seconds) just for this patch. */
  durationInSeconds: z.number().optional(),
});

export type Patch = z.infer<typeof patchSchema>;

export const codeTutorialSchema = z.object({
  /** Programming language for syntax highlighting and badge (e.g. "tsx", "python", "rust"). */
  language: z.string(),
  /** Title shown in the terminal title bar. */
  title: z.string().optional(),
  /** Ordered patches – each one is a full snapshot of the code at that point. */
  patches: z.array(patchSchema),
  /** Optional file-tree entries shown in the left sidebar. */
  fileTree: z.array(fileItemSchema).optional(),
  /** Base step duration in seconds (used when a patch doesn't override it). */
  defaultStepDurationInSeconds: z.number().default(3),
  theme: themeSchema,
});

export type CodeTutorialProps = z.infer<typeof codeTutorialSchema>;
