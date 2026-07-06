import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check, AlertTriangle, Info, AlertCircle } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  message: string;
  variant: ToastVariant;
  dismissible: boolean;
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (message: string, variant?: ToastVariant, dismissible?: boolean) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

let counter = 0;
function generateId() {
  return `toast-${Date.now()}-${++counter}`;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const addToast = useCallback(
    (message: string, variant: ToastVariant = 'info', dismissible = true) => {
      const id = generateId();
      setToasts((prev) => [...prev.slice(-4), { id, message, variant, dismissible }]); // max 5 visible
      const timer = setTimeout(() => removeToast(id), 4000);
      timers.current.set(id, timer);
    },
    [removeToast]
  );

  // Clean up all timers on unmount
  useEffect(() => {
    return () => {
      timers.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
}

const variantStyles: Record<ToastVariant, { icon: React.ReactNode; border: string; bg: string }> = {
  success: {
    icon: <Check className="h-4 w-4" />,
    border: 'rgba(16, 185, 129, 0.4)',
    bg: 'rgba(16, 185, 129, 0.1)',
  },
  error: {
    icon: <AlertCircle className="h-4 w-4" />,
    border: 'rgba(239, 68, 68, 0.4)',
    bg: 'rgba(239, 68, 68, 0.1)',
  },
  warning: {
    icon: <AlertTriangle className="h-4 w-4" />,
    border: 'rgba(245, 158, 11, 0.4)',
    bg: 'rgba(245, 158, 11, 0.1)',
  },
  info: {
    icon: <Info className="h-4 w-4" />,
    border: 'var(--color-border-strong)',
    bg: 'var(--color-surface)',
  },
};

function ToastContainer({
  toasts,
  removeToast,
}: {
  toasts: Toast[];
  removeToast: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-20 right-5 z-[60] flex w-[min(380px,85vw)] flex-col gap-2 sm:bottom-5"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const s = variantStyles[toast.variant];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 80, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 80, scale: 0.96 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="group flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg backdrop-blur-xl"
              style={{ borderColor: s.border, background: s.bg, backdropFilter: 'blur(12px)' }}
              role="alert"
            >
              <span className="mt-0.5 shrink-0" style={{ color: toast.variant === 'success' ? '#10b981' : toast.variant === 'error' ? '#ef4444' : toast.variant === 'warning' ? '#f59e0b' : 'var(--color-accent-teal)' }}>
                {s.icon}
              </span>
              <p className="flex-1 text-[13px] leading-snug" style={{ color: 'var(--color-text-primary)' }}>
                {toast.message}
              </p>
              {toast.dismissible && (
                <button
                  onClick={() => removeToast(toast.id)}
                  className="shrink-0 rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                  style={{ color: 'var(--color-text-tertiary)' }}
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
