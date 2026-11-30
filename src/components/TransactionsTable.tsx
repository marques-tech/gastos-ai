import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { CATEGORY_LIST } from '../data/categories';
import type { CategorizedTransaction, CategoryId } from '../types/finance';
import { formatBRL, formatShortDate } from '../utils/analytics';
import { exportCategorizedCsv } from '../utils/csvParser';

interface TransactionsTableProps {
  transactions: CategorizedTransaction[];
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (cat: CategoryId | 'all') => void;
  onChangeCategory: (txId: string, newCategory: CategoryId) => void;
}

export function TransactionsTable({
  transactions,
  selectedCategory,
  onSelectCategory,
  onChangeCategory,
}: TransactionsTableProps) {
  const [query, setQuery] = useState('');

  const filtered = transactions.filter((tx) => {
    if (selectedCategory !== 'all' && tx.category !== selectedCategory) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.reason.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExport = () => {
    const csv = exportCategorizedCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gastos-categorizados-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="panel-card" aria-label="Tabela de lançamentos">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Lançamentos categorizados</h2>
          <p className="panel-subtitle">
            {filtered.length} de {transactions.length} transações — ajuste qualquer categoria manualmente
          </p>
        </div>

        <div className="table-controls">
          <div className="search-wrap">
            <Search size={14} />
            <input
              type="text"
              className="text-input"
              placeholder="Buscar estabelecimento..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="select-input"
            aria-label="Filtrar por categoria"
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value as CategoryId | 'all')}
          >
            <option value="all">Todas categorias</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={14} />
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="table-scroll">
        <table className="tx-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Descrição</th>
              <th>Categoria</th>
              <th>Origem</th>
              <th style={{ textAlign: 'right' }}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                  Nenhuma transação encontrada com os filtros atuais.
                </td>
              </tr>
            ) : (
              filtered.map((tx) => (
                <tr key={tx.id}>
                  <td className="mono" style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                    {formatShortDate(tx.date)}
                  </td>
                  <td>
                    <div className="tx-desc">{tx.description}</div>
                    <div className="tx-reason">{tx.reason}</div>
                  </td>
                  <td>
                    <select
                      className="cat-select"
                      aria-label={`Categoria de ${tx.description}`}
                      value={tx.category}
                      onChange={(e) =>
                        onChangeCategory(tx.id, e.target.value as CategoryId)
                      }
                    >
                      {CATEGORY_LIST.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className={`source-badge ${tx.source}`}>
                      {tx.source === 'gemini'
                        ? `Gemini IA · ${Math.round(tx.confidence * 100)}%`
                        : tx.source === 'manual'
                          ? 'Manual'
                          : `Local · ${Math.round(tx.confidence * 100)}%`}
                    </span>
                  </td>
                  <td className="tx-amount mono">{formatBRL(tx.amount)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
