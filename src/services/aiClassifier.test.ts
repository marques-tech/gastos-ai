import { describe, expect, it } from 'vitest';
import { classifyLocally, classifyTransactionLocally } from './aiClassifier';
import { parseBankCsv } from '../utils/csvParser';
import { SAMPLE_BANK_CSV } from '../data/sampleCsv';
import { computeCategorySummary, detectRecurringExpenses } from '../utils/analytics';

describe('aiClassifier & analytics', () => {
  it('categorizes common Brazilian merchants accurately in local mode', () => {
    expect(
      classifyTransactionLocally({
        id: '1',
        date: '2026-11-05',
        description: 'iFood *Sushi Express',
        amount: 89.9,
      }).category,
    ).toBe('alimentacao');

    expect(
      classifyTransactionLocally({
        id: '2',
        date: '2026-11-05',
        description: 'Uber *Trip Aeroporto',
        amount: 68.5,
      }).category,
    ).toBe('transporte');

    expect(
      classifyTransactionLocally({
        id: '3',
        date: '2026-11-05',
        description: 'Enel Energia Elétrica',
        amount: 182.1,
      }).category,
    ).toBe('moradia');

    expect(
      classifyTransactionLocally({
        id: '4',
        date: '2026-11-05',
        description: 'Tesouro Direto Aporte',
        amount: 400,
      }).category,
    ).toBe('investimentos');
  });

  it('produces category summaries and detects recurring expenses across months', () => {
    const parsed = parseBankCsv(SAMPLE_BANK_CSV);
    const result = classifyLocally(parsed.transactions);

    expect(result.usedModel).toBe('local');
    expect(result.insights.length).toBeGreaterThan(0);

    const summary = computeCategorySummary(result.transactions);
    expect(summary[0].category).toBe('moradia');

    const recurring = detectRecurringExpenses(result.transactions);
    expect(recurring.count).toBeGreaterThanOrEqual(4);
  });
});
