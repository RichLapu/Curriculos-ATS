# ATSBoost AI: otimizador de currículos para sistemas ATS

[![CI](https://github.com/RichLapu/Curriculos-ATS/actions/workflows/ci.yml/badge.svg)](https://github.com/RichLapu/Curriculos-ATS/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

Aplicação web que analisa, reescreve e traduz currículos com IA para que sejam lidos corretamente por
sistemas de triagem **ATS** (*Applicant Tracking Systems*: Gupy, Workday, Greenhouse, Lever).
Não pede cadastro nem usa banco de dados: tudo que o usuário digita fica no próprio navegador.

**🔗 Demo:** [curriculos-ats.vercel.app](https://curriculos-ats.vercel.app/)

![Tela do ATSBoost AI com o currículo original à esquerda e a folha A4 otimizada à direita](docs/screenshot.png)

## Funcionalidades

- **Score ATS determinístico em tempo real:** nota de 0 a 100 calculada no navegador enquanto você digita,
  dividida em 4 pilares (contato e links, seções padrão, verbos de ação e métricas, aderência à vaga).
  Antes e depois são medidos pelo mesmo algoritmo, e o detalhamento por pilar aparece na tela.
- **Importação de PDF no navegador:** o texto é extraído com `pdf.js` no navegador. O arquivo nunca é
  enviado ao servidor.
- **Reescrita e tradução com IA (PT-BR ⇄ EN-US):** Google Gemini, com fallback automático entre modelos.
- **Kit de candidatura:** carta de apresentação, headline e seção "Sobre" do LinkedIn, além de palavras-chave
  encontradas e ausentes.
- **Exportação:** folha A4 em coluna única para impressão em PDF, arquivo Word `.docx` nativo e texto
  simples pronto para colar em formulários.
- **Edição fina:** todos os campos do currículo gerado podem ser editados antes de exportar.
- **Perfis locais:** rascunho salvo automaticamente e até 3 versões nomeadas no `localStorage`.

## Arquitetura

```mermaid
flowchart LR
    U[Usuário] -->|PDF / texto| B[Navegador]
    B -->|pdf.js + worker local| T[Texto extraído]
    T --> S[Score determinístico<br/>lib/ats-scorer.ts]
    T -->|POST /api/optimize| R[Route Handler]
    R -->|zod: valida e limita tamanho| R
    R -->|rate limit por IP| R
    R -->|prompt com dados delimitados| G[Gemini API<br/>fallback entre modelos]
    G -->|JSON| R
    R -->|zod: valida resposta + recalcula score| B
    B --> E[A4 / PDF · DOCX · Texto · LinkedIn]
```

```
app/
  api/optimize/route.ts   # endpoint: validação, rate limit, IA e score
  opengraph-image.tsx     # imagem de compartilhamento gerada no build
  page.tsx                # entrada (renderiza o app só no cliente)
components/               # UI dividida por responsabilidade (header, input, score, A4, editor...)
hooks/                    # toast, progresso e área de transferência
lib/
  ats-scorer.ts           # algoritmo de pontuação (função pura, testada)
  gemini.ts               # cliente Gemini com fallback (somente servidor)
  prompt.ts               # prompt e instrução de sistema
  schemas.ts              # contratos zod de entrada e da resposta da IA
  rate-limit.ts           # limitador por janela fixa
  pdf-extractor.ts        # reconstrução do texto do PDF por posição X/Y
  docx-generator.ts       # geração do .docx
  resume-text.ts          # conversão para texto simples
  resume-labels.ts        # títulos de seção PT/EN (fonte única para A4, DOCX e texto)
tests/                    # testes unitários (Vitest)
```

## Decisões técnicas

- **Score sem IA.** A nota vem de regras explícitas, e não do modelo, para ser reproduzível e explicável:
  a mesma entrada sempre gera o mesmo resultado. A nota "depois" é mostrada como sai do cálculo, mesmo
  quando é menor que a "antes". É uma heurística própria para comparar versões, não a nota oficial de
  nenhum ATS.
- **Aderência à vaga por palavra inteira.** Os termos da vaga são normalizados (sem acentos, sem pontuação
  de borda, sem palavras genéricas) e comparados como palavras inteiras. Assim `java` não conta em
  `javascript` e `go` não conta em `google`, enquanto `c++`, `c#` e `node.js` são reconhecidos.
- **Extração de PDF por coordenadas.** O `pdf.js` devolve fragmentos soltos. O texto é remontado pela
  posição X/Y, para não quebrar palavras ("Desenvol vedor") nem juntar linhas, e títulos espaçados como
  `E X P E R I Ê N C I A` são normalizados.
- **Resposta da IA validada.** A resposta passa por um schema `zod` tolerante: campos ausentes ou `null`
  viram valores vazios seguros, e tipos errados geram um erro tratado em vez de quebrar a tela.
- **Proteção contra prompt injection.** O texto do usuário vai delimitado por tags, a instrução de sistema
  manda tratá-lo apenas como dados e tentativas de fechar as tags são removidas.
- **Segurança da chave.** A chave do Gemini vai no header `x-goog-api-key`, nunca na URL. As mensagens de
  erro para o usuário não expõem detalhes internos, que ficam só nos logs do servidor.
- **Renderização só no cliente.** O app depende do `localStorage`. Renderizá-lo apenas no cliente
  (`next/dynamic` com `ssr: false`) permite ler o estado salvo já no estado inicial, sem divergência de
  hidratação.

### Limitações conhecidas

- O rate limit é em memória: na Vercel, cada instância serverless tem o seu e ele zera em cold starts.
  Para tráfego real, a troca natural é um store compartilhado (ex: Upstash Redis).
- PDFs escaneados (imagem) não têm camada de texto e precisariam de OCR.

## Como executar localmente

Pré-requisitos: Node.js 22.12+ e uma chave gratuita do [Google AI Studio](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/RichLapu/Curriculos-ATS.git
cd Curriculos-ATS
npm install
cp .env.example .env.local   # preencha GEMINI_API_KEY
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

### Scripts

| Comando             | Descrição                         |
| ------------------- | --------------------------------- |
| `npm run dev`       | servidor de desenvolvimento       |
| `npm run build`     | build de produção                 |
| `npm test`          | testes unitários (Vitest)         |
| `npm run lint`      | ESLint                            |
| `npm run typecheck` | checagem de tipos do TypeScript   |

### Variáveis de ambiente

| Variável               | Obrigatória | Descrição                                                    |
| ---------------------- | ----------- | ------------------------------------------------------------ |
| `GEMINI_API_KEY`       | sim         | chave da API do Gemini                                       |
| `GEMINI_MODELS`        | não         | modelos em ordem de prioridade, separados por vírgula        |
| `RATE_LIMIT_PER_HOUR`  | não         | otimizações por IP a cada hora (padrão: 15)                  |
| `NEXT_PUBLIC_SITE_URL` | não         | URL pública para as tags Open Graph (automática na Vercel)   |

## Deploy na Vercel

1. Importe o repositório na [Vercel](https://vercel.com/new).
2. Em **Settings → Environment Variables**, adicione `GEMINI_API_KEY`.
3. Faça o deploy. A imagem de compartilhamento (`/opengraph-image`) é gerada no build.

## Tecnologias

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zod · Google Gemini API ·
pdf.js · docx · Vitest · GitHub Actions

## Licença

[MIT](LICENSE)
