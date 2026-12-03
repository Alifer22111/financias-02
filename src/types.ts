/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TransactionCategory = 'essenciais' | 'lazer' | 'investimentos';

export interface ExpenseCategory {
  id: string;
  name: string;
  pillar: TransactionCategory;
  icon?: string;
  color?: string;
  monthlyLimit?: number;
}

export interface Transaction {
  id: string;
  description: string;
  value: number;
  date: string;
  category: TransactionCategory;
  categoryId?: string;
  tag: string;
}

export interface BudgetLimit {
  category: TransactionCategory;
  limit: number;
}

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  type: 'acao' | 'fii' | 'crypto' | 'outro';
  quantity: number;
  buyPrice: number; // Preço médio de aquisição
  currentPrice: number; // Fornecido por API / Investidor 10
  changePercent: number; // Variação diária em %
  dividendYield?: number; // DY 12 meses em %
  pvp?: number; // Preço sobre Valor Patrimonial (P/VP)
  pl?: number; // Preço sobre Lucro (P/L)
  investidor10Url?: string; // Link direto para a página do ativo no Investidor 10
  lastUpdated?: string;
}

export interface ProjectionItem {
  month: number;
  year: number;
  monthlyContribution: number;
  interestEarned: number;
  totalContributed: number;
  totalInterestEarned: number;
  balance: number;
}
