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
  const titleId = React.useId();
  const descId = React.useId();

  React.useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  React.useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleClose = () => {
      el.returnValue = '';
      onClose();
    };

    const handleCancel = (e: Event) => {
      if (!allowLightDismiss) {
        e.preventDefault();
        return;
      }
    };

    el.addEventListener('close', handleClose);
    el.addEventListener('cancel', handleCancel);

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
      cleanupPointer?.();
    };
  }, [allowLightDismiss, onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...({ closedby: allowLightDismiss ? 'any' : 'none' } as Record<string, string>)}
      className={cn(
        'm-auto w-[calc(100dvw-1.5rem)] max-w-lg rounded-[20px] p-0 shadow-2xl overflow-hidden',
        className
      )}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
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
        <div className="overflow-y-auto px-4 py-4">{children}</div>
      </div>
    </dialog>
  );
}
