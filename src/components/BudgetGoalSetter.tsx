import React, { useState } from 'react';
import { 
  ShieldAlert, 
  CheckCircle, 
  Sliders, 
  Coins, 
  Gamepad, 
  TrendingUp, 
  AlertTriangle,
  Folder,
  PiggyBank
} from 'lucide-react';
import { BudgetLimit, Transaction, TransactionCategory, ExpenseCategory } from '../types';

interface BudgetGoalSetterProps {
  limits: BudgetLimit[];
  transactions: Transaction[];
  categories: ExpenseCategory[];
  onUpdateLimit: (category: TransactionCategory, newLimit: number) => void;
  onUpdateCategoryLimit?: (categoryId: string, newLimit: number) => void;
}

export default function BudgetGoalSetter({
  limits,
  transactions,
  categories,
  onUpdateLimit,
  onUpdateCategoryLimit
}: BudgetGoalSetterProps) {
  const [editingCategory, setEditingCategory] = useState<TransactionCategory | null>(null);
  const [tempLimit, setTempLimit] = useState<string>('');

  const [editingSubCatId, setEditingSubCatId] = useState<string | null>(null);
  const [tempSubLimit, setTempSubLimit] = useState<string>('');

  // Calculate actual spending per category pillar
  const pillarTotals = transactions.reduce((acc, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.value;
    return acc;
  }, { essenciais: 0, lazer: 0, investimentos: 0 } as Record<TransactionCategory, number>);

  // Calculate spending per specific user-created category
  const subCategoryTotals = transactions.reduce((acc, tx) => {
    if (tx.categoryId) {
      acc[tx.categoryId] = (acc[tx.categoryId] || 0) + tx.value;
    }
    return acc;
  }, {} as Record<string, number>);

  const handleStartEdit = (category: TransactionCategory, currentLimit: number) => {
    setEditingCategory(category);
    setTempLimit(currentLimit.toString());
  };

  const handleSaveEdit = (category: TransactionCategory) => {
    const parsed = Number(tempLimit);
    if (!isNaN(parsed) && parsed >= 0) {
      onUpdateLimit(category, parsed);
    }
    setEditingCategory(null);
  };

  const handleStartEditSubCat = (catId: string, currentLimit?: number) => {
    setEditingSubCatId(catId);
    setTempSubLimit((currentLimit || 0).toString());
  };

  const handleSaveEditSubCat = (catId: string) => {
    const parsed = Number(tempSubLimit);
    if (!isNaN(parsed) && parsed >= 0 && onUpdateCategoryLimit) {
      onUpdateCategoryLimit(catId, parsed);
    }
    setEditingSubCatId(null);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const getPillarDetails = (cat: TransactionCategory) => {
    switch (cat) {
      case 'essenciais':
        return {
          title: 'Gastos Essenciais',
          desc: 'Aluguel, contas básicas, alimentação, transporte, saúde.',
          darkBg: 'bg-emerald-50',
          textColor: 'text-emerald-700',
          borderColor: 'border-emerald-200',
          barColor: 'bg-emerald-600',
          icon: <Coins className="w-5 h-5 text-emerald-600" />
        };
      case 'lazer':
        return {
          title: 'Lazer e Estilo de Vida',
          desc: 'Restaurantes, viagens, streamings, entretenimento.',
          darkBg: 'bg-amber-50',
          textColor: 'text-amber-700',
          borderColor: 'border-amber-200',
          barColor: 'bg-amber-600',
          icon: <Gamepad className="w-5 h-5 text-amber-500" />
        };
      case 'investimentos':
        return {
          title: 'Investimentos & Aportes',
          desc: 'Ações B3, FIIs, Tesouro Direto, Cripto (Investidor 10).',
          darkBg: 'bg-sky-50',
          textColor: 'text-sky-700',
          borderColor: 'border-sky-200',
          barColor: 'bg-sky-600',
          icon: <TrendingUp className="w-5 h-5 text-sky-600" />
        };
    }
  };

  // Find exceeded budgets across pillars
  const exceededPillars = limits.filter(limit => {
    const currentSpent = pillarTotals[limit.category];
    return currentSpent > limit.limit && limit.limit > 0;
  });

  // Find exceeded subcategories
  const exceededSubCats = categories.filter(c => {
    if (!c.monthlyLimit || c.monthlyLimit <= 0) return false;
    const spent = subCategoryTotals[c.id] || 0;
    return spent > c.monthlyLimit;
  });

  return (
    <div className="space-y-6" id="budget-goal-page">
      
      {/* Alert Center Panel */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm" id="budget-notif-box">
        <h3 className="font-sans font-bold text-base text-slate-800 mb-4 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-emerald-600" />
          Central de Alertas & Notificações Orçamentárias
        </h3>

        {exceededPillars.length === 0 && exceededSubCats.length === 0 ? (
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 flex items-start gap-4" id="budget-ok-banner">
            <CheckCircle className="w-6 h-6 text-emerald-600 flex-shrink-0" />
            <div className="space-y-1">
              <span className="font-sans font-bold text-sm text-emerald-800 block">Orçamentos dentro do planejado!</span>
              <p className="font-sans text-xs text-slate-600">
                Parabéns. Nenhum limite de gastos foi ultrapassado até o momento. Mantenha os lançamentos em dia para garantir estabilidade financeira e aportes consistentes.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3" id="budget-scary-alerts">
            {exceededPillars.map((limit) => {
              const diff = pillarTotals[limit.category] - limit.limit;
              const details = getPillarDetails(limit.category);
              return (
                <div 
                  key={limit.category} 
                  className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-4 text-slate-800 shadow-sm"
                >
                  <AlertTriangle className="w-6 h-6 text-rose-500 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1 flex-1">
                    <span className="font-sans font-extrabold text-sm text-rose-800 flex items-center gap-2">
                      ALERTA CRÍTICO: Teto de {details?.title} Ultrapassado!
                    </span>
                    <p className="font-sans text-xs text-slate-600">
                      Você definiu uma meta máxima de <strong>{formatCurrency(limit.limit)}</strong> e já gastou <strong>{formatCurrency(pillarTotals[limit.category])}</strong>.
                    </p>
                    <div className="text-[11px] font-semibold text-rose-700 pt-1">
                      ⚠️ Você gastou <strong className="font-mono">{formatCurrency(diff)}</strong> a mais do que o planejado. Evite novos gastos nesta categoria até o fim do mês!
                    </div>
                  </div>
                </div>
              );
            })}

            {exceededSubCats.map(subCat => {
              const spent = subCategoryTotals[subCat.id] || 0;
              const limit = subCat.monthlyLimit || 0;
              const diff = spent - limit;

              return (
                <div 
                  key={subCat.id}
                  className="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 text-slate-800"
                >
                  <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                  <div className="text-xs space-y-0.5">
                    <span className="font-bold text-rose-800">
                      Subcategoria Ultrapassada: {subCat.name}
                    </span>
                    <p className="text-slate-600">
                      Gasto de <strong>{formatCurrency(spent)}</strong> excedeu o limite fixado de <strong>{formatCurrency(limit)}</strong> (excesso de {formatCurrency(diff)}).
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3 Main Pillars Cards */}
      <div>
        <h4 className="font-sans font-bold text-sm text-slate-900 mb-3">
          Metas dos 3 Pilares Principais
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="budget-setter-cards">
          {limits.map((limit) => {
            const detail = getPillarDetails(limit.category);
            const currentSpent = pillarTotals[limit.category];
            const percent = limit.limit > 0 ? (currentSpent / limit.limit) * 100 : 0;
            const isExceeded = currentSpent > limit.limit && limit.limit > 0;
            const isWarning = percent >= 80 && percent <= 100 && limit.limit > 0;
            const isEditing = editingCategory === limit.category;

            return (
              <div 
                key={limit.category} 
                className={`bg-white border rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 shadow-sm ${
                  isExceeded ? 'border-rose-300 ring-4 ring-rose-50 shadow-md' : 
                  isWarning ? 'border-amber-300 ring-4 ring-amber-50' : 'border-slate-200'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl ${detail?.darkBg}`}>
                        {detail?.icon}
                      </div>
                      <div>
                        <h4 className="font-sans font-bold text-sm text-slate-900">{detail?.title}</h4>
                        <span className="text-[10px] text-slate-400 font-bold block mt-0.5">PILAR PRINCIPAL</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 font-sans leading-relaxed">{detail?.desc}</p>

                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs text-slate-400 font-semibold">Total Consumido</span>
                      <span className="font-mono font-bold text-slate-800 text-sm">
                        {formatCurrency(currentSpent)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center bg-slate-50 p-2.5 border border-slate-200 rounded-xl">
                      <span className="text-xs text-slate-500 font-semibold">Meta de Teto</span>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            className="bg-white border border-slate-300 rounded-lg px-2 py-1 w-24 font-mono font-bold text-xs text-slate-800 text-right focus:outline-none focus:border-emerald-500"
                            value={tempLimit}
                            onChange={(e) => setTempLimit(e.target.value)}
                          />
                          <button
                            onClick={() => handleSaveEdit(limit.category)}
                            className="font-sans font-bold text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded shadow-sm cursor-pointer"
                          >
                            Salvar
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-800">
                            {limit.limit > 0 ? formatCurrency(limit.limit) : 'Sem limite'}
                          </span>
                          <button
                            onClick={() => handleStartEdit(limit.category, limit.limit)}
                            className="text-emerald-600 hover:text-emerald-700 text-xs flex items-center p-1 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Editar orçamento"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {limit.limit > 0 && (
                    <div className="space-y-1.5 pt-2">
                      <div className="flex justify-between text-[10.5px]">
                        <span className="text-slate-400 font-semibold">Consumo</span>
                        <span className={`font-mono font-bold ${
                          isExceeded ? 'text-rose-600' : isWarning ? 'text-amber-600' : 'text-emerald-600'
                        }`}>{percent.toFixed(1)}%</span>
                      </div>

                      <div className="w-full bg-slate-100 h-2.5 border border-slate-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            isExceeded ? 'bg-rose-500' : 
                            isWarning ? 'bg-amber-500' : 
                            'bg-emerald-600'
                          }`}
                          style={{ width: `${Math.min(100, percent)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Subcategories with limits configured */}
      {categories.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-2">
              <Folder className="w-4 h-4 text-emerald-600" />
              Metas por Categoria Específica
            </h4>
            <span className="text-xs text-slate-400 font-mono">
              {categories.length} Categorias cadastradas
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {categories.map(cat => {
              const spent = subCategoryTotals[cat.id] || 0;
              const hasLimit = cat.monthlyLimit && cat.monthlyLimit > 0;
              const percent = hasLimit ? (spent / (cat.monthlyLimit || 1)) * 100 : 0;
              const isOver = hasLimit && spent > (cat.monthlyLimit || 0);

              return (
                <div 
                  key={cat.id}
                  className={`bg-[#f8fafc] border p-3.5 rounded-2xl space-y-2 transition-all ${
                    isOver ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: cat.color || '#10b981' }} 
                      />
                      <span className="font-bold text-xs text-slate-800">{cat.name}</span>
                    </div>

                    <span className="text-[10px] font-mono font-bold text-slate-500">
                      Gasto: {formatCurrency(spent)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1">
                    <span>Limite:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {hasLimit ? formatCurrency(cat.monthlyLimit!) : 'Sem limite'}
                    </span>
                  </div>

                  {hasLimit && (
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${isOver ? 'bg-rose-500' : 'bg-emerald-600'}`}
                        style={{ width: `${Math.min(100, percent)}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
