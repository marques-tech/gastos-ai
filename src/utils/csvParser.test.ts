import { describe, expect, it } from 'vitest';
import {
  exportCategorizedCsv,
  parseBankCsv,
  parseCurrencyAmount,
  parseDateToIso,
} from './csvParser';
import { SAMPLE_BANK_CSV } from '../data/sampleCsv';

describe('csvParser', () => {
  it('parses Brazilian and ISO date formats', () => {
    expect(parseDateToIso('05/11/2026')).toBe('2026-11-05');
    expect(parseDateToIso('2026-11-05')).toBe('2026-11-05');
    expect(parseDateToIso('1/4/26')).toBe('2026-04-01');
    expect(parseDateToIso('invalid')).toBeNull();
  });

  it('parses Brazilian and US currency amounts', () => {
    expect(parseCurrencyAmount('-R$ 1.234,56')).toBe(-1234.56);
    expect(parseCurrencyAmount('R$ 45,90')).toBe(45.9);
    expect(parseCurrencyAmount('-89.90')).toBe(-89.9);
    expect(parseCurrencyAmount('(120,00)')).toBe(-120);
    expect(parseCurrencyAmount('0,00')).toBeNull();
  });

  it('detects semicolon-delimited Brazilian bank statements and skips income rows', () => {
    const csv = [
      'Data;Histórico;Valor',
      '02/11/2026;Salário Empresa;5500,00',
      '03/11/2026;"Supermercado, Ltda";-312,50',
      '04/11/2026;Uber *Trip;-24,90',
    ].join('\n');

    const result = parseBankCsv(csv);
    expect(result.detectedDelimiter).toBe(';');
    expect(result.transactions).toHaveLength(2);
    expect(result.skippedRows).toBe(1);
    expect(result.transactions[0]).toMatchObject({
      date: '2026-11-03',
      description: 'Supermercado, Ltda',
      amount: 312.5,
    });
  });

  it('parses credit card CSVs where expenses are positive numbers', () => {
    const csv = `date,title,amount\n2026-11-10,iFood *Pizza,78.50\n2026-11-12,Spotify,21.90`;
    const result = parseBankCsv(csv);
    expect(result.transactions).toHaveLength(2);
    expect(result.transactions[0].amount).toBe(78.5);
  });

  it('parses the built-in sample CSV cleanly', () => {
    const result = parseBankCsv(SAMPLE_BANK_CSV);
    expect(result.transactions.length).toBeGreaterThan(30);
    expect(result.skippedRows).toBe(0);
  });

  it('exports categorized transactions back to valid CSV', () => {
    const csv = exportCategorizedCsv([
      {
        id: '1',
        date: '2026-11-10',
        description: 'iFood "Especial"',
        amount: 59.9,
        category: 'alimentacao',
        confidence: 0.92,
        reason: 'Delivery',
        source: 'local',
      },
    ]);
    expect(csv).toContain('Data,Descrição,Categoria,Valor,Origem,Confiança');
    expect(csv).toContain('"iFood ""Especial"""');
    expect(csv).toContain('"Alimentação"');
  });
});
