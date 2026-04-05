import React, { useMemo } from "react";
import { LanguageBadge } from "./LanguageBadge";

const TITLE_BAR_HEIGHT = 52;
const CHROME_DOTS = [
  { color: "#ff5f56" },
  { color: "#ffbd2e" },
  { color: "#27c93f" },
];

const Dot: React.FC<{ color: string }> = ({ color }) => (
  <div
    style={{
      width: 16,
      height: 16,
      borderRadius: "50%",
      backgroundColor: color,
      flexShrink: 0,
    }}
  />
);

/** The full-screen outer wrapper — grid background + optional outer glow */
const SceneBackground: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const style: React.CSSProperties = useMemo(
    () => ({
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      // ── deep-black grid ──────────────────────────────────────────
      backgroundColor: "#0a0a0f",
      backgroundImage: [
        "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)",
        "linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
        // subtle second grid (larger cells) for depth
        "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px)",
        "linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
      ].join(", "),
      backgroundSize: "48px 48px, 48px 48px, 192px 192px, 192px 192px",
    }),
    [],
  );

  return <div style={style}>{children}</div>;
};

/** The macOS-style title bar */
const TitleBar: React.FC<{
  title?: string;
  language: string;
  fontSize: number;
}> = ({ title, language, fontSize }) => {
  const barStyle: React.CSSProperties = useMemo(
    () => ({
      height: TITLE_BAR_HEIGHT,
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      paddingLeft: 20,
      paddingRight: 20,
      gap: 8,
      borderBottom: "1px solid rgba(255,255,255,0.07)",
      backgroundColor: "rgba(255,255,255,0.025)",
      position: "relative",
    }),
    [],
  );

  const titleStyle: React.CSSProperties = useMemo(
    () => ({
      position: "absolute",
      left: "50%",
      transform: "translateX(-50%)",
      fontFamily: "monospace",
      fontSize: fontSize * 0.7,
      color: "rgba(255,255,255,0.45)",
      letterSpacing: 0.5,
      pointerEvents: "none",
      whiteSpace: "nowrap",
    }),
    [fontSize],
  );

  const rightStyle: React.CSSProperties = useMemo(
    () => ({
      marginLeft: "auto",
    }),
    [],
  );

  return (
    <div style={barStyle}>
      {CHROME_DOTS.map((d) => (
        <Dot key={d.color} color={d.color} />
      ))}
      {title && <span style={titleStyle}>{title}</span>}
      <div style={rightStyle}>
        <LanguageBadge language={language} fontSize={fontSize * 0.72} />
      </div>
    </div>
  );
};

/**
 * The terminal window frame. Pass children for the content area.
 *
 * Layout:
 *   SceneBackground
 *     └── window panel
 *           ├── TitleBar (dots + title + language badge)
 *           └── content row (FileTree sidebar + code area)
 */
export const TerminalWindow: React.FC<{
  title?: string;
  language: string;
  children: React.ReactNode;
  /** How big the window is relative to the scene */
  windowWidthFraction?: number;
  windowHeightFraction?: number;
  fontSize?: number;
}> = ({
  title,
  language,
  children,
  windowWidthFraction = 0.88,
  windowHeightFraction = 0.82,
  fontSize = 28,
}) => {
  const panelStyle: React.CSSProperties = useMemo(
    () => ({
      width: `${windowWidthFraction * 100}%`,
      height: `${windowHeightFraction * 100}%`,
      display: "flex",
      flexDirection: "column",
      borderRadius: 14,
      overflow: "hidden",
      backgroundColor: "#12121a",
      border: "1px solid rgba(255,255,255,0.09)",
      // subtle outer glow
      boxShadow:
        "0 0 0 1px rgba(255,255,255,0.04), 0 40px 120px rgba(0,0,0,0.7), 0 0 80px rgba(56,189,248,0.04)",
    }),
    [windowWidthFraction, windowHeightFraction],
  );

  const contentStyle: React.CSSProperties = useMemo(
    () => ({
      flex: 1,
      display: "flex",
      flexDirection: "row",
      overflow: "hidden",
    }),
    [],
  );

  return (
    <SceneBackground>
      <div style={panelStyle}>
        <TitleBar title={title} language={language} fontSize={fontSize} />
        <div style={contentStyle}>{children}</div>
      </div>
    </SceneBackground>
  );
};
