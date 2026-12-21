import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/core/utils/cn';
import { createId } from '@/core/utils/id';
import { ToastContext, type ToastContextValue, type ToastTone } from './toastContext';

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  duration: number;
}

const MAX_VISIBLE_TOASTS = 3;

const toneIconClasses: Record<ToastTone, string> = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-accent',
};

const toneProgressClasses: Record<ToastTone, string> = {
  success: 'bg-success/70',
  error: 'bg-danger/70',
  info: 'bg-accent/70',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  const className = cn('mt-0.5 size-[18px] shrink-0', toneIconClasses[tone]);
  if (tone === 'success') return <CheckCircle2 aria-hidden="true" className={className} />;
  if (tone === 'error') return <AlertCircle aria-hidden="true" className={className} />;
  return <Info aria-hidden="true" className={className} />;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: string) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const notify = useCallback<ToastContextValue['notify']>(
    (message, options) => {
      const id = createId();
      const tone = options?.tone ?? 'success';
      const duration = options?.duration ?? 3500;

      setToasts((previous) => [
        ...previous.slice(-(MAX_VISIBLE_TOASTS - 1)),
        { id, message, tone, duration },
      ]);
      const timer = setTimeout(() => dismiss(id), duration);
      timersRef.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            <div
              aria-live="polite"
              aria-atomic="false"
              className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-2 px-4 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:items-end lg:px-0"
            >
              {toasts.map((toast) => (
                <div
                  key={toast.id}
                  role="status"
                  className="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border border-line bg-surface/95 px-4 py-3 text-sm font-medium text-ink shadow-card-lg backdrop-blur animate-toast-in"
                >
                  <ToastIcon tone={toast.tone} />
                  <p className="flex-1 leading-snug">{toast.message}</p>
                  <button
                    type="button"
                    onClick={() => dismiss(toast.id)}
                    aria-label="Cerrar notificación"
                    className="-mr-1 rounded-md p-0.5 text-ink-faint transition-colors hover:bg-surface-strong hover:text-ink-soft"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-x-0 bottom-0 h-0.5 origin-left animate-toast-progress',
                      toneProgressClasses[toast.tone],
                    )}
                    style={{ animationDuration: `${toast.duration}ms` }}
                  />
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}
