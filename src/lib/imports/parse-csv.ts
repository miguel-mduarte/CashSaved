// Utilitários genéricos de CSV, compartilhados pelos parsers específicos de banco.

export function splitLines(content: string): string[] {
  return content.split(/\r\n|\r|\n/);
}

// Divide uma linha CSV respeitando aspas duplas e o delimitador informado.
export function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current);

  return result.map((value) => value.trim());
}
