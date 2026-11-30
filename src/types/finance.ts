export type CategoryId =
  | 'alimentacao'
  | 'transporte'
  | 'moradia'
  | 'saude'
  | 'lazer'
  | 'compras'
  | 'educacao'
  | 'investimentos'
  | 'outros';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  softBg: string;
}

export interface RawTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // positive value for expense
  isIncome?: boolean;
}

export type ClassificationSource = 'gemini' | 'local' | 'manual';

export interface CategorizedTransaction extends RawTransaction {
  category: CategoryId;
  confidence: number; // 0 to 1
  reason: string;
  source: ClassificationSource;
}

export interface MonthlyInsight {
  title: string;
  detail: string;
  type: 'info' | 'warning' | 'tip';
}

export interface ClassificationResult {
  transactions: CategorizedTransaction[];
  insights: MonthlyInsight[];
  usedModel: 'gemini' | 'local';
  fallbackReason?: string;
}
