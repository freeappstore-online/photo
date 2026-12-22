import type { ReactNode } from "react";
import type { Tool } from "../types";

export const TOOLS: Array<{ key: Tool; label: string; short?: string; icon: ReactNode }> = [
  {
    key: "adjust",
    label: "Adjust",
    icon: (
      <>
        <path d="M4 7h9m4 0h3M4 12h3m4 0h9M4 17h11m4 0h1" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="12" r="2" />
        <circle cx="17" cy="17" r="2" />
      </>
    ),
  },
  {
    key: "presets",
    label: "Presets",
    icon: (
      <>
        <path d="M11 3l1.8 4.7L17.5 9.5l-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8z" />
        <path d="M19 14l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
      </>
    ),
  },
  { key: "crop", label: "Crop", icon: <path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" /> },
  { key: "transform", label: "Transform", short: "Rotate", icon: <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" /> },
  { key: "text", label: "Text", icon: <path d="M5 6V4h14v2M12 4v16M9 20h6" /> },
  { key: "draw", label: "Draw", icon: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /> },
  {
    key: "stickers",
    label: "Stickers",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
      </>
    ),
  },
  { key: "export", label: "Export", icon: <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 20h16" /> },
];

export function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

interface HistoryProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onCompareDown: () => void;
  onCompareUp: () => void;
}

/** Undo, redo and hold-to-compare. Lives in the header at every size. */
export function HistoryButtons({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onCompareDown,
  onCompareUp,
}: HistoryProps) {
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" className="tb-btn" onClick={onUndo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
        <Icon>
          <path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />
        </Icon>
      </button>
      <button type="button" className="tb-btn" onClick={onRedo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Y)">
        <Icon>
          <path d="M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3" />
        </Icon>
      </button>
      <button
        type="button"
        className="tb-btn tb-btn-text"
        onPointerDown={onCompareDown}
        onPointerUp={onCompareUp}
        onPointerLeave={onCompareUp}
        onPointerCancel={onCompareUp}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") onCompareDown();
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") onCompareUp();
        }}
        onBlur={onCompareUp}
        title="Hold to compare with the original"
      >
        Compare
      </button>
    </div>
  );
}

interface ToolProps {
  tool: Tool;
  panelOpen: boolean;
  onPress: (t: Tool) => void;
}

/** Tool buttons for the header on desktop: icon, plus a label on wide screens. */
export function HeaderTools({ tool, onPress }: ToolProps) {
  return (
    <nav aria-label="Tools" className="flex items-center gap-1">
      {TOOLS.map((t) => (
        <button
          key={t.key}
          type="button"
          className="tb-btn"
          aria-pressed={tool === t.key}
          onClick={() => onPress(t.key)}
          title={t.label}
        >
          <Icon>{t.icon}</Icon>
          <span className="hidden xl:inline text-xs">{t.label}</span>
          <span className="sr-only xl:hidden">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** Bottom dock for phones and short screens. All eight tools fit with no scrolling. */
export function Dock({ tool, panelOpen, onPress }: ToolProps) {
  return (
    <nav aria-label="Tools" className="dock">
      {TOOLS.map((t) => {
        const active = tool === t.key;
        return (
          <button
            key={t.key}
            type="button"
            className="dock-btn"
            aria-pressed={active}
            aria-expanded={active ? panelOpen : undefined}
            onClick={() => onPress(t.key)}
          >
            <Icon>{t.icon}</Icon>
            <span className="dock-label">{t.short ?? t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
