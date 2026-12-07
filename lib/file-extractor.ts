export type ImportKind = 'pdf' | 'docx' | 'txt';

export function detectImportKind(file: File): ImportKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf';
  if (
    name.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (name.endsWith('.txt') || file.type === 'text/plain') return 'txt';
  return null;
}

/** Normaliza quebras de linha e espaços que os extratores costumam deixar. */
export function cleanExtractedText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t ]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extrai o texto de um currículo inteiramente no navegador.
 * As bibliotecas de PDF e DOCX só são baixadas quando o usuário importa um arquivo.
 */
export async function extractTextFromFile(file: File, kind: ImportKind): Promise<string> {
  if (kind === 'txt') return cleanExtractedText(await file.text());

  if (kind === 'docx') {
    const mammoth = await import('mammoth');
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return cleanExtractedText(value);
  }

  const { extractTextFromPdf } = await import('./pdf-extractor');
  return cleanExtractedText(await extractTextFromPdf(file));
}
