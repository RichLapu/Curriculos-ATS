import type { ReactNode } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import type { AnalysisResult } from '@/lib/resume-types';
import { LinkedInIcon } from './icons';

interface KitCardProps {
  icon: ReactNode;
  title: ReactNode;
  content: string;
  copyKey: string;
  copyLabel: string;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  emphasize?: boolean;
}

function KitCard({ icon, title, content, copyKey, copyLabel, copiedKey, onCopy, emphasize }: KitCardProps) {
  const copied = copiedKey === copyKey;
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          {icon}
          {title}
        </h2>
        <button
          type="button"
          onClick={() => onCopy(content, copyKey)}
          disabled={!content}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40 shrink-0 ${
            emphasize
              ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{copied ? 'Copiado!' : copyLabel}</span>
        </button>
      </div>
      <div className="text-sm text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200/80 whitespace-pre-line leading-relaxed">
        {content || 'Conteúdo não gerado. Clique em Otimizar Currículo com IA novamente.'}
      </div>
    </section>
  );
}

interface CandidateKitProps {
  result: AnalysisResult;
  copiedKey: string | null;
  onCopy: (text: string, key: string, label: string) => void;
}

export function CandidateKit({ result, copiedKey, onCopy }: CandidateKitProps) {
  const headline = result.linkedinHeadline || result.optimizedResume.title;
  const about = result.linkedinAbout || result.optimizedResume.summary;

  return (
    <div className="space-y-5 print:hidden">
      <KitCard
        icon={<LinkedInIcon className="w-5 h-5 text-sky-600" />}
        title={
          <>
            Título do LinkedIn (Headline)
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {headline.length}/220
            </span>
          </>
        }
        content={headline}
        copyKey="headline"
        copyLabel="Copiar"
        copiedKey={copiedKey}
        onCopy={(text, key) => onCopy(text, key, 'Headline do LinkedIn')}
      />
      <KitCard
        icon={<LinkedInIcon className="w-5 h-5 text-sky-600" />}
        title={<>Seção &ldquo;Sobre&rdquo; do LinkedIn</>}
        content={about}
        copyKey="about"
        copyLabel="Copiar"
        copiedKey={copiedKey}
        onCopy={(text, key) => onCopy(text, key, 'Resumo do LinkedIn')}
      />
      <KitCard
        icon={<Mail className="w-5 h-5 text-indigo-600" aria-hidden="true" />}
        title="Carta de Apresentação / Mensagem ao Recrutador"
        content={result.coverLetter}
        copyKey="cover"
        copyLabel="Copiar Carta"
        copiedKey={copiedKey}
        onCopy={(text, key) => onCopy(text, key, 'Carta de apresentação')}
        emphasize
      />
    </div>
  );
}
