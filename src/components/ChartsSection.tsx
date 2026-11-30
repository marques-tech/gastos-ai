import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CategorizedTransaction, CategoryId } from '../types/finance';
import {
  computeCategorySummary,
  computeDailySeries,
  formatBRL,
} from '../utils/analytics';

interface ChartsSectionProps {
  transactions: CategorizedTransaction[];
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (cat: CategoryId | 'all') => void;
}

export function ChartsSection({
  transactions,
  selectedCategory,
  onSelectCategory,
}: ChartsSectionProps) {
  const categorySummary = computeCategorySummary(transactions);
  const dailySeries = computeDailySeries(transactions);

  const toggleCategory = (cat: CategoryId) => {
    onSelectCategory(selectedCategory === cat ? 'all' : cat);
  };

  return (
    <section className="charts-grid" aria-label="Gráficos mensais">
      {/* Donut Chart by Category */}
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Gastos por categoria</h2>
            <p className="panel-subtitle">
              Clique em uma categoria para filtrar a tabela
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onSelectCategory('all')}
            >
              Limpar filtro
            </button>
          )}
        </div>

        <div className="donut-layout">
          <div style={{ width: '100%', height: 210 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categorySummary}
                  dataKey="total"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={2}
                  stroke="none"
                  onClick={(entry) => toggleCategory(entry.category as CategoryId)}
                  style={{ cursor: 'pointer' }}
                >
                  {categorySummary.map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={entry.color}
                      opacity={
                        selectedCategory === 'all' || selectedCategory === entry.category
                          ? 1
                          : 0.3
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="chart-tooltip">
                        <div className="chart-tooltip-label">{item.label}</div>
                        <div className="mono">
                          {formatBRL(item.total)} ({item.percentage.toFixed(1)}%)
                        </div>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="category-legend">
            {categorySummary.map((item) => (
              <li key={item.category}>
                <button
                  type="button"
                  className={`legend-item ${selectedCategory === item.category ? 'is-selected' : ''}`}
                  onClick={() => toggleCategory(item.category)}
                >
                  <span className="legend-left">
                    <span
                      className="legend-dot"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="legend-name">{item.label}</span>
                  </span>
                  <span className="legend-values mono">
                    <span>{formatBRL(item.total)}</span>
                    <span className="legend-pct">{item.percentage.toFixed(0)}%</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Daily Spend Bar Chart */}
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Evolução diária no mês</h2>
            <p className="panel-subtitle">
              Total gasto por dia do extrato selecionado
            </p>
          </div>
        </div>

        <div style={{ width: '100%', height: 226 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dailySeries}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                tickFormatter={(d) => `Dia ${d}`}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                tickFormatter={(v) => `R$${v}`}
              />
              <Tooltip
                cursor={{ fill: 'var(--surface-subtle)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="chart-tooltip">
                      <div className="chart-tooltip-label">Dia {item.day}</div>
                      <div className="mono">{formatBRL(item.total)}</div>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="total"
                fill="var(--brand)"
                radius={[6, 6, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
