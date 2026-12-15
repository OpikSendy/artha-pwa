"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { X } from "lucide-react";

type SnapState = "default" | "expanded";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  testId?: string;
  children: ReactNode;
}

const DEFAULT_VH = 0.72;
const EXPANDED_VH = 0.94;
const SPRING_TRANSITION =
  "transform 280ms cubic-bezier(0.32, 0.72, 0, 1), height 280ms cubic-bezier(0.32, 0.72, 0, 1)";

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  testId = "bottom-sheet",
  children,
}: BottomSheetProps) {
  const [snap, setSnap] = useState<SnapState>("default");
  const sheetRef = useRef<HTMLElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const dragRef = useRef<{
    active: boolean;
    source: "handle" | "body";
    startY: number;
    startTime: number;
    startSnap: SnapState;
    baseHeight: number;
    lastDy: number;
  }>({
    active: false,
    source: "handle",
    startY: 0,
    startTime: 0,
    startSnap: "default",
    baseHeight: 0,
    lastDy: 0,
  });

  useEffect(() => {
    if (!open) return;
    setSnap("default");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const resetInlineStyles = useCallback((targetSnap: SnapState) => {
    const el = sheetRef.current;
    if (!el) return;
    el.style.transition = SPRING_TRANSITION;
    el.style.transform = "translateY(0px)";
    if (targetSnap === "expanded") {
      el.style.height = "94dvh";
      el.style.maxHeight = "94dvh";
    } else {
      el.style.height = "auto";
      el.style.maxHeight = "76dvh";
    }
  }, []);

  const applyDragDelta = useCallback((dy: number, startSnap: SnapState, baseHeight: number) => {
    const el = sheetRef.current;
    if (!el) return;
    const vh = window.innerHeight || 812;
    const maxHeight = Math.round(vh * EXPANDED_VH);

    if (dy >= 0) {
      el.style.transform = `translateY(${dy}px)`;
      el.style.height = `${baseHeight}px`;
      return;
    }

    el.style.transform = "translateY(0px)";
    el.style.maxHeight = "none";
    if (startSnap === "default") {
      const targetHeight = baseHeight + -dy;
      if (targetHeight <= maxHeight) {
        el.style.height = `${targetHeight}px`;
      } else {
        const over = targetHeight - maxHeight;
        el.style.height = `${Math.round(maxHeight + over * 0.2)}px`;
      }
    } else {
      const over = -dy;
      el.style.height = `${Math.round(maxHeight + over * 0.2)}px`;
    }
  }, []);

  const finishDrag = useCallback(
    (dy: number) => {
      const { startSnap, startTime } = dragRef.current;
      const dt = Math.max(Date.now() - startTime, 16);
      const velocity = dy / dt; // + downward, - upward

      if (startSnap === "default") {
        if (dy < -55 || velocity < -0.45) {
          setSnap("expanded");
          resetInlineStyles("expanded");
          return;
        }
        if (dy > 100 || velocity > 0.45) {
          onClose();
          return;
        }
        setSnap("default");
        resetInlineStyles("default");
        return;
      }

      // startSnap === "expanded"
      if (dy > 180 || velocity > 0.65) {
        onClose();
        return;
      }
      if (dy > 60 || velocity > 0.35) {
        setSnap("default");
        resetInlineStyles("default");
        return;
      }
      setSnap("expanded");
      resetInlineStyles("expanded");
    },
    [onClose, resetInlineStyles]
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const el = sheetRef.current;
    if (!el) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    el.style.transition = "none";
    dragRef.current = {
      active: true,
      source: "handle",
      startY: e.clientY,
      startTime: Date.now(),
      startSnap: snap,
      baseHeight: el.getBoundingClientRect().height || Math.round(window.innerHeight * DEFAULT_VH),
      lastDy: 0,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.source !== "handle") return;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.lastDy = dy;
    applyDragDelta(dy, dragRef.current.startSnap, dragRef.current.baseHeight);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.source !== "handle") return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.active = false;
    finishDrag(dy);
  };

  const handleBodyTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    const body = bodyRef.current;
    const el = sheetRef.current;
    if (!body || !el || body.scrollTop > 0) return;
    const touch = e.touches[0];
    if (!touch) return;
    dragRef.current = {
      active: false, // activates only once user pulls downward from scrollTop === 0
      source: "body",
      startY: touch.clientY,
      startTime: Date.now(),
      startSnap: snap,
      baseHeight: el.getBoundingClientRect().height || Math.round(window.innerHeight * DEFAULT_VH),
      lastDy: 0,
    };
  };

  const handleBodyTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    const body = bodyRef.current;
    const el = sheetRef.current;
    if (!body || !el || dragRef.current.source !== "body") return;
    const touch = e.touches[0];
    if (!touch) return;
    const dy = touch.clientY - dragRef.current.startY;

    if (!dragRef.current.active) {
      if (body.scrollTop <= 0 && dy > 6) {
        dragRef.current.active = true;
        dragRef.current.startY = touch.clientY;
        dragRef.current.startTime = Date.now();
        el.style.transition = "none";
      }
      return;
    }

    if (dy > 0) {
      dragRef.current.lastDy = dy;
      applyDragDelta(dy, dragRef.current.startSnap, dragRef.current.baseHeight);
    }
  };

  const handleBodyTouchEnd = () => {
    if (!dragRef.current.active || dragRef.current.source !== "body") return;
    const dy = dragRef.current.lastDy;
    dragRef.current.active = false;
    finishDrag(dy);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#140E0A]/45 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <section
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        data-snap={snap}
        onClick={(e) => e.stopPropagation()}
        style={{
          height: snap === "expanded" ? "94dvh" : "auto",
          maxHeight: snap === "expanded" ? "94dvh" : "76dvh",
          transition: SPRING_TRANSITION,
        }}
        className="safe-bottom flex w-full max-w-[430px] flex-col rounded-t-3xl border-t border-[#C9A25D]/60 bg-[#FFFDF9] shadow-[0_-12px_32px_rgba(31,25,21,0.18)]"
      >
        <div
          data-testid={`${testId}-drag-handle`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: "none" }}
          className="shrink-0 cursor-grab select-none px-5 pt-3 pb-3 active:cursor-grabbing"
        >
          <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#D9CCB7]" aria-hidden="true" />
          <header className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.01em] text-[#1F1915]">
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 text-xs font-medium text-[#574C43]">{subtitle}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel"
              className="flex min-h-11 min-w-11 -mr-2 -mt-1 items-center justify-center rounded-full text-[#574C43] active:scale-95"
            >
              <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </header>
        </div>

        <div
          ref={bodyRef}
          onTouchStart={handleBodyTouchStart}
          onTouchMove={handleBodyTouchMove}
          onTouchEnd={handleBodyTouchEnd}
          onTouchCancel={handleBodyTouchEnd}
          style={{ overscrollBehavior: "contain" }}
          className="min-h-0 flex-1 overflow-y-auto px-5 pb-6"
        >
          {children}
        </div>
      </section>
    </div>
  );
}
