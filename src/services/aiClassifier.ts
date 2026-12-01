import { CATEGORIES, VALID_CATEGORY_IDS } from '../data/categories';
import type {
  CategorizedTransaction,
  CategoryId,
  ClassificationResult,
  MonthlyInsight,
  RawTransaction,
} from '../types/finance';
import { computeCategorySummary, formatBRL } from '../utils/analytics';

interface RuleEntry {
  category: CategoryId;
  keywords: string[];
  reason: string;
}

const LOCAL_RULES: RuleEntry[] = [
  {
    category: 'alimentacao',
    keywords: [
      'ifood', 'rappi', 'uber eats', 'supermercado', 'mercado', 'pao de acucar',
      'carrefour', 'assai', 'atacadao', 'padaria', 'restaurante', 'outback',
      'mcdonalds', 'burger', 'burguer', 'pizza', 'sushi', 'poke', 'cafe',
      'cafeteria', 'starbucks', 'hortifruti', 'acougue', 'lanchonete', 'bar ',
    ],
    reason: 'Estabelecimento de alimentação ou supermercado',
  },
  {
    category: 'transporte',
    keywords: [
      'uber', '99app', '99pop', 'posto', 'shell', 'ipiranga', 'petrobras',
      'combustivel', 'gasolina', 'etanol', 'estacionamento', 'sem parar',
      'veloe', 'pedagio', 'metro', 'bilhete unico', 'onibus', 'azul', 'gol', 'latam',
    ],
    reason: 'Mobilidade, corrida por app ou combustível',
  },
  {
    category: 'moradia',
    keywords: [
      'aluguel', 'condominio', 'iptu', 'enel', 'light', 'cpfl', 'cemig',
      'sabesp', 'comgas', 'energia', 'agua', 'vivo', 'claro', 'tim', 'oi',
      'internet', 'fibra', 'gas ', 'quintoandar',
    ],
    reason: 'Conta residencial, moradia ou telecomunicação',
  },
  {
    category: 'saude',
    keywords: [
      'drogasil', 'drogaria', 'droga raia', 'farmacia', 'pague menos',
      'smart fit', 'bluefit', 'academia', 'unimed', 'amil', 'sulamerica',
      'hospital', 'clinica', 'dentista', 'medico', 'laboratorio', 'fleury', 'exame',
    ],
    reason: 'Farmácia, academia ou cuidados com saúde',
  },
  {
    category: 'lazer',
    keywords: [
      'netflix', 'spotify', 'disney', 'prime video', 'hbo', 'max ', 'youtube',
      'globoplay', 'cinema', 'cinemark', 'ingresso', 'steam', 'playstation',
      'xbox', 'nintendo', 'show', 'teatro', 'viagem', 'airbnb', 'hotel',
    ],
    reason: 'Streaming, entretenimento ou lazer',
  },
  {
    category: 'educacao',
    keywords: [
      'alura', 'udemy', 'coursera', 'rocketseat', 'origamid', 'faculdade',
      'universidade', 'escola', 'curso', 'livro', 'saraiva', 'kindle', 'ingles',
    ],
    reason: 'Curso, plataforma de ensino ou material de estudo',
  },
  {
    category: 'investimentos',
    keywords: [
      'tesouro', 'cdb', 'lci', 'lca', 'b3', 'xp ', 'rico', 'clear', 'nuinvest',
      'btg', 'aporte', 'investimento', 'corretora', 'previdencia',
    ],
    reason: 'Aplicação financeira ou aporte recorrente',
  },
  {
    category: 'compras',
    keywords: [
      'amazon', 'mercado livre', 'mercadolivre', 'shopee', 'shein', 'magalu',
      'magazine luiza', 'americanas', 'kabum', 'zara', 'renner', 'riachuelo',
      'cea', 'nike', 'adidas', 'centauro', 'shopping', 'loja', 'kalunga',
    ],
    reason: 'E-commerce, vestuário ou varejo',
  },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function classifyTransactionLocally(tx: RawTransaction): CategorizedTransaction {
  const norm = normalizeText(tx.description);

  for (const rule of LOCAL_RULES) {
    if (rule.keywords.some((kw) => norm.includes(kw))) {
      return {
        ...tx,
        category: rule.category,
        confidence: 0.91,
        reason: rule.reason,
        source: 'local',
      };
    }
  }

  return {
    ...tx,
    category: 'outros',
    confidence: 0.55,
    reason: 'Sem correspondência direta — revise manualmente ou use Gemini IA',
    source: 'local',
  };
}

export function buildLocalInsights(transactions: CategorizedTransaction[]): MonthlyInsight[] {
  if (transactions.length === 0) return [];

  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  const summary = computeCategorySummary(transactions);
  const top = summary[0];
  const insights: MonthlyInsight[] = [];

  if (top) {
    insights.push({
      title: `${top.label} lidera seus gastos`,
      detail: `Representa ${top.percentage.toFixed(1)}% do total (${formatBRL(top.total)} em ${top.count} lançamentos).`,
      type: top.percentage > 40 ? 'warning' : 'info',
    });
  }

  const delivery = transactions.filter((t) =>
    /ifood|rappi|uber eats|starbucks|restaurante|pizza|burguer|sushi/i.test(t.description),
  );
  if (delivery.length >= 2) {
    const deliveryTotal = delivery.reduce((s, t) => s + t.amount, 0);
    insights.push({
      title: `Delivery e restaurantes: ${formatBRL(deliveryTotal)}`,
      detail: `Foram ${delivery.length} pedidos no período. Reduzir 25% aqui economizaria cerca de ${formatBRL(deliveryTotal * 0.25)}.`,
      type: 'tip',
    });
  }

  const uncategorized = transactions.filter((t) => t.category === 'outros').length;
  if (uncategorized > 0) {
    insights.push({
      title: `${uncategorized} lançamento(s) em "Outros"`,
      detail: 'Conecte sua chave gratuita do Gemini IA para classificação contextual ou ajuste direto na tabela.',
      type: 'info',
    });
  } else {
    const avg = total / transactions.length;
    insights.push({
      title: `Ticket médio de ${formatBRL(avg)}`,
      detail: `Você registrou ${transactions.length} gastos totalizando ${formatBRL(total)} no extrato analisado.`,
      type: 'info',
    });
  }

  return insights.slice(0, 3);
}

export function classifyLocally(rawTransactions: RawTransaction[]): ClassificationResult {
  const transactions = rawTransactions.map(classifyTransactionLocally);
  return {
    transactions,
    insights: buildLocalInsights(transactions),
    usedModel: 'local',
  };
}

interface GeminiStructuredResponse {
  items: Array<{
    id: string;
    category: string;
    confidence: number;
    reason: string;
  }>;
  insights: Array<{
    title: string;
    detail: string;
    type: 'info' | 'warning' | 'tip';
  }>;
}

export async function classifyWithGemini(
  rawTransactions: RawTransaction[],
  apiKey: string,
): Promise<ClassificationResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return classifyLocally(rawTransactions);
  }

  const categoryDescriptions = Object.values(CATEGORIES)
    .map((c) => `- ${c.id}: ${c.label}`)
    .join('\n');

  const compactPayload = rawTransactions.map((t) => ({
    id: t.id,
    date: t.date,
    description: t.description,
    amount: t.amount,
  }));

  const prompt = `Você é um analista financeiro pessoal brasileiro.
Classifique cada transação abaixo em EXATAMENTE uma das categorias permitidas:
${categoryDescriptions}

Além disso, gere 3 insights curtos e práticos em português do Brasil sobre o padrão de gastos (destacando maior categoria, oportunidades de economia ou recorrências).

Transações:
${JSON.stringify(compactPayload)}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(trimmedKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              items: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'STRING' },
                    category: {
                      type: 'STRING',
                      enum: Array.from(VALID_CATEGORY_IDS),
                    },
                    confidence: { type: 'NUMBER' },
                    reason: { type: 'STRING' },
                  },
                  required: ['id', 'category', 'confidence', 'reason'],
                },
              },
              insights: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    title: { type: 'STRING' },
                    detail: { type: 'STRING' },
                    type: { type: 'STRING', enum: ['info', 'warning', 'tip'] },
                  },
                  required: ['title', 'detail', 'type'],
                },
              },
            },
            required: ['items', 'insights'],
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const data = await response.json();
    const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Resposta vazia da Gemini API');
    }

    const parsed = JSON.parse(text) as GeminiStructuredResponse;
    const itemMap = new Map(parsed.items.map((item) => [item.id, item]));

    const transactions: CategorizedTransaction[] = rawTransactions.map((tx) => {
      const match = itemMap.get(tx.id);
      if (match && VALID_CATEGORY_IDS.has(match.category as CategoryId)) {
        return {
          ...tx,
          category: match.category as CategoryId,
          confidence: Math.min(1, Math.max(0, Number(match.confidence) || 0.85)),
          reason: match.reason || 'Classificado via Gemini 2.5 Flash',
          source: 'gemini',
        };
      }
      return classifyTransactionLocally(tx);
    });

    const insights: MonthlyInsight[] =
      Array.isArray(parsed.insights) && parsed.insights.length > 0
        ? parsed.insights.slice(0, 3)
        : buildLocalInsights(transactions);

    return {
      transactions,
      insights,
      usedModel: 'gemini',
    };
  } catch (err) {
    const fallback = classifyLocally(rawTransactions);
    return {
      ...fallback,
      fallbackReason:
        err instanceof Error
          ? `Não foi possível conectar ao Gemini (${err.message}). Usando motor local.`
          : 'Erro ao conectar ao Gemini. Usando motor local.',
    };
  }
}
