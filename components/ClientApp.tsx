'use client';

import dynamic from 'next/dynamic';
import { I18nProvider } from '@/lib/i18n/context';

function AppSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50" aria-busy="true">
      <div className="h-16 bg-white border-b border-slate-200" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 grid grid-cols-1 lg:grid-cols-12 gap-7 animate-pulse">
        <div className="lg:col-span-5 h-[560px] rounded-2xl bg-white border border-slate-200" />
        <div className="lg:col-span-7 h-[560px] rounded-2xl bg-white border border-slate-200" />
      </div>
    </div>
  );
}

// O app depende do localStorage (rascunho, perfis, idioma e tema). Renderizá-lo só no
// cliente evita divergência de hidratação e efeitos que só existem para sincronizar estado.
const ResumeOptimizer = dynamic(() => import('./ResumeOptimizer'), {
  ssr: false,
  loading: AppSkeleton,
});

export function ClientApp() {
  return (
    <I18nProvider>
      <ResumeOptimizer />
    </I18nProvider>
  );
}
