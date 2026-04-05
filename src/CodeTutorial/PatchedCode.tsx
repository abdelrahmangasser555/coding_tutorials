import { AnnotationHandler, HighlightedCode, Pre } from "codehike/code";
import {
  calculateTransitions,
  getStartingSnapshot,
  TokenTransitionsSnapshot,
} from "codehike/utils/token-transitions";
import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Easing,
  interpolate,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { tokenTransitions } from "../annotations/InlineToken";
import { applyStyle } from "../utils";

const TRANSITION_FRAMES = 30;
const LINE_HEIGHT = 1.7;

// ── Green line-highlight via Line handler (no annotation injection) ───────────
//
// We intentionally do NOT push annotations into highlighted.annotations after
// codehike has already processed the code. That internal format includes a
// `range` property; pushing plain {fromLineNumber, toLineNumber} objects causes
//   "Cannot read properties of undefined (reading 'range')"
// Instead we use a Line handler that checks a plain Set<number>.

function makeLineHighlightHandler(
  highlightSet: Set<number>,
  opacity: number,
): AnnotationHandler {
  return {
    name: "_line-highlight-overlay",
    Line: ({ children, lineNumber }) => {
      if (!lineNumber || !highlightSet.has(lineNumber)) {
        return <>{children}</>;
      }
      return (
        <span
          style={{
            display: "block",
            position: "relative",
            backgroundColor: `rgba(34,197,94,${0.16 * opacity})`,
            borderLeft: `3px solid rgba(34,197,94,${0.9 * opacity})`,
            paddingLeft: 8,
            marginLeft: -3,
            boxShadow: `inset 0 0 28px rgba(34,197,94,${0.08 * opacity}), 0 0 12px rgba(34,197,94,${0.04 * opacity})`,
          }}
        >
          {children}
        </span>
      );
    },
  };
}

function useLineHighlightHandler(
  highlightLines: number[],
  transitionDuration: number,
): AnnotationHandler {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, transitionDuration * 0.5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.ease),
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const highlightSet = useMemo(
    () => new Set(highlightLines),
    [highlightLines.join(",")],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(
    () => makeLineHighlightHandler(highlightSet, opacity),
    [opacity, highlightSet],
  );
}

// ── Line-number gutter ────────────────────────────────────────────────────────

const LineNumbers: React.FC<{
  count: number;
  fontSize: number;
  fontFamily: string;
  highlightLines: number[];
  opacity: number;
}> = React.memo(({ count, fontSize, fontFamily, highlightLines, opacity }) => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const highlightSet = useMemo(
    () => new Set(highlightLines),
    [highlightLines.join(",")],
  );
  return (
    <div
      style={{
        flexShrink: 0,
        width: 52,
        textAlign: "right",
        paddingRight: 16,
        userSelect: "none",
        pointerEvents: "none",
      }}
    >
      {Array.from({ length: count }, (_, i) => {
        const lineNo = i + 1;
        const isHighlighted = highlightSet.has(lineNo);
        return (
          <span
            key={i}
            style={{
              display: "block",
              fontSize: fontSize * 0.8,
              fontFamily,
              color: isHighlighted
                ? `rgba(74,222,128,${0.6 + 0.4 * opacity})`
                : "rgba(148,163,184,0.28)",
              lineHeight: LINE_HEIGHT,
            }}
          >
            {lineNo}
          </span>
        );
      })}
    </div>
  );
});

// ── Scroll offset: keep the first new (highlighted) line in view ──────────────

function useScrollOffset(
  highlightLines: number[],
  lineHeightPx: number,
  containerHeight: number,
): number {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => {
    if (!highlightLines.length) return 0;
    const firstLine = Math.min(...highlightLines);
    const lineTop = (firstLine - 1) * lineHeightPx;
    // Target: show first highlighted line at ~30% from top of code area
    const desired = lineTop - containerHeight * 0.3;
    return -Math.max(0, desired);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightLines.join(","), lineHeightPx, containerHeight]);
}

// ── PatchedCode ───────────────────────────────────────────────────────────────

export const PatchedCode: React.FC<{
  /** The previous patch's highlighted code (null on first patch). */
  oldCode: HighlightedCode | null;
  /** The current patch's highlighted code. */
  newCode: HighlightedCode;
  /** 1-based line numbers that should glow green (newly added). */
  highlightLines?: number[];
  /** How many frames the transition spans (default 30). */
  transitionDurationInFrames?: number;
  fontSize?: number;
  fontFamily?: string;
  /** Available height of the code area in px. Used for scroll calculation. */
  containerHeight?: number;
}> = ({
  oldCode,
  newCode,
  highlightLines = [],
  transitionDurationInFrames = TRANSITION_FRAMES,
  fontSize = 28,
  fontFamily = "monospace",
  containerHeight = 800,
}) => {
  const frame = useCurrentFrame();
  const { fps: _fps } = useVideoConfig();

  const ref = useRef<HTMLPreElement>(null);
  const [snapshot, setSnapshot] = useState<TokenTransitionsSnapshot | null>(
    null,
  );
  const { delayRender, continueRender } = useDelayRender();
  const [handle] = useState(() => delayRender());

  const lineHighlight = useLineHighlightHandler(
    highlightLines,
    transitionDurationInFrames,
  );

  const highlightOpacity = interpolate(
    frame,
    [0, transitionDurationInFrames * 0.5],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const handlers = useMemo<AnnotationHandler[]>(
    () => [tokenTransitions, lineHighlight],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lineHighlight],
  );

  const prevCode = useMemo<HighlightedCode>(
    () => oldCode ?? { ...newCode, tokens: [], annotations: [] },
    [oldCode, newCode],
  );

  const code = useMemo(
    () => (snapshot ? newCode : prevCode),
    [snapshot, newCode, prevCode],
  );

  // Capture snapshot once, after first paint
  useEffect(() => {
    if (!snapshot && ref.current) {
      setSnapshot(getStartingSnapshot(ref.current));
    }
  }, [snapshot]);

  // Apply token transitions every frame
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!ref.current) {
      continueRender(handle);
      return;
    }
    if (!snapshot) {
      setSnapshot(getStartingSnapshot(ref.current));
      return;
    }

    const transitions = calculateTransitions(ref.current, snapshot);
    for (const { element, keyframes, options } of transitions) {
      const delay = transitionDurationInFrames * options.delay;
      const dur = transitionDurationInFrames * options.duration;

      const linear = interpolate(frame, [delay, delay + dur], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const eased = interpolate(linear, [0, 1], [0, 1], {
        easing: Easing.bezier(0.17, 0.67, 0.76, 0.91),
      });

      applyStyle({
        element,
        keyframes,
        progress: eased,
        linearProgress: linear,
      });
    }

    continueRender(handle);
  });

  const lineHeightPx = fontSize * LINE_HEIGHT;
  const scrollOffsetY = useScrollOffset(
    highlightLines,
    lineHeightPx,
    containerHeight,
  );
  const lineCount = newCode.code.split("\n").length;

  return (
    <div
      style={{
        transform: `translateY(${scrollOffsetY}px)`,
        display: "flex",
        flexDirection: "row",
        alignItems: "flex-start",
      }}
    >
      <LineNumbers
        count={lineCount}
        fontSize={fontSize}
        fontFamily={fontFamily}
        highlightLines={highlightLines}
        opacity={highlightOpacity}
      />
      <Pre
        ref={ref}
        code={code}
        handlers={handlers}
        style={{
          fontFamily,
          fontSize,
          lineHeight: LINE_HEIGHT,
          margin: 0,
          padding: 0,
          background: "transparent",
          flex: 1,
          overflowX: "hidden",
          position: "relative",
        }}
      />
    </div>
  );
};
