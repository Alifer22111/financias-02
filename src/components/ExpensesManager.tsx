import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Calendar, 
  Search, 
  SlidersHorizontal, 
  FolderPlus,
  Coins, 
  Gamepad, 
  TrendingUp, 
  Tag,
  Info,
  CheckCircle,
  X
} from 'lucide-react';
import { Transaction, TransactionCategory, ExpenseCategory } from '../types';
import CategoryManager from './CategoryManager';

interface ExpensesManagerProps {
  transactions: Transaction[];
  categories: ExpenseCategory[];
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onDeleteTransaction: (id: string) => void;
  onAddCategory: (cat: Omit<ExpenseCategory, 'id'>) => void;
  onDeleteCategory: (id: string) => void;
}

export default function ExpensesManager({
  transactions,
  categories,
  onAddTransaction,
  onDeleteTransaction,
  onAddCategory,
  onDeleteCategory
}: ExpensesManagerProps) {
  // Input fields state
  const [description, setDescription] = useState('');
  const [value, setValue] = useState<number | ''>('');
  const [date, setDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  // Pillar is strictly one of the 3 required options:
  const [categoryPillar, setCategoryPillar] = useState<TransactionCategory>('essenciais');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    const firstMatching = categories.find(c => c.pillar === 'essenciais');
    return firstMatching ? firstMatching.id : '';
  });
  const [customTag, setCustomTag] = useState('');

  // Category Manager modal toggle
  const [showCategoryManager, setShowCategoryManager] = useState(false);

  // Filters state
  const [searchFilter, setSearchFilter] = useState('');
  const [pillarFilter, setPillarFilter] = useState<string>('todos');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('todos');
  const [sortKey, setSortKey] = useState<'date' | 'value'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // When changing pillar, select first available category in that pillar
  const handlePillarChange = (newPillar: TransactionCategory) => {
    setCategoryPillar(newPillar);
    const matching = categories.find(c => c.pillar === newPillar);
    if (matching) {
      setSelectedCategoryId(matching.id);
    }
  };

  // When selecting a category, auto-sync its pillar
  const handleCategorySelect = (catId: string) => {
    setSelectedCategoryId(catId);
    const cat = categories.find(c => c.id === catId);
    if (cat) {
      setCategoryPillar(cat.pillar);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !value) return;

    const matchedCategory = categories.find(c => c.id === selectedCategoryId);
    const finalTag = customTag.trim() || (matchedCategory ? matchedCategory.name : 'Geral');

    onAddTransaction({
      description: description.trim(),
      value: Number(value),
      date: date || new Date().toISOString().split('T')[0],
      category: categoryPillar,
      categoryId: selectedCategoryId || undefined,
      tag: finalTag
    });

    setDescription('');
    setValue('');
    setCustomTag('');
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  // Available categories for selected pillar
  const categoriesForPillar = categories.filter(c => c.pillar === categoryPillar);

  // Process filters and sorting
  const filteredTransactions = transactions
    .filter(tx => {
      const matchesSearch = tx.description.toLowerCase().includes(searchFilter.toLowerCase()) || 
                            tx.tag.toLowerCase().includes(searchFilter.toLowerCase());
      const matchesPillar = pillarFilter === 'todos' || tx.category === pillarFilter;
      const matchesCat = selectedCategoryFilter === 'todos' || tx.categoryId === selectedCategoryFilter;
      return matchesSearch && matchesPillar && matchesCat;
    })
    .sort((a, b) => {
      if (sortKey === 'date') {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
      } else {
        return sortOrder === 'asc' ? a.value - b.value : b.value - a.value;
      }
    });

  return (
    <div className="space-y-6" id="expenses-manager-root">
      
      {/* Category Manager Modal / Toggle Box */}
      {showCategoryManager && (
        <div className="relative">
          <CategoryManager 
            categories={categories}
            onAddCategory={onAddCategory}
            onDeleteCategory={onDeleteCategory}
            onClose={() => setShowCategoryManager(false)}
          />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Column: Register Form */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5" id="tx-form-card">
          <div className="flex items-center justify-between">
            <h3 className="font-sans font-bold text-base text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Lançar Despesa ou Investimento
            </h3>

            <button
              type="button"
              onClick={() => setShowCategoryManager(!showCategoryManager)}
              className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{showCategoryManager ? 'Fechar Categorias' : 'Criar Categorias'}</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 font-semibold">Descrição do Lançamento</label>
              <input
                type="text"
                required
                placeholder="Ex: Supermercado, Aluguel, Restaurante, Aporte PETR4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-sans text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 font-semibold">Valor em Reais (R$)</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  placeholder="Ex: 150.00"
                  value={value}
                  onChange={(e) => setValue(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-mono text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 font-semibold">Data</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-2.5 font-mono text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* MANDATORY 3 OPTIONS: Gastos Essenciais, Lazer, Investimentos */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs text-slate-500 font-semibold">
                  Opção Obrigatória de Classificação
                </label>
                <span className="text-[10px] text-slate-400 font-medium">3 Pilares</span>
              </div>
              <div className="grid grid-cols-3 gap-1 bg-[#f8fafc] p-1 border border-slate-200 rounded-xl">
                <button
                  type="button"
                  onClick={() => handlePillarChange('essenciais')}
                  className={`py-2 px-1 text-[10px] font-black uppercase rounded-lg transition-all flex flex-col items-center gap-1 ${
                    categoryPillar === 'essenciais'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Essenciais</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePillarChange('lazer')}
                  className={`py-2 px-1 text-[10px] font-black uppercase rounded-lg transition-all flex flex-col items-center gap-1 ${
                    categoryPillar === 'lazer'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Gamepad className="w-3.5 h-3.5" />
                  <span>Lazer</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePillarChange('investimentos')}
                  className={`py-2 px-1 text-[10px] font-black uppercase rounded-lg transition-all flex flex-col items-center gap-1 ${
                    categoryPillar === 'investimentos'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Investimentos</span>
                </button>
              </div>
            </div>

            {/* USER-CREATED CATEGORIES SELECTOR */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs text-slate-500 font-semibold">Categoria Específica</label>
                <button
                  type="button"
                  onClick={() => setShowCategoryManager(true)}
                  className="text-[10px] text-emerald-600 hover:underline font-semibold"
                >
                  + Nova Categoria
                </button>
              </div>

              <select
                value={selectedCategoryId}
                onChange={(e) => handleCategorySelect(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-sans text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
              >
                {categoriesForPillar.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.monthlyLimit ? `(Meta: R$ ${c.monthlyLimit})` : ''}
                  </option>
                ))}
                {categoriesForPillar.length === 0 && (
                  <option value="">Nenhuma categoria para este pilar</option>
                )}
              </select>
            </div>

            {/* Custom Tag (Optional extra detail) */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 font-semibold">Detalhe / Etiqueta Adicional (Opcional)</label>
              <input
                type="text"
                placeholder="Ex: Cartão de Crédito Nubank, Pix, Mercado Livre"
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2 text-xs font-sans text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-xs font-black py-3 px-4 rounded-xl transition-all shadow-md mt-4 flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Confirmar Lançamento</span>
            </button>
          </form>
        </div>

        {/* Right Column: Detailed Statement & Filters */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between shadow-sm" id="tx-history-card">
          <div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="font-sans font-bold text-base text-slate-900">Extrato Consolidado</h3>
                <p className="text-xs text-slate-400 mt-0.5">Filtre por categoria criada, pilar ou ordene por valores.</p>
              </div>
              
              {/* Controls Bar */}
              <div className="flex flex-wrap items-center gap-2" id="log-filters-container">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Pesquisar..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="bg-[#f8fafc] border border-slate-200 pl-8 pr-3 py-1.5 rounded-lg font-sans text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white w-28 md:w-36 transition-all"
                  />
                </div>

                <select
                  value={pillarFilter}
                  onChange={(e) => setPillarFilter(e.target.value)}
                  className="bg-[#f8fafc] border border-slate-200 px-2.5 py-1.5 rounded-lg font-sans text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                >
                  <option value="todos">Todos Pilares</option>
                  <option value="essenciais">Essenciais</option>
                  <option value="lazer">Lazer</option>
                  <option value="investimentos">Investimentos</option>
                </select>

                <select
                  value={selectedCategoryFilter}
                  onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                  className="bg-[#f8fafc] border border-slate-200 px-2.5 py-1.5 rounded-lg font-sans text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all max-w-[130px]"
                >
                  <option value="todos">Todas Categorias</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>

                <button
                  onClick={() => setSortKey(sortKey === 'date' ? 'value' : 'date')}
                  className="bg-[#f8fafc] hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg font-sans text-xs text-slate-700 hover:text-slate-900 flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                  title="Trocar chave de ordenação"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  <span>{sortKey === 'date' ? 'Data' : 'Valor'}</span>
                </button>

                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="bg-[#f8fafc] hover:bg-slate-100 border border-slate-200 px-2 text-slate-700 font-mono text-xs font-bold hover:text-slate-900 rounded-lg h-8 flex items-center justify-center transition-all cursor-pointer"
                  title="Modificar Ordem"
                >
                  {sortOrder === 'asc' ? '▲ ASC' : '▼ DESC'}
                </button>
              </div>
            </div>

            {/* Transactions list content */}
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl" id="tx-empty-state">
                <p className="font-sans text-xs text-slate-400">Nenhum lançamento corresponde aos filtros selecionados.</p>
                <p className="font-sans text-[11px] text-slate-400 mt-1">
                  Lance novas despesas no formulário lateral para visualizar e calcular orçamentos!
                </p>
              </div>
            ) : (
              <div className="max-h-[500px] overflow-y-auto space-y-2.5 pr-1" id="tx-log-timeline">
                {filteredTransactions.map((tx) => {
                  const colors: Record<string, string> = {
                    essenciais: 'bg-emerald-50 text-emerald-700 border-emerald-100',
                    lazer: 'bg-amber-50 text-amber-700 border-amber-100',
                    investimentos: 'bg-sky-50 text-sky-700 border-sky-100'
                  };
                  const displayCategories: Record<string, string> = {
                    essenciais: 'Essencial',
                    lazer: 'Lazer',
                    investimentos: 'Investimento'
                  };

                  const linkedCategory = categories.find(c => c.id === tx.categoryId);

                  return (
                    <div 
                      key={tx.id} 
                      className="bg-[#f8fafc] hover:bg-slate-50 border border-slate-200/80 p-4 rounded-2xl flex items-center justify-between text-xs font-sans transition-all"
                    >
                      <div className="space-y-1.5 flex-1 pr-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-800 text-sm leading-none">{tx.description}</span>
                          <span className={`text-[8.5px] font-black uppercase px-2 py-0.5 rounded border ${colors[tx.category]}`}>
                            {displayCategories[tx.category]}
                          </span>
                          {linkedCategory && (
                            <span 
                              className="text-[9px] font-bold px-2 py-0.5 rounded-full text-white"
                              style={{ backgroundColor: linkedCategory.color || '#10b981' }}
                            >
                              {linkedCategory.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-slate-400 text-[10.5px]">
                          <span className="font-mono">{tx.date}</span>
                          <span>•</span>
                          <span className="bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-500 font-semibold">
                            {tx.tag}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className={`font-mono font-extrabold text-sm ${
                          tx.category === 'investimentos' ? 'text-sky-600' : 'text-slate-800'
                        }`}>
                          {tx.category === 'investimentos' ? '+' : '-'}{formatCurrency(tx.value)}
                        </span>
                        <button
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg active:scale-90 transition-colors cursor-pointer"
                          title="Remover lançamento no extrato"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-[#f8fafc] p-4 border border-slate-200 rounded-2xl text-[10px] text-slate-500 flex items-start gap-2 mt-5 leading-normal" id="tx-tipbox">
            <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
            <p>
              Ao lançar despesas, você escolhe entre <strong>Gastos Essenciais</strong>, <strong>Lazer</strong> e <strong>Investimentos</strong>, e seleciona a categoria personalizada criada. O sistema sincroniza todos os totais na tela principal onde os cálculos de gastos e investimentos operam juntos.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
