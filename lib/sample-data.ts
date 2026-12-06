import type { Language } from './resume-types';

/**
 * Exemplo fictício para quem quer testar a ferramenta sem ter um currículo à mão.
 * O texto é propositalmente "cru" (sem métricas, seções fora do padrão) para que
 * a diferença entre o antes e o depois fique evidente.
 */
export const SAMPLE_INPUT: Record<Language, { resume: string; job: string }> = {
  'pt-BR': {
    resume: `Lucas Andrade
Desenvolvedor
lucas.andrade.dev@email.com
São Paulo - SP

Sobre mim
Sou desenvolvedor há 4 anos, gosto de tecnologia e de aprender coisas novas. Trabalho bem em equipe.

Onde trabalhei
Loja Virtual Brasil (2022 - hoje)
Desenvolvedor pleno. Responsável pelo site da loja em React e pela API em Node. Fazia manutenção do sistema de pedidos e ajudava o time de suporte. Participei da mudança do banco para PostgreSQL. Ajudei a diminuir o tempo de carregamento das páginas.

Agência Pixel (2020 - 2022)
Desenvolvedor júnior. Criava sites para clientes em WordPress e depois em React. Fazia integrações com APIs de pagamento.

Estudos
Análise e Desenvolvimento de Sistemas - Fatec (2020)

Conhecimentos
JavaScript, React, Node, SQL, Git, um pouco de Docker`,
    job: `Desenvolvedor(a) Full-Stack Pleno

Requisitos:
- Experiência com React, TypeScript e Next.js
- APIs REST com Node.js
- Banco de dados PostgreSQL
- Docker e pipelines de CI/CD
- Testes automatizados (Jest ou Vitest)
- Conhecimento em AWS é um diferencial`,
  },
  'en-US': {
    resume: `Lucas Andrade
Developer
lucas.andrade.dev@email.com
São Paulo, Brazil

About me
I have been a developer for 4 years, I like technology and learning new things. I work well in teams.

Where I worked
Loja Virtual Brasil (2022 - now)
Mid-level developer. In charge of the store website in React and the API in Node. Did maintenance on the order system and helped the support team. Took part in moving the database to PostgreSQL. Helped reduce page load time.

Agência Pixel (2020 - 2022)
Junior developer. Built websites for clients in WordPress and later in React. Did integrations with payment APIs.

Studies
Systems Analysis and Development - Fatec (2020)

Knowledge
JavaScript, React, Node, SQL, Git, some Docker`,
    job: `Mid-level Full-Stack Developer

Requirements:
- Experience with React, TypeScript and Next.js
- REST APIs with Node.js
- PostgreSQL databases
- Docker and CI/CD pipelines
- Automated tests (Jest or Vitest)
- AWS knowledge is a plus`,
  },
};
