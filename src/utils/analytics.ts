import { CATEGORIES } from '../data/categories';
import type { CategorizedTransaction, CategoryId } from '../types/finance';

export interface CategorySummary {
  category: CategoryId;
  label: string;
  color: string;
  total: number;
  count: number;
  percentage: number;
}

export interface DailySpend {
  day: string; // "01".."31"
  fullDate: string;
  total: number;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatMonthLabel(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  if (!year || !month) return yearMonth;
  const date = new Date(year, month - 1, 1);
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatShortDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  if (!month || !day) return isoDate;
  return `${day}/${month}`;
}

export function getAvailableMonths(transactions: CategorizedTransaction[]): string[] {
  const set = new Set<string>();
  for (const tx of transactions) {
    set.add(tx.date.slice(0, 7));
  }
  return Array.from(set).sort().reverse();
}

export function filterByMonth(
  transactions: CategorizedTransaction[],
  month: string,
): CategorizedTransaction[] {
  if (month === 'all') return transactions;
  return transactions.filter((tx) => tx.date.startsWith(month));
}

export function computeCategorySummary(
  transactions: CategorizedTransaction[],
): CategorySummary[] {
  const grandTotal = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  const map = new Map<CategoryId, { total: number; count: number }>();

  for (const tx of transactions) {
    const entry = map.get(tx.category) ?? { total: 0, count: 0 };
    entry.total += tx.amount;
    entry.count += 1;
    map.set(tx.category, entry);
  }

  return Array.from(map.entries())
    .map(([category, stats]) => ({
      category,
      label: CATEGORIES[category].label,
      color: CATEGORIES[category].color,
      total: Number(stats.total.toFixed(2)),
      count: stats.count,
      percentage: grandTotal > 0 ? (stats.total / grandTotal) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function computeDailySeries(
  transactions: CategorizedTransaction[],
): DailySpend[] {
  const byDay = new Map<string, { fullDate: string; total: number }>();

  for (const tx of transactions) {
    const dayKey = tx.date.slice(8, 10);
    const existing = byDay.get(dayKey) ?? { fullDate: tx.date, total: 0 };
    existing.total += tx.amount;
    byDay.set(dayKey, existing);
  }

  return Array.from(byDay.entries())
    .map(([day, info]) => ({
      day,
      fullDate: info.fullDate,
      total: Number(info.total.toFixed(2)),
    }))
    .sort((a, b) => Number(a.day) - Number(b.day));
}

export function detectRecurringExpenses(
  allTransactions: CategorizedTransaction[],
): { count: number; monthlyTotal: number; names: string[] } {
  const grouped = new Map<string, { months: Set<string>; avgAmount: number; sampleName: string }>();

  for (const tx of allTransactions) {
    const norm = tx.description
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\b(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .slice(0, 2)
      .join(' ');

    if (!norm) continue;
    const month = tx.date.slice(0, 7);
    const entry = grouped.get(norm) ?? {
      months: new Set<string>(),
      avgAmount: tx.amount,
      sampleName: tx.description,
    };
    entry.months.add(month);
    entry.avgAmount = (entry.avgAmount + tx.amount) / 2;
    grouped.set(norm, entry);
  }

  const recurring = Array.from(grouped.values()).filter((g) => g.months.size >= 2);
  return {
    count: recurring.length,
    monthlyTotal: recurring.reduce((sum, r) => sum + r.avgAmount, 0),
    names: recurring.map((r) => r.sampleName),
  };
}
