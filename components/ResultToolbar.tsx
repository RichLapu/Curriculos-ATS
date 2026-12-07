import type { ComponentType } from 'react';
import { Check, Copy, Download, Edit3, Eye, FileSpreadsheet, GitCompareArrows, Mail } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';

export type ResultTab = 'preview' | 'changes' | 'kit' | 'edit';

const TABS: { id: ResultTab; Icon: ComponentType<{ className?: string }> }[] = [
  { id: 'preview', Icon: Eye },
  { id: 'changes', Icon: GitCompareArrows },
  { id: 'kit', Icon: Mail },
  { id: 'edit', Icon: Edit3 },
];

interface ResultToolbarProps {
  activeTab: ResultTab;
  onTabChange: (tab: ResultTab) => void;
  copied: boolean;
  onCopyText: () => void;
  isExportingDocx: boolean;
  onExportDocx: () => void;
  onPrint: () => void;
  disabled?: boolean;
}

export function ResultToolbar({
  activeTab,
  onTabChange,
  copied,
  onCopyText,
  isExportingDocx,
  onExportDocx,
  onPrint,
  disabled,
}: ResultToolbarProps) {
  const { m } = useI18n();
  const actionClass =
    'flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div
        role="tablist"
        aria-label={m.toolbar.tabsAria}
        className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1"
      >
        {TABS.map(({ id, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={activeTab === id}
            aria-controls="result-panel"
            onClick={() => onTabChange(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            {m.toolbar.tabs[id]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onCopyText}
          disabled={disabled}
          title={m.toolbar.copyTextTitle}
          className={`${actionClass} border border-slate-200 bg-white hover:bg-slate-50 text-slate-700`}
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4 text-slate-500" aria-hidden="true" />
          )}
          <span>{copied ? m.toolbar.copied : m.toolbar.copyText}</span>
        </button>

        <button
          type="button"
          onClick={onExportDocx}
          disabled={disabled || isExportingDocx}
          className={`${actionClass} border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700`}
        >
          <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
          <span>{isExportingDocx ? m.toolbar.docxBusy : m.toolbar.docx}</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          disabled={disabled}
          title={m.toolbar.pdfTitle}
          className={`${actionClass} px-4 bg-slate-900 hover:bg-slate-800 text-white shadow-sm`}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{m.toolbar.pdf}</span>
        </button>
      </div>
    </div>
  );
}
