/**
 * Interpreta um JSON ainda incompleto (vindo de um stream) e devolve o melhor
 * objeto possível até o ponto recebido.
 *
 * Estratégia: percorre o texto controlando a pilha de objetos/arrays e se está
 * dentro de uma string. Guarda o último ponto "seguro" (onde um valor terminou)
 * e, ao final, fecha o que estiver aberto. Strings de valor incompletas são
 * aproveitadas (o texto aparece na tela conforme a IA escreve); chaves
 * incompletas são descartadas.
 */
export function parsePartialJson(input: string): unknown {
  const text = input.replace(/^\s*```(?:json)?\s*/i, '');

  type Frame = { type: 'obj' | 'arr'; expectKey: boolean };
  const stack: Frame[] = [];
  const closers = () =>
    stack
      .map((f) => (f.type === 'obj' ? '}' : ']'))
      .reverse()
      .join('');

  let inString = false;
  let escaped = false;
  let stringIsKey = false;
  let safeEnd = 0;
  let safeClosers = '';

  const markSafe = (end: number) => {
    safeEnd = end;
    safeClosers = closers();
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') {
        inString = false;
        if (!stringIsKey) markSafe(i + 1);
      }
      continue;
    }

    const top = stack[stack.length - 1];
    switch (ch) {
      case '"':
        inString = true;
        stringIsKey = top?.type === 'obj' && top.expectKey;
        if (stringIsKey) top.expectKey = false;
        break;
      case '{':
        stack.push({ type: 'obj', expectKey: true });
        markSafe(i + 1);
        break;
      case '[':
        stack.push({ type: 'arr', expectKey: false });
        markSafe(i + 1);
        break;
      case '}':
      case ']':
        stack.pop();
        markSafe(i + 1);
        break;
      case ',':
        // O valor anterior (inclusive números e literais) terminou antes da vírgula
        markSafe(i);
        if (top?.type === 'obj') top.expectKey = true;
        break;
    }
  }

  const attempts: string[] = [];
  if (inString && !stringIsKey) {
    // Descarta um escape pela metade no fim (ex: "\" ou "\u00")
    const body = text.replace(/\\(u[0-9a-fA-F]{0,3})?$/, '');
    attempts.push(`${body}"${closers()}`);
  }
  attempts.push(text.slice(0, safeEnd).replace(/,\s*$/, '') + safeClosers);

  for (const candidate of attempts) {
    try {
      return JSON.parse(candidate);
    } catch {
      // tenta o próximo
    }
  }
  return undefined;
}
