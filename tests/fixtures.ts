import type { StructuredResume } from '@/lib/resume-types';

export const WEAK_RESUME = `João Silva
Programador
Trabalhei com sistemas na empresa X fazendo coisas variadas.
Faculdade de computação.`;

export const STRONG_RESUME = `MARIA SOUZA
Desenvolvedora Full-Stack Sênior
maria.souza@email.com | (11) 98765-4321 | linkedin.com/in/mariasouza | github.com/mariasouza

RESUMO PROFISSIONAL
Desenvolvedora com 8 anos de experiência em aplicações web de alta disponibilidade usando React, Node.js e AWS.

EXPERIÊNCIA PROFISSIONAL
Desenvolvedora Sênior | Empresa Alpha (2021 – Atual)
• Liderei a migração de um monólito para microsserviços em Node.js, reduzindo o tempo de deploy em 60%.
• Implementei pipelines de CI/CD com GitHub Actions para 12 sistemas em produção.
• Otimizei consultas SQL no PostgreSQL, aumentando a performance das APIs em 35%.
• Automatizei testes end-to-end com Playwright, cobrindo 80% dos fluxos críticos.

Desenvolvedora Pleno | Empresa Beta (2018 – 2021)
• Desenvolvi dashboards em React e TypeScript usados por 5000 usuários diários.
• Arquitetei integrações REST com sistemas de pagamento em ambiente crítico.

FORMAÇÃO ACADÊMICA
Bacharelado em Ciência da Computação — USP (2017)

COMPETÊNCIAS TÉCNICAS
React, Next.js, TypeScript, Node.js, PostgreSQL, Docker, AWS, Kubernetes`;

export const SAMPLE_RESUME: StructuredResume = {
  fullName: 'Maria Souza',
  title: 'Desenvolvedora Full-Stack',
  contact: 'maria@email.com | linkedin.com/in/maria',
  summary: 'Desenvolvedora com 8 anos de experiência.',
  skills: ['React', 'Node.js'],
  experience: [
    {
      role: 'Desenvolvedora Sênior',
      company: 'Alpha',
      period: '2021 – Atual',
      bullets: ['Liderei a migração para microsserviços.', 'Reduzi custos em 30%.'],
    },
  ],
  projects: [{ name: 'ATSBoost', stack: 'Next.js', url: 'github.com/maria/ats', description: 'Otimizador.' }],
  education: [{ degree: 'Ciência da Computação', institution: 'USP', year: '2017' }],
  certifications: ['AWS Cloud Practitioner'],
};
