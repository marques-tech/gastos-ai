import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, Sparkles, Upload } from 'lucide-react';
import { SAMPLE_BANK_CSV } from '../data/sampleCsv';

interface UploadZoneProps {
  onCsvLoaded: (csvText: string, fileName: string) => void;
  isLoading: boolean;
}

export function UploadZone({ onCsvLoaded, isLoading }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onCsvLoaded(reader.result, file.name);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDownloadSample = (e: React.MouseEvent) => {
    e.stopPropagation();
    const blob = new Blob([SAMPLE_BANK_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'extrato-exemplo-gastos-ai.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="upload-section">
      <div
        className={`upload-dropzone ${isDragging ? 'is-dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="upload-icon-wrap">
          <Upload size={22} />
        </div>
        <h2 className="upload-title">Importe seu extrato bancário em CSV</h2>
        <p className="upload-desc">
          Compatível com Nubank, Itaú, Inter, C6 e CSVs com vírgula ou ponto-e-vírgula.
          Seus dados são processados direto no navegador.
        </p>

        <div className="upload-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={isLoading}
            onClick={(e) => {
              e.stopPropagation();
              onCsvLoaded(SAMPLE_BANK_CSV, 'extrato-exemplo.csv');
            }}
          >
            <Sparkles size={15} />
            Testar com extrato de exemplo
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            disabled={isLoading}
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            <FileSpreadsheet size={15} />
            Escolher arquivo CSV
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleDownloadSample}
          >
            <Download size={15} />
            Baixar CSV modelo
          </button>
        </div>
      </div>
    </section>
  );
}
