import type { ReactNode } from 'react';
import { Check, Copy, Mail, RefreshCw, Sparkles } from 'lucide-react';
import { useI18n } from '@/lib/i18n/context';
import type { CandidateKit as Kit } from '@/lib/resume-types';
import { LinkedInIcon } from './icons';

export type CopyKind = 'headline' | 'about' | 'cover';

interface KitCardProps {
  icon: ReactNode;
  title: ReactNode;
  content: string;
  copyKey: CopyKind;
  copyLabel: string;
  copiedKey: string | null;
  onCopy: (text: string, key: CopyKind) => void;
  emphasize?: boolean;
}

function KitCard({ icon, title, content, copyKey, copyLabel, copiedKey, onCopy, emphasize }: KitCardProps) {
  const { m } = useI18n();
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
          <span>{copied ? m.kit.copied : copyLabel}</span>
        </button>
      </div>
      <div className="text-sm text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200/80 whitespace-pre-line leading-relaxed">
        {content || m.kit.notGenerated}
      </div>
    </section>
  );
}

interface CandidateKitProps {
  kit: Kit | null | undefined;
  isGenerating: boolean;
  onGenerate: () => void;
  copiedKey: string | null;
  onCopy: (text: string, key: CopyKind) => void;
}

/** Carta e LinkedIn: gerados só quando o usuário pede, para a otimização principal ser mais rápida. */
export function CandidateKit({ kit, isGenerating, onGenerate, copiedKey, onCopy }: CandidateKitProps) {
  const { m } = useI18n();

  if (!kit) {
    return (
      <section className="bg-white rounded-2xl border-2 border-dashed border-indigo-200 p-8 text-center space-y-4 print:hidden">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center gap-0.5">
          <Mail className="w-6 h-6" aria-hidden="true" />
          <LinkedInIcon className="w-5 h-5 text-sky-600" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-slate-900">{m.kit.ctaTitle}</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">{m.kit.ctaBody}</p>
        </div>
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-80 disabled:cursor-wait text-white font-semibold text-sm shadow-sm cursor-pointer"
        >
          {isGenerating ? (
            <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          )}
          {isGenerating ? m.kit.generating : m.kit.generate}
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5 print:hidden">
      <KitCard
        icon={<LinkedInIcon className="w-5 h-5 text-sky-600" />}
        title={
          <>
            {m.kit.headline}
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {kit.linkedinHeadline.length}/220
            </span>
          </>
        }
        content={kit.linkedinHeadline}
        copyKey="headline"
        copyLabel={m.kit.copy}
        copiedKey={copiedKey}
        onCopy={onCopy}
      />
      <KitCard
        icon={<LinkedInIcon className="w-5 h-5 text-sky-600" />}
        title={m.kit.about}
        content={kit.linkedinAbout}
        copyKey="about"
        copyLabel={m.kit.copy}
        copiedKey={copiedKey}
        onCopy={onCopy}
      />
      <KitCard
        icon={<Mail className="w-5 h-5 text-indigo-600" aria-hidden="true" />}
        title={m.kit.cover}
        content={kit.coverLetter}
        copyKey="cover"
        copyLabel={m.kit.copyCover}
        copiedKey={copiedKey}
        onCopy={onCopy}
        emphasize
      />
      <div className="text-center">
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} aria-hidden="true" />
          {isGenerating ? m.kit.generating : m.kit.regenerate}
        </button>
      </div>
    </div>
  );
}
