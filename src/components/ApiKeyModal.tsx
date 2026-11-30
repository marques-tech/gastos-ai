import { useState } from 'react';
import { X } from 'lucide-react';

interface ApiKeyModalProps {
  currentKey: string;
  onSave: (key: string) => void;
  onClose: () => void;
}

export function ApiKeyModal({ currentKey, onSave, onClose }: ApiKeyModalProps) {
  const [value, setValue] = useState(currentKey);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(value.trim());
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="api-modal-title">
        <div className="modal-header">
          <h2 id="api-modal-title" className="modal-title">
            Conectar Google Gemini IA
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <p className="modal-desc">
          O app já funciona 100% no <strong>Modo Demo</strong>. Para classificação contextual com
          <strong> Gemini 2.5 Flash (Structured Output)</strong>, gere uma chave gratuita no{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            Google AI Studio
          </a>
          . A chave fica salva apenas na sessão do seu navegador (<code>sessionStorage</code>).
        </p>

        <form onSubmit={handleSubmit}>
          <div className="modal-field">
            <label htmlFor="gemini-api-key">Gemini API Key</label>
            <input
              id="gemini-api-key"
              type="password"
              placeholder="AIza..."
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="modal-actions">
            {currentKey && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  onSave('');
                  onClose();
                }}
              >
                Desconectar
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              Salvar e usar IA
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
