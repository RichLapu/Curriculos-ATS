// Servidor que imita a API do Gemini para os testes E2E: responde em SSE (streaming)
// e em JSON, sem depender de rede nem de chave real.
import { createServer } from 'node:http';

const PORT = Number(process.env.MOCK_GEMINI_PORT || 3999);

const OPTIMIZED = {
  optimizedResume: {
    fullName: 'Lucas Andrade',
    title: 'Desenvolvedor Full-Stack Pleno',
    contact: 'São Paulo, SP | lucas.andrade.dev@email.com | linkedin.com/in/lucasandrade',
    summary:
      'Desenvolvedor Full-Stack com 4 anos de experiência em React, Node.js e PostgreSQL, focado em performance e qualidade.',
    experience: [
      {
        role: 'Desenvolvedor Full-Stack Pleno',
        company: 'Loja Virtual Brasil',
        period: '2022 – Atual',
        bullets: [
          'Desenvolvi o site da loja em React e a API REST em Node.js.',
          'Liderei a migração do banco de dados para PostgreSQL.',
          'Otimizei o carregamento das páginas, reduzindo o tempo em 40%.',
        ],
      },
      {
        role: 'Desenvolvedor Júnior',
        company: 'Agência Pixel',
        period: '2020 – 2022',
        bullets: ['Construí sites para clientes em React e integrei APIs de pagamento.'],
      },
    ],
    projects: [],
    education: [{ degree: 'Análise e Desenvolvimento de Sistemas', institution: 'Fatec', year: '2020' }],
    skills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL', 'Git', 'Docker'],
    certifications: [],
  },
  matchedKeywords: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
  missingKeywords: ['TypeScript', 'Next.js', 'AWS'],
  improvements: ['Bullets com verbos de ação.', 'Seções padronizadas.'],
  rewrites: [
    {
      before: 'Ajudei a diminuir o tempo de carregamento das páginas.',
      after: 'Otimizei o carregamento das páginas, reduzindo o tempo em 40%.',
    },
  ],
};

const KIT = {
  linkedinHeadline: 'Desenvolvedor Full-Stack | React · Node.js · PostgreSQL',
  linkedinAbout: 'Desenvolvedor full-stack com 4 anos de experiência...',
  coverLetter: 'Olá, time de recrutamento!\n\nTenho interesse na vaga de Full-Stack Pleno.',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => resolve(data));
  });
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname.endsWith('/models')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ models: [] }));
  }

  const body = await readBody(req);
  if (req.headers['x-goog-api-key'] !== 'test-key') {
    res.writeHead(400);
    return res.end('{"error":{"status":"INVALID_ARGUMENT","message":"API key not valid. API_KEY_INVALID"}}');
  }

  // Gatilho para testar o caminho de erro: currículo contendo FORCE_UNAVAILABLE
  if (body.includes('FORCE_UNAVAILABLE')) {
    res.writeHead(503);
    return res.end('{"error":{"code":503}}');
  }

  if (url.pathname.endsWith(':streamGenerateContent')) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const text = JSON.stringify(OPTIMIZED, null, 1);
    const size = Math.ceil(text.length / 40);
    for (let i = 0; i < text.length; i += size) {
      const chunk = { candidates: [{ content: { parts: [{ text: text.slice(i, i + size) }] } }] };
      res.write(`data: ${JSON.stringify(chunk)}\r\n\r\n`);
      await sleep(60);
    }
    return res.end();
  }

  if (url.pathname.endsWith(':generateContent')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(KIT) }] } }] }));
  }

  res.writeHead(404);
  res.end();
}).listen(PORT, () => console.log(`mock gemini on ${PORT}`));
