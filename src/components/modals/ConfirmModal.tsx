import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { X, AlertTriangle, ShieldAlert, Archive, FileWarning, Check, Rocket } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ConfirmVariant = 'warning' | 'danger' | 'teal' | 'archive' | 'release';

interface ConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  details?: string | React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  onConfirm: () => void;
  iconName?: 'alert' | 'shield' | 'archive' | 'warning' | 'rocket';
}

const variantStyles: Record<ConfirmVariant, { bg: string; border: string; iconBg: string; iconColor: string; btnBg: string; btnHover: string }> = {
  warning: {
    bg: 'rgba(245, 158, 11, 0.08)',
    border: 'rgba(245, 158, 11, 0.3)',
    iconBg: 'rgba(245, 158, 11, 0.15)',
    iconColor: '#f59e0b',
    btnBg: '#d97706',
    btnHover: 'hover:bg-[#b45309]',
  },
  danger: {
    bg: 'rgba(239, 68, 68, 0.08)',
    border: 'rgba(239, 68, 68, 0.3)',
    iconBg: 'rgba(239, 68, 68, 0.15)',
    iconColor: '#ef4444',
    btnBg: '#dc2626',
    btnHover: 'hover:bg-[#b91c1c]',
  },
  teal: {
    bg: 'var(--color-accent-teal-bg)',
    border: 'rgba(20, 184, 166, 0.3)',
    iconBg: 'rgba(20, 184, 166, 0.15)',
    iconColor: 'var(--color-accent-teal)',
    btnBg: 'var(--color-accent-teal)',
    btnHover: 'hover:opacity-90',
  },
  archive: {
    bg: 'var(--color-surface-elevated)',
    border: 'var(--color-border-strong)',
    iconBg: 'var(--color-bg)',
    iconColor: 'var(--color-text-secondary)',
    btnBg: 'var(--color-text-secondary)',
    btnHover: 'hover:opacity-85',
  },
  release: {
    bg: 'rgba(168, 85, 247, 0.08)',
    border: 'rgba(168, 85, 247, 0.3)',
    iconBg: 'rgba(168, 85, 247, 0.15)',
    iconColor: '#a855f7',
    btnBg: '#9333ea',
    btnHover: 'hover:bg-[#7e22ce]',
  },
};

export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  details,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'archive',
  onConfirm,
  iconName = 'archive',
}: ConfirmModalProps) {
  const s = variantStyles[variant];

  const getIcon = () => {
    switch (iconName) {
      case 'alert': return <AlertTriangle className="h-5 w-5" style={{ color: s.iconColor }} strokeWidth={1.75} />;
      case 'shield': return <ShieldAlert className="h-5 w-5" style={{ color: s.iconColor }} strokeWidth={1.75} />;
      case 'warning': return <FileWarning className="h-5 w-5" style={{ color: s.iconColor }} strokeWidth={1.75} />;
      case 'rocket': return <Rocket className="h-5 w-5" style={{ color: s.iconColor }} strokeWidth={1.75} />;
      case 'archive':
      default:
        return <Archive className="h-5 w-5" style={{ color: s.iconColor }} strokeWidth={1.75} />;
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border shadow-2xl"
            style={{
              background: 'var(--color-surface)',
              borderColor: 'var(--color-border)',
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                  style={{ background: s.iconBg, borderColor: s.border }}
                >
                  {getIcon()}
                </div>
                <div>
                  <Dialog.Title className="text-[15px] font-bold leading-tight" style={{ color: 'var(--color-text-primary)' }}>
                    {title}
                  </Dialog.Title>
                  <Dialog.Description className="mt-0.5 text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    {description}
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button
                  className="rounded-md p-1.5 transition-colors hover:bg-[var(--color-surface-elevated)]"
                  style={{ color: 'var(--color-text-secondary)' }}
                  aria-label="Close dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            {/* Body */}
            <div className="p-5">
              {details && (
                <div
                  className="rounded-lg border p-3.5 text-[13px] leading-relaxed"
                  style={{
                    background: s.bg,
                    borderColor: s.border,
                    color: 'var(--color-text-secondary)',
                  }}
                >
                  {details}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2.5 border-t px-5 py-3.5" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-md border px-3.5 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
                  style={{
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-secondary)',
                    background: 'var(--color-surface)',
                  }}
                >
                  {cancelLabel}
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onOpenChange(false);
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm transition-all',
                  s.btnHover
                )}
                style={{ background: s.btnBg }}
              >
                <Check className="h-3.5 w-3.5" />
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
