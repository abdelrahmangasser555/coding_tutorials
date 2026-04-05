import { HighlightedCode } from "codehike/code";
import React, { useMemo } from "react";
import { AbsoluteFill, Series, useVideoConfig } from "remotion";
import { z } from "zod";

import { CodeTutorialComputedProps } from "./calculate-metadata";
import { FileTree } from "./FileTree";
import { PatchedCode } from "./PatchedCode";
import { codeTutorialSchema, FileItem, Patch } from "./schema";
import { TerminalWindow } from "./TerminalWindow";

// ── Types ──────────────────────────────────────────────────────────────────────

export type CodeTutorialMainProps = z.infer<typeof codeTutorialSchema> &
  CodeTutorialComputedProps;

// ── Per-step scene ─────────────────────────────────────────────────────────────

const PatchScene: React.FC<{
  /** Previous patch's highlighted code, or null on the very first patch. */
  oldCode: HighlightedCode | null;
  newCode: HighlightedCode;
  patch: Patch;
  language: string;
  title?: string;
  fileTree?: FileItem[];
  fontSize: number;
  fontFamily: string;
  /** Total height of the available code area in pixels (for scroll calc). */
  codeAreaHeight: number;
}> = ({
  oldCode,
  newCode,
  patch,
  language,
  title,
  fileTree,
  fontSize,
  fontFamily,
  codeAreaHeight,
}) => {
  const codeAreaStyle: React.CSSProperties = useMemo(
    () => ({
      flex: 1,
      overflow: "hidden",
      padding: "28px 36px",
      display: "flex",
      flexDirection: "column",
    }),
    [],
  );

  const scrollAreaStyle: React.CSSProperties = useMemo(
    () => ({
      flex: 1,
      overflow: "hidden",
    }),
    [],
  );

  return (
    <TerminalWindow title={title} language={language} fontSize={fontSize}>
      {fileTree && fileTree.length > 0 && (
        <FileTree
          files={fileTree}
          activeFile={patch.activeFile}
          fontSize={fontSize * 0.75}
        />
      )}
      <div style={codeAreaStyle}>
        <div style={scrollAreaStyle}>
          {/* key forces a clean remount when code content changes,
              preventing stale snapshots and delayRender handles */}
          <PatchedCode
            key={newCode.value}
            oldCode={oldCode}
            newCode={newCode}
            highlightLines={patch.highlightLines ?? []}
            fontSize={fontSize}
            fontFamily={fontFamily}
            containerHeight={codeAreaHeight}
          />
        </div>
      </div>
    </TerminalWindow>
  );
};

// ── Main Composition ───────────────────────────────────────────────────────────

export const CodeTutorialMain: React.FC<CodeTutorialMainProps> = ({
  patches,
  highlightedPatches,
  stepDurationsInFrames,
  language,
  title,
  fileTree,
}) => {
  const { width, height } = useVideoConfig();

  // Scale font size based on composition width (designed for 1920px wide)
  const fontSize = Math.round((width / 1920) * 28);
  const fontFamily = "'Roboto Mono', 'Fira Code', 'Cascadia Code', monospace";

  // Approximate available code area height (minus title bar + padding)
  const TITLE_BAR_HEIGHT = 52;
  const VERTICAL_WINDOW_MARGIN = height * (1 - 0.82); // windowHeightFraction = 0.82
  const CODE_PADDING = 28 * 2;
  const codeAreaHeight =
    height - VERTICAL_WINDOW_MARGIN - TITLE_BAR_HEIGHT - CODE_PADDING;

  if (!highlightedPatches || highlightedPatches.length === 0) {
    throw new Error(
      "[CodeTutorial] No highlighted patches found. Did calculateMetadata run?",
    );
  }

  return (
    <AbsoluteFill>
      <Series>
        {highlightedPatches.map((highlighted, i) => (
          <Series.Sequence
            key={i}
            durationInFrames={stepDurationsInFrames[i]}
            layout="none"
            name={`Patch ${i + 1}`}
          >
            <AbsoluteFill>
              <PatchScene
                oldCode={highlightedPatches[i - 1] ?? null}
                newCode={highlighted}
                patch={patches[i]}
                language={language}
                title={title}
                fileTree={fileTree}
                fontSize={fontSize}
                fontFamily={fontFamily}
                codeAreaHeight={codeAreaHeight}
              />
            </AbsoluteFill>
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
