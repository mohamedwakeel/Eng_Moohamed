import React from 'react';
import { CheckCircle2, Cpu, FileText, Layers, ShieldCheck, X } from 'lucide-react';
import { AppLanguage } from '../sim/types';
import { getAndroidBridge } from '../utils/androidBridge';
import { ElapproLogoMark } from './ElapproLogo';

interface AboutModalProps {
  open: boolean;
  lang: AppLanguage;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, lang, onClose }) => {
  if (!open) return null;
  const isEn = lang === 'en';
  const androidVersion = getAndroidBridge()?.getAppVersion?.() || '1.0.0';

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      dir={isEn ? 'ltr' : 'rtl'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0e1524] border border-slate-700/90 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Brand Header */}
        <div className="relative px-6 pt-6 pb-5 bg-gradient-to-b from-[#131e33] to-[#0e1524] border-b border-slate-800 text-center">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label={isEn ? 'Close' : 'إغلاق'}
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex justify-center mb-3">
            <ElapproLogoMark size={72} className="shadow-xl rounded-2xl" />
          </div>

          <h2 dir="ltr" className="text-xl font-extrabold tracking-[0.16em] text-white">
            ELAP<span className="text-emerald-400">PRO</span>
          </h2>
          <p dir="ltr" className="text-xs font-semibold text-sky-300 mt-1">
            Electrical Design &amp; Simulation
          </p>
          <p dir="ltr" className="text-[11px] font-medium text-slate-400 mt-1">
            Powered by Eng Mohammad
          </p>
        </div>

        {/* Technical Capabilities Summary */}
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-[#121b2e] border border-slate-800 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">
                  {isEn ? 'Real-Time Solver' : 'محرك محاكاة فوري'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">3~ AC &amp; 24V DC</div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#121b2e] border border-slate-800 flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">
                  {isEn ? '20 Symbol Categories' : '20 تصنيف رموز 2D'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">IEC 60617 &amp; ANSI</div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#121b2e] border border-slate-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">
                  {isEn ? 'ISO CAD PDF Export' : 'تصدير PDF هندسي'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">A4 – A0 · ISO 7200</div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#121b2e] border border-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-slate-100 truncate">
                  {isEn ? 'Offline Auto-Save' : 'حفظ تلقائي أوفلاين'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {getAndroidBridge() ? 'Android Room SQLite' : 'IndexedDB'}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isEn ? `Version ${androidVersion}` : `الإصدار ${androidVersion}`}</span>
            </span>
            <span dir="ltr" className="font-mono-num text-slate-500">
              ELAPPRO · Eng Mohammad
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
