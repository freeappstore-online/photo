import { useEffect, useRef } from "react";
import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
import { useElementSize, useMedia } from "../hooks";
import { Icon } from "./Toolbar";

interface ShellProps {
  children: ReactNode;
  /** Undo, redo, compare. */
  headerActions?: ReactNode;
  /** Tool buttons shown in the header on desktop. */
  headerTools?: ReactNode;
  /** Tool buttons shown in the bottom dock on phones and short screens. */
  dock?: ReactNode;
  /** The tool panel (sliders, crop options, ...). */
  panel?: ReactNode;
  panelTitle?: string;
  panelOpen?: boolean;
  onPanelOpenChange?: (open: boolean) => void;
}

/** Below this stage height the panel becomes a pop-up modal over the image. */
const COMPACT_STAGE_HEIGHT = 400;
/** The image always keeps at least this much height when the panel is a bottom sheet. */
const MIN_IMAGE_HEIGHT = 230;

export function Shell({
  children,
  headerActions,
  headerTools,
  dock,
  panel,
  panelTitle = "Tool",
  panelOpen = true,
  onPanelOpenChange,
}: ShellProps) {
  // Desktop: side panel. Everything else: dock + sheet, or modal when short.
  const isDesktop = useMedia("(min-width: 768px) and (min-height: 520px)");
  const regionRef = useRef<HTMLDivElement>(null);
  const region = useElementSize(regionRef);
  const hasPanel = !!panel;
  const compact = !isDesktop && region.h > 0 && region.h < COMPACT_STAGE_HEIGHT;
  const sheetMax = Math.max(120, Math.min(Math.round(region.h * 0.45), region.h - MIN_IMAGE_HEIGHT));
  const setOpen = (v: boolean) => onPanelOpenChange?.(v);

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="flex items-center gap-2 min-w-0">
          <span className="app-title">Photo Editor</span>
          <span className="hidden lg:inline text-xs truncate" style={{ color: "var(--color-muted)" }}>
            in-browser, private, free
          </span>
        </div>
        {hasPanel && (
          <div className="flex items-center gap-2 min-w-0">
            {isDesktop && <div className="hidden md:block">{headerTools}</div>}
            {headerActions}
          </div>
        )}
      </header>

      <div className="flex-1 min-h-0 flex">
        <div ref={regionRef} className="flex-1 min-w-0 min-h-0 flex flex-col">
          <main className="stage">{children}</main>

          {hasPanel && !isDesktop && !compact && (
            <BottomSheet title={panelTitle} open={panelOpen} maxHeight={sheetMax} onOpenChange={setOpen}>
              {panel}
            </BottomSheet>
          )}
        </div>

        {hasPanel && isDesktop && (
          <aside className="side-panel" aria-label={panelTitle}>
            <div className="panel-scroll scrollbar-thin">{panel}</div>
          </aside>
        )}
      </div>

      {hasPanel && !isDesktop && dock}

      {hasPanel && !isDesktop && compact && (
        <ModalPanel title={panelTitle} open={panelOpen} onOpenChange={setOpen}>
          {panel}
        </ModalPanel>
      )}
    </div>
  );
}

/** A panel that slides up from the bottom, under the image. Swipe down or tap the handle to hide it. */
function BottomSheet({
  title,
  open,
  maxHeight,
  onOpenChange,
  children,
}: {
  title: string;
  open: boolean;
  maxHeight: number;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const startY = useRef<number | null>(null);
  const onDown = (e: ReactPointerEvent) => {
    startY.current = e.clientY;
  };
  const onUp = (e: ReactPointerEvent) => {
    if (startY.current !== null && e.clientY - startY.current > 36) onOpenChange(false);
    startY.current = null;
  };

  return (
    <section className="sheet" data-open={open} aria-label={title}>
      <div className="sheet-clip" inert={!open}>
        <div
          className="sheet-handle"
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => (startY.current = null)}
        >
          <span className="sheet-grip" aria-hidden="true" />
          <h2 className="sheet-title">{title}</h2>
          <button type="button" className="tb-btn" onClick={() => onOpenChange(false)} aria-label={`Hide ${title} panel`}>
            <Icon>
              <path d="M6 9l6 6 6-6" />
            </Icon>
          </button>
        </div>
        <div className="panel-scroll scrollbar-thin" style={{ maxHeight: maxHeight - 48 }}>
          {children}
        </div>
      </div>
    </section>
  );
}

/**
 * Pop-up over the image for short screens (for example a phone held sideways).
 * It is a native modal <dialog>: Esc, the back gesture, the Close button and a tap outside all close it,
 * so the user can look at the picture. While a slider is held the panel fades to show the live result.
 */
function ModalPanel({
  title,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // Tap outside to close, for browsers without <dialog closedby>
  useEffect(() => {
    const d = ref.current;
    if (!d || "closedBy" in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const outside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const down = (e: PointerEvent) => (pressedOutside = outside(e));
    const up = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) d.close();
    };
    d.addEventListener("pointerdown", down);
    d.addEventListener("pointerup", up);
    return () => {
      d.removeEventListener("pointerdown", down);
      d.removeEventListener("pointerup", up);
    };
  }, []);

  const peek = (on: boolean) => (e: ReactPointerEvent) => {
    if (!(e.target as HTMLElement).closest('input[type="range"]')) return;
    ref.current?.toggleAttribute("data-peek", on);
    if (on) {
      const release = () => ref.current?.removeAttribute("data-peek");
      window.addEventListener("pointerup", release, { once: true });
      window.addEventListener("pointercancel", release, { once: true });
    }
  };

  return (
    <dialog
      ref={ref}
      className="tool-modal"
      aria-labelledby="tool-modal-title"
      closedby="any"
      onClose={() => onOpenChange(false)}
      onPointerDown={peek(true)}
      onPointerUp={peek(false)}
      onPointerCancel={peek(false)}
      onLostPointerCapture={peek(false)}
    >
      <div className="tool-modal-head">
        <h1 id="tool-modal-title" className="sheet-title">
          {title}
        </h1>
        <button type="button" className="tb-btn tb-btn-text" onClick={() => ref.current?.close()}>
          Show image
        </button>
      </div>
      <div className="panel-scroll scrollbar-thin">{children}</div>
    </dialog>
  );
}
