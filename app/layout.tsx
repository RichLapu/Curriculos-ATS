import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Geist, Geist_Mono } from 'next/font/google';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3000');

export const viewport: Viewport = {
  themeColor: '#4f46e5',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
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
  twitter: {
    card: 'summary_large_image',
    title: 'ATSBoost AI — Otimizador de Currículos ATS',
    description:
      'Currículo otimizado para robôs de recrutamento, com score determinístico, PDF e DOCX.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: o script de tema e o idioma da interface ajustam
    // atributos do <html> no navegador antes da hidratação
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}