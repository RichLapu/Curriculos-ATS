# ATSBoost AI — Otimizador de Currículos para Padrão ATS

Aplicação web stateless desenvolvida em **Next.js (App Router)**, **React** e **TypeScript** para analisar, reestruturar e traduzir currículos com Inteligência Artificial, garantindo máxima legibilidade em sistemas de triagem **ATS** (*Applicant Tracking Systems* como Gupy, Workday, Greenhouse e Lever) — sem necessidade de banco de dados ou cadastro.

## Funcionalidades Principais

- **Auditoria ATS Determinística (`lib/ats-scorer.ts`):** Cálculo objetivo e em tempo real de 0 a 100% baseado em 4 pilares (Contato e Links, Seções Padrão, Verbos de Ação/Métricas e Palavras-Chave), agnóstico a quebras de linha de PDF.
- **Leitura de PDF 100% Client-Side (`pdfjs-dist`):** Extração de texto diretamente no navegador do usuário, sem upload de arquivos para o servidor.
- **Otimização & Tradução Bilíngue (PT-BR / EN-US):** Integração com a API do Google Gemini com fallback automático entre modelos e rate limiting por IP.
- **Kit Completo de Candidatura:** Geração automática de **Carta de Apresentação**, **Headline** e seção **Sobre** otimizados para o LinkedIn, além de identificação de palavras-chave ausentes.
- **Exportação Nativa em PDF e `.DOCX`:** Geração de folha A4 limpa em coluna única para impressão PDF e exportação direta em arquivo Word (`.docx`) via biblioteca `docx`.
- **Perfis Locais (`localStorage`):** Armazenamento automático de rascunho e suporte para salvar até 3 versões nomeadas de currículo no navegador.

## Tecnologias Utilizadas

- **Framework:** Next.js 16 (App Router) & React
- **Linguagem:** TypeScript
- **Estilização:** Tailwind CSS & Lucide Icons
- **IA:** Google Gemini API (`gemini-3.5-flash-lite` / `gemini-3.8-flash`)
- **Manipulação de Documentos:** `pdfjs-dist` (leitura PDF) e `docx` (geração Word)

## Como Executar Localmente

1. Clone o repositório e instale as dependências:
   ```bash
   git clone [https://github.com/RichLapu/Curriculos-ATS.git](https://github.com/RichLapu/Curriculos-ATS.git)
   cd Curriculos-ATS
   npm install