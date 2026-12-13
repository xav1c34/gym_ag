import { X } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/utils/cn';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  allowLightDismiss?: boolean;
  className?: string;
}

/**
 * Native <dialog> modal following modern-web-guidance:
 * - showModal() for built-in top-layer, inert background, focus containment, and Esc handling.
 * - closedby="any" + Safari pointer-outside fallback when allowLightDismiss=true.
 * - resets dialog.returnValue on close.
 * - omits redundant role="dialog" and aria-modal="true".
 */
export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  allowLightDismiss = true,
  className
}: ModalDialogProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const openRef = React.useRef(open);
  openRef.current = open;
  const ignoreNextCloseRef = React.useRef(false);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = React.useId();
  const descId = React.useId();

  React.useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      ignoreNextCloseRef.current = false;
      el.showModal();
      el.scrollTop = 0;
    } else if (!open && el.open) {
      ignoreNextCloseRef.current = true;
      el.close();
    }
  }, [open]);

  React.useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleClose = () => {
      el.returnValue = '';
      if (el.open || ignoreNextCloseRef.current) {
        ignoreNextCloseRef.current = false;
        return;
      }
      if (openRef.current) {
        onCloseRef.current();
      }
    };

    const handleCancel = (e: Event) => {
      if (!allowLightDismiss) {
        e.preventDefault();
        return;
      }
    };

    el.addEventListener('close', handleClose);
    el.addEventListener('cancel', handleCancel);

    // Safari iOS progressive enhancement fallback: stop touch scroll over ::backdrop,
    // non-overflowing dialogs, and scroll boundaries from chaining to the background page.
    let lastTouchX = 0;
    let lastTouchY = 0;

    const isVerticallyScrollable = (node: HTMLElement): boolean => {
      if (node.scrollHeight <= node.clientHeight + 1) return false;
      const overflowY = window.getComputedStyle(node).overflowY;
      return overflowY === 'auto' || overflowY === 'scroll';
    };

    const isHorizontallyScrollable = (node: HTMLElement): boolean => {
      if (node.scrollWidth <= node.clientWidth + 1) return false;
      const overflowX = window.getComputedStyle(node).overflowX;
      return overflowX === 'auto' || overflowX === 'scroll';
    };

    const canScrollWithinDialog = (target: EventTarget | null, dx: number, dy: number): boolean => {
      let cur: HTMLElement | null = target instanceof HTMLElement ? target : null;
      const preferHorizontal = Math.abs(dx) > Math.abs(dy);

      while (cur) {
        if (preferHorizontal && isHorizontallyScrollable(cur)) {
          const atLeft = cur.scrollLeft <= 0 && dx > 0;
          const atRight = cur.scrollLeft + cur.clientWidth >= cur.scrollWidth - 1 && dx < 0;
          if (!atLeft && !atRight) return true;
        }
        if (isVerticallyScrollable(cur)) {
          if (dy === 0) return true;
          const atTop = cur.scrollTop <= 0 && dy > 0;
          const atBottom = cur.scrollTop + cur.clientHeight >= cur.scrollHeight - 1 && dy < 0;
          if (!atTop && !atBottom) return true;
        }
        if (cur === el) break;
        cur = cur.parentElement;
      }
      return false;
    };

    const isOutsideDialogBox = (touch: Touch): boolean => {
      const r = el.getBoundingClientRect();
      return (
        touch.clientX < r.left ||
        touch.clientX > r.right ||
        touch.clientY < r.top ||
        touch.clientY > r.bottom
      );
    };

    const onTouchStart = (ev: TouchEvent) => {
      if (!el.open || ev.touches.length !== 1) return;
      const t = ev.touches[0]!;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
    };

    const onTouchMove = (ev: TouchEvent) => {
      if (!el.open || ev.touches.length !== 1) return;
      const t = ev.touches[0]!;
      const dx = t.clientX - lastTouchX;
      const dy = t.clientY - lastTouchY;

      if (isOutsideDialogBox(t)) {
        ev.preventDefault();
        return;
      }

      // Ignore sub-2px thumb squish jitter before WebKit commits scroll direction
      if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5) {
        if (!canScrollWithinDialog(ev.target, 0, 0)) {
          ev.preventDefault();
        }
        return;
      }

      lastTouchX = t.clientX;
      lastTouchY = t.clientY;

      if (!canScrollWithinDialog(ev.target, dx, dy)) {
        ev.preventDefault();
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });

    // Fallback light dismiss for Safari when closedBy is not supported
    let cleanupPointer: (() => void) | undefined;
    if (allowLightDismiss && !('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (ev: PointerEvent) => {
        const r = el.getBoundingClientRect();
        return (
          ev.clientX < r.left ||
          ev.clientX > r.right ||
          ev.clientY < r.top ||
          ev.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      const onDown = (ev: PointerEvent) => {
        pressedOutside = outside(ev);
      };
      const onUp = (ev: PointerEvent) => {
        if (pressedOutside && outside(ev)) {
          el.close();
        }
        pressedOutside = false;
      };
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointerup', onUp);
      cleanupPointer = () => {
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      el.removeEventListener('close', handleClose);
      el.removeEventListener('cancel', handleCancel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      cleanupPointer?.();
    };
  }, [allowLightDismiss]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...({ closedby: allowLightDismiss ? 'any' : 'none' } as Record<string, string>)}
      className={cn(
        'm-auto w-[calc(100dvw-1.5rem)] max-w-lg rounded-[20px] p-0 shadow-2xl',
        className
      )}
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3.5">
        <div className="min-w-0">
          <h1 id={titleId} className="text-lg font-semibold leading-snug text-[var(--text-primary)]">
            {title}
          </h1>
          {description && (
            <p id={descId} className="mt-1 text-xs text-[var(--text-secondary)]">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label="Закрыть окно"
          onClick={() => dialogRef.current?.close()}
          className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="px-4 py-4">{open ? children : null}</div>
    </dialog>
  );
}
