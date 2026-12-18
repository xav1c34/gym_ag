import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';

export function ToastRegion() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  return (
    <div
      role="region"
      aria-label="Уведомления"
      aria-live="polite"
      className="toast-region pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))]"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertTriangle
              : toast.tone === 'error'
                ? XCircle
                : Info;

        const toneBorder =
          toast.tone === 'success'
            ? 'border-[var(--accent)]/60'
            : toast.tone === 'warning'
              ? 'border-[var(--warning)]/60'
              : toast.tone === 'error'
                ? 'border-[var(--error)]/60'
                : 'border-[var(--border-subtle)]';

        const iconColor =
          toast.tone === 'success'
            ? 'text-[var(--accent-text)]'
            : toast.tone === 'warning'
              ? 'text-[var(--warning)]'
              : toast.tone === 'error'
                ? 'text-[var(--error)]'
                : 'text-[var(--text-secondary)]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border bg-[var(--bg-card)] px-3.5 py-3 shadow-lg ${toneBorder}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              aria-label="Закрыть уведомление"
              onClick={() => dismissToast(toast.id)}
              className="pointer-events-auto inline-flex h-[44px] w-[44px] -my-2 -mr-2 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
