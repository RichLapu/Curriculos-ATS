import type { TextItem } from 'pdfjs-dist/types/src/display/api';

/** Junta letras de títulos espaçados ("E X P E R I Ê N C I A" → "EXPERIÊNCIA"). */
export function collapseSpacedTitles(text: string): string {
  return text.replace(/(?<![\p{L}])(?:[\p{Lu}][ \t]){2,}[\p{Lu}](?![\p{L}])/gu, (match) =>
    match.replace(/[ \t]/g, '')
  );
}

interface PositionedText {
  str: string;
  x: number | null;
  y: number | null;
  width: number;
}

const LINE_BREAK_THRESHOLD = 4;
const WORD_GAP_THRESHOLD = 1.8;

/**
 * Reconstrói o texto de uma página a partir das posições dos fragmentos:
 * - quebra de linha quando o eixo Y muda;
 * - espaço apenas quando há distância real no eixo X (evita "Desenvol vedor").
 */
export function joinPageItems(items: PositionedText[]): string {
  let lastY: number | null = null;
  let lastEndX: number | null = null;
  let pageText = '';

  for (const item of items) {
    if (!item.str) continue;

    if (lastY !== null && item.y !== null && Math.abs(item.y - lastY) > LINE_BREAK_THRESHOLD) {
      pageText += '\n';
      lastEndX = null;
    } else if (
      pageText.length > 0 &&
      !pageText.endsWith('\n') &&
      !pageText.endsWith(' ') &&
      !item.str.startsWith(' ')
    ) {
      const gap = item.x !== null && lastEndX !== null ? item.x - lastEndX : 3;
      if (gap > WORD_GAP_THRESHOLD) pageText += ' ';
    }

    pageText += item.str;
    if (item.y !== null) lastY = item.y;
    if (item.x !== null) lastEndX = item.x + item.width;
  }

  return pageText;
}

let workerReady = false;

/**
 * Extrai o texto de um PDF inteiramente no navegador. O worker do pdf.js é
 * empacotado pelo bundler (sem CDN externa) e o arquivo nunca sai da máquina.
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');

  if (!workerReady) {
    pdfjs.GlobalWorkerOptions.workerPort = new Worker(
      new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url),
      { type: 'module' }
    );
    workerReady = true;
  }

  const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const pdf = await loadingTask.promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    const items: PositionedText[] = content.items
      .filter((item): item is TextItem => 'str' in item)
      .map((item) => ({
        str: item.str,
        x: item.transform?.[4] ?? null,
        y: item.transform?.[5] ?? null,
        width: typeof item.width === 'number' ? item.width : 0,
      }));

    pages.push(joinPageItems(items));
  }

  await loadingTask.destroy();
  return collapseSpacedTitles(pages.join('\n\n')).trim();
}
