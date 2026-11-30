import type { CategoryId, CategoryMeta } from '../types/finance';

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  alimentacao: {
    id: 'alimentacao',
    label: 'Alimentação',
    color: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.12)',
  },
  transporte: {
    id: 'transporte',
    label: 'Transporte',
    color: '#0284C7',
    softBg: 'rgba(2, 132, 199, 0.12)',
  },
  moradia: {
    id: 'moradia',
    label: 'Moradia & Contas',
    color: '#0F766E',
    softBg: 'rgba(15, 118, 110, 0.12)',
  },
  saude: {
    id: 'saude',
    label: 'Saúde & Bem-estar',
    color: '#16A34A',
    softBg: 'rgba(22, 163, 74, 0.12)',
  },
  lazer: {
    id: 'lazer',
    label: 'Lazer & Assinaturas',
    color: '#E11D48',
    softBg: 'rgba(225, 29, 72, 0.12)',
  },
  compras: {
    id: 'compras',
    label: 'Compras',
    color: '#EA580C',
    softBg: 'rgba(234, 88, 12, 0.12)',
  },
  educacao: {
    id: 'educacao',
    label: 'Educação',
    color: '#2563EB',
    softBg: 'rgba(37, 99, 235, 0.12)',
  },
  investimentos: {
    id: 'investimentos',
    label: 'Investimentos',
    color: '#059669',
    softBg: 'rgba(5, 150, 105, 0.12)',
  },
  outros: {
    id: 'outros',
    label: 'Outros',
    color: '#64748B',
    softBg: 'rgba(100, 116, 139, 0.12)',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export const VALID_CATEGORY_IDS = new Set<CategoryId>(
  CATEGORY_LIST.map((c) => c.id),
);
