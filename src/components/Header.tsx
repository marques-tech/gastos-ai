import { KeyRound, Moon, Sparkles, Sun, Wallet } from 'lucide-react';

interface HeaderProps {
  hasApiKey: boolean;
  usedModel: 'gemini' | 'local';
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenApiModal: () => void;
}

export function Header({
  hasApiKey,
  usedModel,
  theme,
  onToggleTheme,
  onOpenApiModal,
}: HeaderProps) {
  const isGeminiActive = hasApiKey && usedModel === 'gemini';

  return (
    <header className="site-header">
      <div className="brand-group">
        <div className="brand-icon" aria-hidden="true">
          <Wallet size={20} />
        </div>
        <div>
          <h1 className="brand-title">GastosAI</h1>
          <p className="brand-subtitle">
            Classificação inteligente de extratos bancários em CSV
          </p>
        </div>
      </div>

      <div className="header-controls">
        <span className={`status-pill ${isGeminiActive ? 'is-gemini' : ''}`}>
          <span className="status-dot" />
          {isGeminiActive ? 'Gemini 2.5 Flash' : hasApiKey ? 'Gemini conectado' : 'Modo Demo (Local)'}
        </span>

        <button type="button" className="btn btn-secondary" onClick={onOpenApiModal}>
          {hasApiKey ? <Sparkles size={15} /> : <KeyRound size={15} />}
          {hasApiKey ? 'Configurar IA' : 'Conectar Gemini IA'}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label="Alternar tema claro e escuro"
          title="Alternar tema"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}
