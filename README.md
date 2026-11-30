# GastosAI — Organizador de Gastos com IA

Aplicação web em **React + TypeScript + Vite** que importa extratos bancários em **CSV**, classifica cada gasto automaticamente por categoria usando **Inteligência Artificial (Google Gemini 2.5 Flash com Structured Output)** ou **modo Demo local**, e gera gráficos interativos do mês.

**Live Demo:** https://marques-tech.github.io/gastos-ai/

---

## Principais funcionalidades

- **Parser de CSV para bancos brasileiros:** detecta automaticamente delimitador (`,` ou `;`), campos com aspas, datas (`DD/MM/YYYY` e `YYYY-MM-DD`) e valores em reais (`-R$ 1.234,56`, `45,90`, `-45.90`). Compatível com extratos de Nubank, Itaú, Inter, C6 e CSVs genéricos.
- **Classificação Híbrida com IA:**
  - **Modo Demo (sem API Key):** motor local determinístico com dicionário de estabelecimentos brasileiros e geração de insights — qualquer recrutador pode testar com 1 clique.
  - **Modo Gemini IA (`gemini-2.5-flash`):** classificação em lote (*batching*) utilizando **Structured Output (`responseMimeType: "application/json"` + `responseSchema`)** para garantir JSON tipado 100% válido, nível de confiança, justificativa e 3 insights financeiros do mês, com fallback automático para o motor local.
- **Gráficos interativos do mês:** gráfico de rosca por categoria (clicável para filtrar a tabela) e gráfico de barras com a evolução diária dos gastos.
- **Detecção de despesas recorrentes:** identifica automaticamente assinaturas e contas fixas quando o extrato possui 2 ou mais meses.
- **Edição manual e exportação:** altere qualquer categoria direto na tabela (os gráficos recalculam em tempo real) e exporte o extrato categorizado em CSV.
- **CI/CD + Testes unitários:** GitHub Actions executa `npm test` (Vitest) e `npm run build` antes de publicar automaticamente no GitHub Pages.

## Stack utilizada

- **Front-end:** React 19, TypeScript (strict), Vite 6, Vanilla CSS (design system com tema claro/escuro)
- **Visualização de dados:** Recharts, Lucide React
- **IA:** Google Gemini API (`gemini-2.5-flash` + JSON Schema Structured Output)
- **Testes & Deploy:** Vitest, GitHub Actions, GitHub Pages

## Como rodar localmente

```bash
git clone https://github.com/marques-tech/gastos-ai.git
cd gastos-ai
npm install
npm run dev
```

### Rodar os testes unitários

```bash
npm test
```

### Build de produção

```bash
npm run build
```

## Estrutura do projeto

```text
src/
├── components/
│   ├── ApiKeyModal.tsx        # Configuração opcional da chave Gemini (sessionStorage)
│   ├── ChartsSection.tsx      # Gráfico de rosca por categoria + barras diárias
│   ├── Header.tsx             # Cabeçalho, status da IA e alternância de tema
│   ├── InsightsPanel.tsx      # Cards de insights gerados pela IA
│   ├── KpiCards.tsx           # KPIs do mês (total, maior categoria, ticket médio, recorrentes)
│   ├── TransactionsTable.tsx  # Busca, filtro, correção manual e exportação CSV
│   └── UploadZone.tsx         # Upload drag-and-drop + extrato de exemplo
├── data/
│   ├── categories.ts          # Metadados e paleta das 9 categorias
│   └── sampleCsv.ts           # Extrato realista de 2 meses para demonstração
├── services/
│   ├── aiClassifier.ts        # Motor híbrido (Gemini Structured Output + fallback local)
│   └── aiClassifier.test.ts   # Testes unitários do classificador e analytics
├── styles/
│   └── index.css              # Design system responsivo com tema claro/escuro
├── types/
│   └── finance.ts             # Tipagens TypeScript de domínio
└── utils/
    ├── analytics.ts           # Agregações mensais, série diária e detecção de recorrentes
    ├── csvParser.ts           # Parser robusto de CSV brasileiro + exportador
    └── csvParser.test.ts      # Testes unitários do parser CSV
```
