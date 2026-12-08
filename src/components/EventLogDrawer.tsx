import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Trash2, X, XOctagon } from 'lucide-react';
import { LogEntry } from '../sim/types';

interface EventLogDrawerProps {
  open: boolean;
  entries: LogEntry[];
  onClose: () => void;
  onClear: () => void;
}

export const EventLogDrawer: React.FC<EventLogDrawerProps> = ({
  open,
  entries,
  onClose,
  onClear,
}) => {
  if (!open) return null;

  const iconFor = (sev: LogEntry['severity']) => {
    switch (sev) {
      case 'error':
        return <XOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />;
      default:
        return <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/50 backdrop-blur-[2px]">
      <div className="w-full max-w-md h-full bg-[#0d1422] border-l border-slate-800 shadow-2xl flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-100">سجلّ الأحداث والأعطال</h2>
            <span className="text-xs font-mono-num text-slate-400">({entries.length})</span>
          </div>
          <div className="flex items-center gap-2">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>مسح</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="إغلاق السجل"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {entries.length === 0 ? (
            <div className="text-center py-16 text-sm text-slate-500">
              لا توجد أحداث مسجلة بعد. ابدأ تشغيل الدائرة لمراقبة الأحداث.
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className={`p-3 rounded-lg border text-right flex items-start gap-2.5 ${
                  entry.severity === 'error'
                    ? 'bg-red-950/35 border-red-800/60'
                    : entry.severity === 'warning'
                      ? 'bg-amber-950/30 border-amber-800/50'
                      : entry.severity === 'success'
                        ? 'bg-emerald-950/25 border-emerald-800/40'
                        : 'bg-[#121c2e] border-slate-800'
                }`}
              >
                {iconFor(entry.severity)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-xs font-bold text-slate-100">{entry.title}</span>
                    <span className="text-[10.5px] font-mono-num text-slate-400 shrink-0">
                      {entry.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300/90 leading-relaxed">{entry.detail}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex-1" onClick={onClose} />
    </div>
  );
};
