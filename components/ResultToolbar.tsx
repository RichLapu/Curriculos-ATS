import type { ComponentType } from 'react';
import { Check, Copy, Download, Edit3, Eye, FileSpreadsheet, Mail } from 'lucide-react';

export type ResultTab = 'preview' | 'kit' | 'edit';

const TABS: { id: ResultTab; label: string; Icon: ComponentType<{ className?: string }> }[] = [
  { id: 'preview', label: 'Folha A4', Icon: Eye },
  { id: 'kit', label: 'Carta & LinkedIn', Icon: Mail },
  { id: 'edit', label: 'Editar Campos', Icon: Edit3 },
];

interface ResultToolbarProps {
  activeTab: ResultTab;
  onTabChange: (tab: ResultTab) => void;
  copied: boolean;
  onCopyText: () => void;
  isExportingDocx: boolean;
  onExportDocx: () => void;
  onPrint: () => void;
}

export function ResultToolbar({
  activeTab,
  onTabChange,
  copied,
  onCopyText,
  isExportingDocx,
  onExportDocx,
  onPrint,
}: ResultToolbarProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div role="tablist" aria-label="Visualização do resultado" className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1">
        {TABS.map(({ id, label, Icon }) => (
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
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onCopyText}
          title="Copiar texto simples, ideal para colar em formulários de ATS"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4 text-slate-500" aria-hidden="true" />
          )}
          <span>{copied ? 'Copiado!' : 'Texto'}</span>
        </button>

        <button
          type="button"
          onClick={onExportDocx}
          disabled={isExportingDocx}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-60 text-indigo-700 transition-colors cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
          <span>{isExportingDocx ? 'Gerando...' : 'Baixar .DOCX'}</span>
        </button>

        <button
          type="button"
          onClick={onPrint}
          title="Abre a impressão do navegador: escolha “Salvar como PDF”"
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Baixar PDF</span>
        </button>
      </div>
    </div>
  );
}
