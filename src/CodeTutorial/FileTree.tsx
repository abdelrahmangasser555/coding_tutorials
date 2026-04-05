import { File, FileCode, FileJson, FileText, Folder } from "lucide-react";
import React, { useMemo } from "react";
import { FileItem } from "./schema";

type TreeNode = {
  name: string;
  isFile: boolean;
  active: boolean;
  children: TreeNode[];
};

function buildTree(items: FileItem[]): TreeNode[] {
  const root: TreeNode[] = [];

  for (const item of items) {
    const parts = item.path.split("/");
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const name = parts[i];
      const isLast = i === parts.length - 1;
      let existing = current.find((n) => n.name === name);

      if (!existing) {
        existing = {
          name,
          isFile: isLast,
          active: isLast ? (item.active ?? false) : false,
          children: [],
        };
        current.push(existing);
      }
      current = existing.children;
    }
  }

  return root;
}

const COLORS = {
  folder: "#c9a96e",
  fileActive: "#7dd3fc",
  fileDefault: "#94a3b8",
  activeBg: "rgba(56, 189, 248, 0.10)",
};

/** Pick a contextual file icon based on the extension. */
function FileIcon({
  name,
  size,
  active,
}: {
  name: string;
  size: number;
  active: boolean;
}) {
  const ext = name.split(".").pop()?.toLowerCase();
  const color = active ? COLORS.fileActive : COLORS.fileDefault;
  const props = { size, color, strokeWidth: 1.5 };
  if (ext === "json") return <FileJson {...props} />;
  if (
    [
      "ts",
      "tsx",
      "js",
      "jsx",
      "py",
      "rs",
      "go",
      "swift",
      "kt",
      "java",
    ].includes(ext ?? "")
  )
    return <FileCode {...props} />;
  if (["md", "mdx", "txt"].includes(ext ?? "")) return <FileText {...props} />;
  return <File {...props} />;
}

const TreeNodeItem: React.FC<{
  node: TreeNode;
  depth: number;
  fontSize: number;
}> = ({ node, depth, fontSize }) => {
  const isFolder = !node.isFile;

  const rowStyle: React.CSSProperties = useMemo(
    () => ({
      display: "flex",
      alignItems: "center",
      gap: 6,
      paddingLeft: depth * 20 + 10,
      paddingTop: 4,
      paddingBottom: 4,
      backgroundColor: node.active ? COLORS.activeBg : "transparent",
      borderLeft: node.active ? "2px solid #38bdf8" : "2px solid transparent",
    }),
    [depth, node.active],
  );

  const labelStyle: React.CSSProperties = useMemo(
    () => ({
      fontSize,
      fontFamily: "monospace",
      color: isFolder
        ? COLORS.folder
        : node.active
          ? COLORS.fileActive
          : COLORS.fileDefault,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    }),
    [fontSize, isFolder, node.active],
  );

  const iconSize = Math.max(10, Math.round(fontSize * 0.95));

  return (
    <>
      <div style={rowStyle}>
        {isFolder ? (
          <Folder size={iconSize} color={COLORS.folder} strokeWidth={1.5} />
        ) : (
          <FileIcon name={node.name} size={iconSize} active={node.active} />
        )}
        <span style={labelStyle}>{node.name}</span>
      </div>
      {node.children.map((child) => (
        <TreeNodeItem
          key={child.name}
          node={child}
          depth={depth + 1}
          fontSize={fontSize}
        />
      ))}
    </>
  );
};

export const FileTree: React.FC<{
  files: FileItem[];
  activeFile?: string;
  fontSize?: number;
}> = ({ files, activeFile, fontSize = 22 }) => {
  const resolvedFiles: FileItem[] = useMemo(
    () =>
      files.map((f) => ({
        ...f,
        active: f.active ?? f.path === activeFile,
      })),
    [files, activeFile],
  );

  const tree = useMemo(() => buildTree(resolvedFiles), [resolvedFiles]);

  const containerStyle: React.CSSProperties = useMemo(
    () => ({
      width: 260,
      flexShrink: 0,
      borderRight: "1px solid rgba(255,255,255,0.07)",
      overflowY: "hidden",
      paddingTop: 12,
      paddingBottom: 12,
    }),
    [],
  );

  const headerStyle: React.CSSProperties = useMemo(
    () => ({
      fontSize: fontSize * 0.75,
      fontFamily: "monospace",
      color: "rgba(255,255,255,0.3)",
      textTransform: "uppercase",
      letterSpacing: 2,
      paddingLeft: 14,
      paddingBottom: 10,
    }),
    [fontSize],
  );

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>Explorer</div>
      {tree.map((node) => (
        <TreeNodeItem
          key={node.name}
          node={node}
          depth={0}
          fontSize={fontSize}
        />
      ))}
    </div>
  );
};
