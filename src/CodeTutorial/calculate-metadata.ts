import { highlight, HighlightedCode } from "codehike/code";
import { CalculateMetadataFunction } from "remotion";
import { z } from "zod";

import { getThemeColors } from "@code-hike/lighter";
import { Theme, ThemeColors } from "../calculate-metadata/theme";
import { codeTutorialSchema, Patch } from "./schema";

export type CodeTutorialComputedProps = {
  highlightedPatches: HighlightedCode[];
  themeColors: ThemeColors;
  stepDurationsInFrames: number[];
};

async function processPatch(
  patch: Patch,
  language: string,
  theme: Theme,
): Promise<HighlightedCode> {
  // Wrap highlight() in try/catch so a bad snippet never crashes the composition.
  // On error, fall back to a plain-text render by re-highlighting as "txt".
  let highlighted: HighlightedCode;
  try {
    highlighted = await highlight(
      { lang: language, meta: "", value: patch.code },
      theme,
    );
  } catch {
    try {
      highlighted = await highlight(
        { lang: "txt", meta: "", value: patch.code },
        theme,
      );
    } catch {
      // Last resort: synthesise a minimal HighlightedCode object so nothing blows up
      highlighted = {
        lang: "txt",
        meta: "",
        value: patch.code,
        code: patch.code,
        tokens: [],
        annotations: [],
        themeName: theme,
      } as unknown as HighlightedCode;
    }
  }

  // ⚠️ Do NOT push annotations into `highlighted.annotations` after the fact.
  // codehike post-processes annotations into an internal format with a `range`
  // property. Pushing plain {fromLineNumber, toLineNumber} objects causes
  // "Cannot read properties of undefined (reading 'range')" crashes.
  // Instead, highlightLines is passed as a separate prop to PatchedCode
  // and handled entirely in the renderer via a Line handler.

  return highlighted;
}

export const calculateCodeTutorialMetadata: CalculateMetadataFunction<
  z.infer<typeof codeTutorialSchema> & CodeTutorialComputedProps
> = async ({ props }) => {
  const fps = 30;

  const themeColors = await getThemeColors(props.theme);

  const highlightedPatches: HighlightedCode[] = [];
  const stepDurationsInFrames: number[] = [];

  for (const patch of props.patches) {
    const highlighted = await processPatch(patch, props.language, props.theme);
    highlightedPatches.push(highlighted);

    const durationSecs =
      patch.durationInSeconds ?? props.defaultStepDurationInSeconds;
    stepDurationsInFrames.push(Math.round(durationSecs * fps));
  }

  const totalFrames = stepDurationsInFrames.reduce((a, b) => a + b, 0);

  return {
    durationInFrames: Math.max(totalFrames, fps),
    fps,
    width: 1920,
    height: 1080,
    props: {
      ...props,
      highlightedPatches,
      themeColors,
      stepDurationsInFrames,
    },
  };
};
