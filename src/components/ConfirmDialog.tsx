import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm Delete',
  cancelLabel = 'Cancel',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0B1221] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg border shrink-0 ${
                danger
                  ? 'border-red-500/40 bg-red-950/30 text-red-400'
                  : 'border-[#FF6B00]/40 bg-[#FF6B00]/10 text-[#FF6B00]'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="confirm-dialog-title"
                className="text-base font-bold text-white"
              >
                {title}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed mt-1.5">
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            aria-label="Close confirmation dialog"
            onClick={onCancel}
            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60 ${
              danger
                ? 'bg-red-600 text-white hover:bg-red-500'
                : 'bg-[#FF6B00] text-[#050A14] hover:bg-[#ff7f24]'
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
