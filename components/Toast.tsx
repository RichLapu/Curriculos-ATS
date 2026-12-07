import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type { ToastState } from '@/hooks/useToast';
import { useI18n } from '@/lib/i18n/context';

export function Toast({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  const { m } = useI18n();
  return (
    // A região fica sempre montada para que leitores de tela anunciem cada nova mensagem.
    <div aria-live="polite" role="status" className="fixed bottom-5 right-5 z-50 print:hidden">
      {toast && (
        <div
          key={toast.id}
          className={`flex items-center gap-3 pl-5 pr-3 py-3.5 rounded-xl shadow-lg border text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-slate-900 border-slate-700 text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.msg}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={m.toast.close}
            className="p-1 rounded-md opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
