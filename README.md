# ATSBoost AI: otimizador de currículos para sistemas ATS

[![CI](https://github.com/RichLapu/Curriculos-ATS/actions/workflows/ci.yml/badge.svg)](https://github.com/RichLapu/Curriculos-ATS/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

Aplicação web que analisa, reescreve e traduz currículos com IA para que sejam lidos corretamente por
sistemas de triagem **ATS** (*Applicant Tracking Systems*: Gupy, Workday, Greenhouse, Lever).
Não pede cadastro nem usa banco de dados: tudo que o usuário digita fica no próprio navegador.

**🔗 Demo:** [curriculos-ats.vercel.app](https://curriculos-ats.vercel.app/)

![Demonstração do ATSBoost AI: exemplo carregado, folha A4 gerada em streaming, score, antes x depois, carta e LinkedIn e modo escuro](docs/demo.gif)

<sub>Demonstração gravada com a IA simulada dos testes E2E. [Versão em vídeo (MP4)](docs/demo.mp4).</sub>

## Funcionalidades

- **Score ATS determinístico em tempo real:** nota de 0 a 100 calculada no navegador enquanto você digita,
  dividida em 4 pilares (contato e links, seções padrão, verbos de ação e métricas, aderência à vaga).
  Antes e depois são medidos pelo mesmo algoritmo.
- **Dicas ligadas ao score:** cada ponto que falta vira uma sugestão concreta ("faltam métricas",
  "termos da vaga ausentes: TypeScript, AWS...") ordenada pelo impacto estimado na nota.
- **Resultado em streaming:** a folha A4 é preenchida enquanto a IA escreve, em vez de uma espera em branco.
- **Antes x Depois:** os bullets mais reescritos lado a lado, com o verbo de ação e as métricas destacados.
- **Destaque de palavras-chave da vaga:** os termos da vaga aparecem marcados na folha A4, com um anel de
  cobertura (ex: "11 de 21 termos") e a lista do que ainda falta. O destaque não sai na impressão.
- **Importação de PDF e DOCX no navegador:** `pdf.js` e `mammoth` extraem o texto localmente. O arquivo
  nunca é enviado ao servidor.
- **Reescrita e tradução com IA (PT-BR ⇄ EN-US):** Google Gemini, com fallback automático entre modelos.
- **Carta e LinkedIn sob demanda:** carta de apresentação, headline e "Sobre" são gerados num endpoint
  separado só quando o usuário pede, o que deixa a otimização principal mais rápida.
- **Botão "Testar com exemplo":** carrega um currículo fraco e uma vaga para experimentar em um clique.
- **Interface em português e inglês, com modo escuro:** preferências salvas no navegador; a folha A4
  continua clara para refletir o que será impresso.
- **Exportação:** folha A4 em coluna única para impressão em PDF, arquivo Word `.docx` nativo e texto
  simples pronto para colar em formulários.
- **Edição fina e perfis locais:** todos os campos são editáveis; rascunho salvo automaticamente e até 3
  versões nomeadas no `localStorage`.

## Arquitetura

```mermaid
flowchart LR
    U[Usuário] -->|PDF / DOCX / texto| B[Navegador]
    B -->|pdf.js · mammoth| T[Texto extraído]
    T --> S[Score + dicas<br/>lib/ats-scorer.ts]
    T -->|POST /api/optimize| R[Route Handler]
    R -->|zod · rate limit Upstash/memória| R
    R -->|streamGenerateContent SSE| G[Gemini API<br/>fallback entre modelos]
    G -->|trechos JSON| R
    R -->|NDJSON: delta → result| B
    B -->|JSON parcial| A[Folha A4 ao vivo]
    B -->|POST /api/kit sob demanda| K[Carta + LinkedIn]
```

```
app/
  api/optimize/route.ts   # validação, rate limit, streaming da IA e score final
  api/kit/route.ts        # carta e LinkedIn sob demanda
  opengraph-image.tsx     # imagem de compartilhamento gerada no build
components/               # UI dividida por responsabilidade (header, input, score, A4, antes/depois...)
hooks/                    # tema, toast, progresso e área de transferência
lib/
  ats-scorer.ts           # pontuação, checagens e destaque de termos (funções puras, testadas)
  ats-suggestions.ts      # dicas derivadas das checagens do score
  gemini.ts               # cliente Gemini com fallback e streaming (somente servidor)
  sse.ts                  # leitura do stream SSE do Gemini
  stream-protocol.ts      # protocolo NDJSON entre API e navegador
  partial-json.ts         # parser tolerante para renderizar JSON incompleto
  prompt.ts / schemas.ts  # prompts e contratos zod
  rate-limit.ts           # janela fixa em memória ou Upstash Redis (REST)
  api-helpers.ts          # erros com código e logs estruturados em JSON
  i18n/                   # mensagens PT/EN e provider
  file-extractor.ts       # PDF/DOCX/TXT → texto
  docx-generator.ts       # geração do .docx
tests/                    # testes unitários (Vitest)
e2e/                      # testes ponta a ponta (Playwright) com um Gemini falso local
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
- **Streaming com fallback seguro.** A rota usa `streamGenerateContent` e repassa os trechos ao navegador
  em NDJSON. O fallback entre modelos só acontece antes do primeiro byte; o resultado final é validado
  com `zod` e o score recalculado no servidor, então o streaming é só apresentação.
- **Rate limit compartilhado.** Com `UPSTASH_REDIS_REST_*` configurado, o limite usa `INCR` + `PEXPIRE`
  no Redis via REST (funciona em serverless sem conexão persistente); sem elas, cai para memória.
- **Observabilidade.** Cada requisição gera uma linha de log JSON (modelo, latência, tempo até o primeiro
  trecho, scores, código de erro), e eventos de produto vão para o Vercel Analytics, sem conteúdo do
  currículo.
- **Testes E2E sem custo de IA.** O Playwright sobe um servidor que imita a API do Gemini (inclusive SSE
  e erros 503), apontado por `GEMINI_API_BASE`. O fluxo completo roda no CI de forma determinística.
- **Renderização só no cliente.** O app depende do `localStorage`. Renderizá-lo apenas no cliente
  (`next/dynamic` com `ssr: false`) permite ler o estado salvo já no estado inicial, sem divergência de
  hidratação.

### Limitações conhecidas

- Sem Upstash configurado, o rate limit fica em memória por instância serverless.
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
| `npm run test:e2e`  | testes E2E (Playwright, após `npm run build`) |
| `npm run lint`      | ESLint                            |
| `npm run typecheck` | checagem de tipos do TypeScript   |

### Variáveis de ambiente

| Variável               | Obrigatória | Descrição                                                    |
| ---------------------- | ----------- | ------------------------------------------------------------ |
| `GEMINI_API_KEY`       | sim         | chave da API do Gemini                                       |
| `GEMINI_MODELS`        | não         | modelos em ordem de prioridade, separados por vírgula        |
| `RATE_LIMIT_PER_HOUR`  | não         | otimizações por IP a cada hora (padrão: 15)                  |
| `KIT_RATE_LIMIT_PER_HOUR` | não      | gerações de carta/LinkedIn por IP a cada hora (padrão: 20)   |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | não | rate limit compartilhado entre instâncias |
| `NEXT_PUBLIC_SITE_URL` | não         | URL pública para as tags Open Graph (automática na Vercel)   |

## Deploy na Vercel

1. Importe o repositório na [Vercel](https://vercel.com/new).
2. Em **Settings → Environment Variables**, adicione `GEMINI_API_KEY`.
3. (Opcional) Crie um banco Redis no [Upstash](https://upstash.com) e adicione as variáveis
   `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`. Ative o **Analytics** no painel do projeto.
4. Faça o deploy. A imagem de compartilhamento (`/opengraph-image`) é gerada no build.

## Tecnologias

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zod · Google Gemini API ·
pdf.js · mammoth · docx · Upstash Redis · Vercel Analytics · Vitest · Playwright · GitHub Actions

## Licença

[MIT](LICENSE)
