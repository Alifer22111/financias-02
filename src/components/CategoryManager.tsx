import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Tag, 
  FolderPlus, 
  Check, 
  X, 
  Sliders, 
  Coins, 
  Gamepad, 
  TrendingUp, 
  AlertCircle 
} from 'lucide-react';
import { ExpenseCategory, TransactionCategory } from '../types';

interface CategoryManagerProps {
  categories: ExpenseCategory[];
  onAddCategory: (newCategory: Omit<ExpenseCategory, 'id'>) => void;
  onDeleteCategory: (id: string) => void;
  onClose?: () => void;
}

const COLOR_PALETTE = [
  '#10b981', // emerald
  '#059669', // dark emerald
  '#14b8a6', // teal
  '#0ea5e9', // sky
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#f59e0b', // amber
  '#ea580c', // orange
  '#ef4444', // red
  '#64748b', // slate
];

export default function CategoryManager({
  categories,
  onAddCategory,
  onDeleteCategory,
  onClose
}: CategoryManagerProps) {
  const [name, setName] = useState('');
  const [pillar, setPillar] = useState<TransactionCategory>('essenciais');
  const [selectedColor, setSelectedColor] = useState(COLOR_PALETTE[0]);
  const [monthlyLimit, setMonthlyLimit] = useState<number | ''>('');
  const [activeTabPillar, setActiveTabPillar] = useState<TransactionCategory | 'todos'>('todos');
  const [errorMsg, setErrorMsg] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Informe o nome da categoria');
      return;
    }

    // Check duplicate
    const exists = categories.some(c => c.name.toLowerCase() === name.trim().toLowerCase());
    if (exists) {
      setErrorMsg('Já existe uma categoria com este nome.');
      return;
    }

    onAddCategory({
      name: name.trim(),
      pillar,
      color: selectedColor,
      monthlyLimit: monthlyLimit === '' ? undefined : Number(monthlyLimit)
    });

    setName('');
    setMonthlyLimit('');
    setErrorMsg('');
  };

  const filteredCategories = categories.filter(c => {
    if (activeTabPillar === 'todos') return true;
    return c.pillar === activeTabPillar;
  });

  const formatCurrency = (val?: number) => {
    if (!val) return 'Sem limite específico';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6" id="category-manager-container">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <FolderPlus className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-sans font-bold text-base text-slate-900">Gerenciar Categorias de Gastos</h3>
            <p className="text-xs text-slate-500 font-sans">
              Crie categorias personalizadas atreladas aos 3 pilares fundamentais.
            </p>
          </div>
        </div>

        {onClose && (
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Form to create new category */}
      <form onSubmit={handleCreate} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-4">
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
          Criar Nova Categoria
        </span>

        {errorMsg && (
          <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 font-semibold">Nome da Categoria</label>
            <input
              type="text"
              required
              placeholder="Ex: Pet Shop, Farmácia, Combustível"
              value={name}
              onChange={(e) => { setName(e.target.value); setErrorMsg(''); }}
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-sans text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 font-semibold">Pilar Principal</label>
            <div className="grid grid-cols-3 gap-1 bg-white p-1 border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setPillar('essenciais')}
                className={`py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all ${
                  pillar === 'essenciais'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Essenciais
              </button>
              <button
                type="button"
                onClick={() => setPillar('lazer')}
                className={`py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all ${
                  pillar === 'lazer'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lazer
              </button>
              <button
                type="button"
                onClick={() => setPillar('investimentos')}
                className={`py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all ${
                  pillar === 'investimentos'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Investimento
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 font-semibold">Teto Orçamentário Mensal (R$ opcional)</label>
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Ex: 400.00"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 font-semibold">Cor de Identificação</label>
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              {COLOR_PALETTE.map((color) => (
                <button
                  type="button"
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  style={{ backgroundColor: color }}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform ${
                    selectedColor === color ? 'scale-125 ring-2 ring-slate-900 ring-offset-1' : 'hover:scale-110'
                  }`}
                >
                  {selectedColor === color && <Check className="w-3 h-3 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Salvar Categoria</span>
        </button>
      </form>

      {/* Listing of categories */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Categorias Existentes ({filteredCategories.length})
          </span>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10px] font-semibold">
            <button
              type="button"
              onClick={() => setActiveTabPillar('todos')}
              className={`px-2 py-1 rounded-md transition-all ${
                activeTabPillar === 'todos' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setActiveTabPillar('essenciais')}
              className={`px-2 py-1 rounded-md transition-all ${
                activeTabPillar === 'essenciais' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Essenciais
            </button>
            <button
              type="button"
              onClick={() => setActiveTabPillar('lazer')}
              className={`px-2 py-1 rounded-md transition-all ${
                activeTabPillar === 'lazer' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Lazer
            </button>
            <button
              type="button"
              onClick={() => setActiveTabPillar('investimentos')}
              className={`px-2 py-1 rounded-md transition-all ${
                activeTabPillar === 'investimentos' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Investimentos
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
          {filteredCategories.map((cat) => {
            const pillarBadge = cat.pillar === 'essenciais' 
              ? { text: 'Essencial', bg: 'bg-emerald-50 text-emerald-700 border-emerald-100' }
              : cat.pillar === 'lazer'
              ? { text: 'Lazer', bg: 'bg-amber-50 text-amber-700 border-amber-100' }
              : { text: 'Investimento', bg: 'bg-sky-50 text-sky-700 border-sky-100' };

            return (
              <div 
                key={cat.id}
                className="bg-white border border-slate-200/80 hover:border-slate-300 p-3 rounded-xl flex items-center justify-between gap-2 transition-all shadow-xs"
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <span 
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: cat.color || '#10b981' }}
                  />
                  <div className="truncate">
                    <span className="text-xs font-bold text-slate-800 block truncate">{cat.name}</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`text-[8.5px] uppercase font-extrabold px-1.5 py-0.2 rounded border ${pillarBadge.bg}`}>
                        {pillarBadge.text}
                      </span>
                      {cat.monthlyLimit && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          Meta: R$ {cat.monthlyLimit}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  className="text-slate-300 hover:text-rose-500 p-1 rounded-lg transition-colors flex-shrink-0"
                  title="Excluir categoria"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
