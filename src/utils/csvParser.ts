import { CATEGORIES } from '../data/categories';
import type { CategorizedTransaction, RawTransaction } from '../types/finance';

export interface CsvParseResult {
  transactions: RawTransaction[];
  skippedRows: number;
  detectedDelimiter: ',' | ';';
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function detectDelimiter(headerLine: string): ',' | ';' {
  const semicolons = (headerLine.match(/;/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  return semicolons > commas ? ';' : ',';
}

function parseCsvLine(line: string, delimiter: ',' | ';'): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseDateToIso(raw: string): string | null {
  const clean = raw.trim().replace(/^"|"$/g, '');
  if (!clean) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const brMatch = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (brMatch) {
    const [, d, m, rawYear] = brMatch;
    const year = rawYear.length === 2 ? `20${rawYear}` : rawYear;
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  return null;
}

export function parseCurrencyAmount(raw: string): number | null {
  let clean = raw
    .trim()
    .replace(/^"|"$/g, '')
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '');

  if (!clean) return null;

  // Handle parentheses as negative: (123,45) -> -123,45
  let isNegative = false;
  if (clean.startsWith('(') && clean.endsWith(')')) {
    isNegative = true;
    clean = clean.slice(1, -1);
  } else if (clean.startsWith('-')) {
    isNegative = true;
    clean = clean.slice(1);
  } else if (clean.startsWith('+')) {
    clean = clean.slice(1);
  }

  const hasComma = clean.includes(',');
  const hasDot = clean.includes('.');

  if (hasComma && hasDot) {
    // Whichever appears last is the decimal separator
    if (clean.lastIndexOf(',') > clean.lastIndexOf('.')) {
      clean = clean.replace(/\./g, '').replace(',', '.');
    } else {
      clean = clean.replace(/,/g, '');
    }
  } else if (hasComma) {
    clean = clean.replace(',', '.');
  }

  const parsed = Number.parseFloat(clean);
  if (!Number.isFinite(parsed) || parsed === 0) return null;
  return isNegative ? -parsed : parsed;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map(normalizeHeader);
  for (const candidate of candidates) {
    const idx = normalized.findIndex((h) => h === candidate || h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseBankCsv(csvText: string): CsvParseResult {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return { transactions: [], skippedRows: 0, detectedDelimiter: ',' };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = parseCsvLine(lines[0], delimiter);

  const dateIdx = findColumnIndex(headers, ['data', 'date', 'dt', 'dia']);
  const descIdx = findColumnIndex(headers, [
    'descricao',
    'title',
    'titulo',
    'historico',
    'estabelecimento',
    'lancamento',
    'description',
    'memo',
    'nome',
  ]);
  const amountIdx = findColumnIndex(headers, [
    'valor',
    'amount',
    'quantia',
    'preco',
    'total',
    'debito',
  ]);

  const resolvedDateIdx = dateIdx !== -1 ? dateIdx : 0;
  const resolvedDescIdx = descIdx !== -1 ? descIdx : 1;
  const resolvedAmountIdx = amountIdx !== -1 ? amountIdx : Math.min(2, headers.length - 1);

  const rawParsed: Array<{ date: string; description: string; signedAmount: number }> = [];
  let skippedRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], delimiter);
    const date = parseDateToIso(cols[resolvedDateIdx] ?? '');
    const description = (cols[resolvedDescIdx] ?? '').trim();
    const signedAmount = parseCurrencyAmount(cols[resolvedAmountIdx] ?? '');

    if (!date || !description || signedAmount === null) {
      skippedRows++;
      continue;
    }

    rawParsed.push({ date, description, signedAmount });
  }

  // Some credit card CSVs (like Nubank fatura) export expenses as positive numbers,
  // while bank statements export expenses as negative numbers.
  const hasNegativeValues = rawParsed.some((r) => r.signedAmount < 0);

  const transactions: RawTransaction[] = [];
  for (let i = 0; i < rawParsed.length; i++) {
    const row = rawParsed[i];
    if (hasNegativeValues && row.signedAmount > 0) {
      // Positive entry in a bank statement with negative outflows is income/credit; skip from expenses
      skippedRows++;
      continue;
    }

    transactions.push({
      id: `tx-${i + 1}-${row.date}`,
      date: row.date,
      description: row.description,
      amount: Math.abs(row.signedAmount),
    });
  }

  return { transactions, skippedRows, detectedDelimiter: delimiter };
}

export function exportCategorizedCsv(transactions: CategorizedTransaction[]): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = 'Data,Descrição,Categoria,Valor,Origem,Confiança';
  const rows = transactions.map((t) =>
    [
      t.date,
      escape(t.description),
      escape(CATEGORIES[t.category].label),
      t.amount.toFixed(2),
      t.source,
      `${Math.round(t.confidence * 100)}%`,
    ].join(','),
  );
  return [header, ...rows].join('\n');
}
