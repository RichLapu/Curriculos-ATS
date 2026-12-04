import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'ATSBoost AI — Otimizador Inteligente de Currículos para Padrão ATS',
  description:
    'Otimize seu currículo com IA para sistemas de triagem ATS (Gupy, Workday, Greenhouse). Análise determinística em tempo real, tradução PT-BR/EN-US e exportação nativa em PDF e DOCX.',
  keywords: [
    'currículo ATS',
    'otimizador de currículo',
    'inteligência artificial',
    'Gupy',
    'Workday',
    'Next.js',
    'recrutamento tech',
  ],
  openGraph: {
    title: 'ATSBoost AI — Otimizador de Currículos ATS',
    description:
      'Transforme seu currículo para leitura máxima por robôs de recrutamento sem precisar criar conta.',
    type: 'website',
    locale: 'pt_BR',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}