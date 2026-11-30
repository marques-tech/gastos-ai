import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { ApiKeyModal } from './components/ApiKeyModal';
import { ChartsSection } from './components/ChartsSection';
import { Header } from './components/Header';
import { InsightsPanel } from './components/InsightsPanel';
import { KpiCards } from './components/KpiCards';
import { TransactionsTable } from './components/TransactionsTable';
import { UploadZone } from './components/UploadZone';
import {
  buildLocalInsights,
  classifyLocally,
  classifyWithGemini,
} from './services/aiClassifier';
import type {
  CategorizedTransaction,
  CategoryId,
  MonthlyInsight,
  RawTransaction,
} from './types/finance';
import {
  filterByMonth,
  formatMonthLabel,
  getAvailableMonths,
} from './utils/analytics';
import { parseBankCsv } from './utils/csvParser';

const THEME_STORAGE_KEY = 'gastos_ai_theme_v1';
const API_KEY_SESSION_KEY = 'gastos_ai_gemini_key';

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [apiKey, setApiKey] = useState<string>(
    () => sessionStorage.getItem(API_KEY_SESSION_KEY) ?? '',
  );
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);

  const [rawTransactions, setRawTransactions] = useState<RawTransaction[]>([]);
  const [transactions, setTransactions] = useState<CategorizedTransaction[]>([]);
  const [insights, setInsights] = useState<MonthlyInsight[]>([]);
  const [usedModel, setUsedModel] = useState<'gemini' | 'local'>('local');
  const [fileName, setFileName] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');

  const compactFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const runClassification = async (raw: RawTransaction[], keyToUse: string) => {
    setIsLoading(true);
    setStatusNotice('');

    try {
      const result = keyToUse.trim()
        ? await classifyWithGemini(raw, keyToUse)
        : classifyLocally(raw);

      setTransactions(result.transactions);
      setInsights(result.insights);
      setUsedModel(result.usedModel);
      if (result.fallbackReason) {
        setStatusNotice(result.fallbackReason);
      }

      const months = getAvailableMonths(result.transactions);
      setSelectedMonth(months[0] ?? 'all');
      setSelectedCategory('all');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCsvLoaded = async (csvText: string, name: string) => {
    const parsed = parseBankCsv(csvText);
    if (parsed.transactions.length === 0) {
      setStatusNotice(
        'Não encontramos lançamentos de gastos válidos nesse CSV. Verifique se há colunas de Data, Descrição e Valor.',
      );
      return;
    }

    setFileName(name);
    setRawTransactions(parsed.transactions);
    await runClassification(parsed.transactions, apiKey);
  };

  const handleSaveApiKey = async (newKey: string) => {
    setApiKey(newKey);
    if (newKey) {
      sessionStorage.setItem(API_KEY_SESSION_KEY, newKey);
    } else {
      sessionStorage.removeItem(API_KEY_SESSION_KEY);
    }

    if (rawTransactions.length > 0) {
      await runClassification(rawTransactions, newKey);
    }
  };

  const handleManualCategoryChange = (txId: string, newCategory: CategoryId) => {
    setTransactions((prev) => {
      const updated = prev.map((tx) =>
        tx.id === txId
          ? {
              ...tx,
              category: newCategory,
              confidence: 1,
              reason: 'Ajustado manualmente',
              source: 'manual' as const,
            }
          : tx,
      );
      if (usedModel === 'local') {
        setInsights(buildLocalInsights(filterByMonth(updated, selectedMonth)));
      }
      return updated;
    });
  };

  const availableMonths = useMemo(
    () => getAvailableMonths(transactions),
    [transactions],
  );

  const monthTransactions = useMemo(
    () => filterByMonth(transactions, selectedMonth),
    [transactions, selectedMonth],
  );

  const displayedInsights = useMemo(() => {
    if (usedModel === 'gemini') return insights;
    return buildLocalInsights(monthTransactions);
  }, [usedModel, insights, monthTransactions]);

  const hasData = transactions.length > 0;

  return (
    <div className="app-container">
      <Header
        hasApiKey={Boolean(apiKey)}
        usedModel={usedModel}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenApiModal={() => setIsApiModalOpen(true)}
      />

      {statusNotice && (
        <div className="alert-banner" role="alert">
          <span>{statusNotice}</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setStatusNotice('')}
          >
            Fechar
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="loading-card" role="status">
          <div className="spinner" />
          <strong>
            {apiKey
              ? 'Analisando extrato com Gemini 2.5 Flash...'
              : 'Classificando transações...'}
          </strong>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Separando categorias e montando os gráficos do mês
          </span>
        </div>
      ) : !hasData ? (
        <UploadZone onCsvLoaded={handleCsvLoaded} isLoading={isLoading} />
      ) : (
        <>
          {/* Compact Toolbar when data is loaded */}
          <div className="upload-compact-bar">
            <div className="toolbar-left">
              <Calendar size={16} style={{ color: 'var(--text-muted)' }} />
              <select
                className="select-input"
                aria-label="Selecionar mês"
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  setSelectedCategory('all');
                }}
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
                {availableMonths.length > 1 && (
                  <option value="all">Todos os meses ({availableMonths.length})</option>
                )}
              </select>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Arquivo: <strong>{fileName}</strong>
              </span>
            </div>

            <div className="toolbar-right">
              <input
                ref={compactFileInputRef}
                type="file"
                accept=".csv,text/csv"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      handleCsvLoaded(reader.result, file.name);
                    }
                  };
                  reader.readAsText(file, 'utf-8');
                  e.target.value = '';
                }}
              />

              {apiKey && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => runClassification(rawTransactions, apiKey)}
                >
                  <Sparkles size={14} />
                  Reclassificar com IA
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => compactFileInputRef.current?.click()}
              >
                <Upload size={14} />
                Importar outro CSV
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setTransactions([]);
                  setRawTransactions([]);
                  setInsights([]);
                  setFileName('');
                  setSelectedCategory('all');
                }}
                title="Voltar à tela inicial"
              >
                <RefreshCw size={14} />
                Limpar
              </button>
            </div>
          </div>

          <KpiCards
            monthTransactions={monthTransactions}
            allTransactions={transactions}
          />

          <ChartsSection
            transactions={monthTransactions}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />

          <InsightsPanel insights={displayedInsights} usedModel={usedModel} />

          <TransactionsTable
            transactions={monthTransactions}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onChangeCategory={handleManualCategoryChange}
          />
        </>
      )}

      {isApiModalOpen && (
        <ApiKeyModal
          currentKey={apiKey}
          onSave={handleSaveApiKey}
          onClose={() => setIsApiModalOpen(false)}
        />
      )}
    </div>
  );
}
export default App;
