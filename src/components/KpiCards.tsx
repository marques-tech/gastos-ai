import { CreditCard, Repeat, TrendingUp, Tag } from 'lucide-react';
import type { CategorizedTransaction } from '../types/finance';
import {
  computeCategorySummary,
  detectRecurringExpenses,
  formatBRL,
} from '../utils/analytics';

interface KpiCardsProps {
  monthTransactions: CategorizedTransaction[];
  allTransactions: CategorizedTransaction[];
}

export function KpiCards({ monthTransactions, allTransactions }: KpiCardsProps) {
  const total = monthTransactions.reduce((sum, t) => sum + t.amount, 0);
  const count = monthTransactions.length;
  const avgTicket = count > 0 ? total / count : 0;
  const summary = computeCategorySummary(monthTransactions);
  const topCat = summary[0];
  const recurring = detectRecurringExpenses(allTransactions);

  return (
    <section className="kpi-grid" aria-label="Resumo financeiro">
      <article className="kpi-card">
        <div className="kpi-label">
          <span>Total de gastos</span>
          <CreditCard size={15} />
        </div>
        <p className="kpi-value mono">{formatBRL(total)}</p>
        <p className="kpi-meta">{count} lançamentos no período</p>
      </article>

      <article className="kpi-card">
        <div className="kpi-label">
          <span>Maior categoria</span>
          <Tag size={15} />
        </div>
        <p className="kpi-value">{topCat ? topCat.label : '—'}</p>
        <p className="kpi-meta mono">
          {topCat
            ? `${formatBRL(topCat.total)} (${topCat.percentage.toFixed(1)}%)`
            : 'Sem dados'}
        </p>
      </article>

      <article className="kpi-card">
        <div className="kpi-label">
          <span>Ticket médio</span>
          <TrendingUp size={15} />
        </div>
        <p className="kpi-value mono">{formatBRL(avgTicket)}</p>
        <p className="kpi-meta">Média por transação</p>
      </article>

      <article className="kpi-card">
        <div className="kpi-label">
          <span>Recorrentes detectados</span>
          <Repeat size={15} />
        </div>
        <p className="kpi-value mono">{formatBRL(recurring.monthlyTotal)}</p>
        <p className="kpi-meta">
          {recurring.count > 0
            ? `${recurring.count} despesas fixas/assinaturas`
            : 'Importe 2+ meses para detectar'}
        </p>
      </article>
    </section>
  );
}
