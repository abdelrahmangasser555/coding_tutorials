import React, { useMemo } from "react";

/**
 * Small badge displayed in the top-right corner of the terminal chrome
 * showing the programming language.
 */
export const LanguageBadge: React.FC<{
  language: string;
  fontSize?: number;
}> = ({ language, fontSize = 22 }) => {
  const style: React.CSSProperties = useMemo(
    () => ({
      fontFamily: "monospace",
      fontSize,
      color: "rgba(148,163,184,0.8)",
      backgroundColor: "rgba(255,255,255,0.05)",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 6,
      paddingLeft: 12,
      paddingRight: 12,
      paddingTop: 3,
      paddingBottom: 3,
      letterSpacing: 1,
      textTransform: "lowercase",
    }),
    [fontSize],
  );

  return <span style={style}>{language}</span>;
};
