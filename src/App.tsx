import React, { useState, useEffect } from 'react';
import { 
  PiggyBank, 
  Wallet, 
  TrendingUp, 
  History, 
  Sliders, 
  Calculator, 
  Award,
  Bell,
  ShieldCheck,
  FolderPlus,
  ExternalLink,
  Database,
  LogIn,
  LogOut,
  User as UserIcon,
  CloudCheck,
  CheckCircle2
} from 'lucide-react';
import { Transaction, BudgetLimit, Asset, ExpenseCategory } from './types';
import FinanceDashboard from './components/FinanceDashboard';
import ExpensesManager from './components/ExpensesManager';
import BudgetGoalSetter from './components/BudgetGoalSetter';
import InvestmentsTracker from './components/InvestmentsTracker';
import CalculatorsTab from './components/CalculatorsTab';
import { auth, loginWithGoogle, logoutUser } from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { 
  saveUserIncome, 
  saveTransaction, 
  deleteTransactionFromDb,
  saveExpenseCategory,
  deleteExpenseCategoryFromDb,
  saveAsset,
  deleteAssetFromDb,
  saveBudgetLimit,
  subscribeToUserData,
  seedInitialUserData
} from './services/databaseService';

// Default initial dataset
const DEFAULT_INCOME = 6500;

const DEFAULT_LIMITS: BudgetLimit[] = [
  { category: 'essenciais', limit: 3500 },
  { category: 'lazer', limit: 1000 },
  { category: 'investimentos', limit: 1500 }
];

const DEFAULT_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  // Essenciais
  { id: 'cat-moradia', name: 'Moradia & Aluguel', pillar: 'essenciais', color: '#10b981', monthlyLimit: 2000 },
  { id: 'cat-alimentacao', name: 'Alimentação & Supermercado', pillar: 'essenciais', color: '#059669', monthlyLimit: 1200 },
  { id: 'cat-contas', name: 'Contas Básicas (Água/Luz/Net)', pillar: 'essenciais', color: '#14b8a6', monthlyLimit: 400 },
  { id: 'cat-transporte', name: 'Transporte & Combustível', pillar: 'essenciais', color: '#0d9488', monthlyLimit: 500 },
  { id: 'cat-saude', name: 'Saúde & Farmácia', pillar: 'essenciais', color: '#0f766e', monthlyLimit: 300 },
  // Lazer
  { id: 'cat-restaurantes', name: 'Restaurantes & Bares', pillar: 'lazer', color: '#f59e0b', monthlyLimit: 400 },
  { id: 'cat-delivery', name: 'Delivery & Lanches', pillar: 'lazer', color: '#d97706', monthlyLimit: 250 },
  { id: 'cat-streaming', name: 'Streaming & Assinaturas', pillar: 'lazer', color: '#b45309', monthlyLimit: 120 },
  { id: 'cat-viagens', name: 'Viagens & Lazer', pillar: 'lazer', color: '#ea580c', monthlyLimit: 500 },
  // Investimentos
  { id: 'cat-acoes', name: 'Ações B3 (Investidor 10)', pillar: 'investimentos', color: '#0ea5e9', monthlyLimit: 800 },
  { id: 'cat-fiis', name: 'Fundos Imobiliários FIIs', pillar: 'investimentos', color: '#0284c7', monthlyLimit: 600 },
  { id: 'cat-crypto', name: 'Criptomoedas', pillar: 'investimentos', color: '#0369a1', monthlyLimit: 200 }
];

const DEFAULT_TRANSACTIONS: Transaction[] = [
  { id: 'tx-1', description: 'Supermercado Mensal', value: 850.00, date: '2026-06-01', category: 'essenciais', categoryId: 'cat-alimentacao', tag: 'Alimentação & Supermercado' },
  { id: 'tx-2', description: 'Aluguel do Imóvel', value: 1800.00, date: '2026-06-01', category: 'essenciais', categoryId: 'cat-moradia', tag: 'Moradia & Aluguel' },
  { id: 'tx-3', description: 'Conta de Energia Elétrica', value: 195.30, date: '2026-06-02', category: 'essenciais', categoryId: 'cat-contas', tag: 'Contas Básicas' },
  { id: 'tx-4', description: 'Assinatura Netflix & Spotify', value: 75.80, date: '2026-06-02', category: 'lazer', categoryId: 'cat-streaming', tag: 'Streaming & Assinaturas' },
  { id: 'tx-5', description: 'Jantar com Amigos', value: 160.00, date: '2026-06-02', category: 'lazer', categoryId: 'cat-restaurantes', tag: 'Restaurantes & Bares' },
  { id: 'tx-6', description: 'Aporte Mensal PETR4', value: 600.00, date: '2026-06-03', category: 'investimentos', categoryId: 'cat-acoes', tag: 'Ações B3' },
  { id: 'tx-7', description: 'Compra de Cotas MXRF11', value: 400.00, date: '2026-06-03', category: 'investimentos', categoryId: 'cat-fiis', tag: 'Fundos Imobiliários FIIs' }
];

const DEFAULT_ASSETS: Asset[] = [
  { 
    id: 'asset-1', 
    symbol: 'PETR4', 
    name: 'Petrobras PN', 
    type: 'acao', 
    quantity: 80, 
    buyPrice: 35.20, 
    currentPrice: 38.45, 
    changePercent: 1.30,
    dividendYield: 15.2,
    pvp: 1.12,
    pl: 4.18,
    investidor10Url: 'https://investidor10.com.br/acoes/petr4/'
  },
  { 
    id: 'asset-2', 
    symbol: 'MXRF11', 
    name: 'Maxi Renda FII', 
    type: 'fii', 
    quantity: 150, 
    buyPrice: 10.15, 
    currentPrice: 10.12, 
    changePercent: -0.29,
    dividendYield: 12.8,
    pvp: 1.01,
    investidor10Url: 'https://investidor10.com.br/fiis/mxrf11/'
  },
  { 
    id: 'asset-3', 
    symbol: 'BTC', 
    name: 'Bitcoin', 
    type: 'crypto', 
    quantity: 0.008, 
    buyPrice: 310000.00, 
    currentPrice: 358400.00, 
    changePercent: 2.45,
    dividendYield: 0,
    investidor10Url: 'https://investidor10.com.br/criptomoedas/bitcoin/'
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'expenses' | 'goals' | 'investments' | 'calculators'>('dashboard');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // States
  const [income, setIncome] = useState<number>(() => {
    const saved = localStorage.getItem('finance_income');
    return saved ? Number(saved) : DEFAULT_INCOME;
  });

  const [limits, setLimits] = useState<BudgetLimit[]>(() => {
    const saved = localStorage.getItem('finance_limits');
    return saved ? JSON.parse(saved) : DEFAULT_LIMITS;
  });

  const [categories, setCategories] = useState<ExpenseCategory[]>(() => {
    const saved = localStorage.getItem('finance_categories');
    return saved ? JSON.parse(saved) : DEFAULT_EXPENSE_CATEGORIES;
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('finance_transactions');
    return saved ? JSON.parse(saved) : DEFAULT_TRANSACTIONS;
  });

  const [assets, setAssets] = useState<Asset[]>(() => {
    const saved = localStorage.getItem('finance_assets');
    return saved ? JSON.parse(saved) : DEFAULT_ASSETS;
  });

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);

      if (currentUser) {
        // Seed initial data if user is new
        await seedInitialUserData(currentUser.uid, {
          income,
          transactions,
          categories,
          assets,
          limits
        });

        // Subscribe to real-time updates from Firestore
        const unsubFirestore = subscribeToUserData(currentUser.uid, {
          onIncome: (newInc) => setIncome(newInc),
          onTransactions: (newTxs) => setTransactions(newTxs),
          onCategories: (newCats) => setCategories(newCats),
          onAssets: (newAssets) => setAssets(newAssets),
          onLimits: (newLims) => setLimits(newLims)
        });

        return () => unsubFirestore();
      }
    });

    return () => unsubscribe();
  }, []);

  // LocalStorage synchronizations
  useEffect(() => {
    localStorage.setItem('finance_income', income.toString());
  }, [income]);

  useEffect(() => {
    localStorage.setItem('finance_limits', JSON.stringify(limits));
  }, [limits]);

  useEffect(() => {
    localStorage.setItem('finance_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('finance_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('finance_assets', JSON.stringify(assets));
  }, [assets]);

  // Handle Income
  const handleUpdateIncome = (newIncome: number) => {
    setIncome(newIncome);
    if (user) {
      saveUserIncome(user.uid, newIncome);
    }
  };

  // Handle limits updating
  const handleUpdateLimit = (category: 'essenciais' | 'lazer' | 'investimentos', newLimit: number) => {
    setLimits(prev => prev.map(lim => lim.category === category ? { ...lim, limit: newLimit } : lim));
    if (user) {
      saveBudgetLimit(user.uid, { category, limit: newLimit });
    }
  };

  // Handle category management
  const handleAddCategory = (newCat: Omit<ExpenseCategory, 'id'>) => {
    const newCategory: ExpenseCategory = {
      ...newCat,
      id: `cat-${Date.now()}`
    };
    setCategories(prev => [...prev, newCategory]);
    if (user) {
      saveExpenseCategory(user.uid, newCategory);
    }
  };

  const handleDeleteCategory = (id: string) => {
    setCategories(prev => prev.filter(c => c.id !== id));
    if (user) {
      deleteExpenseCategoryFromDb(user.uid, id);
    }
  };

  const handleUpdateCategoryLimit = (categoryId: string, newLimit: number) => {
    setCategories(prev => prev.map(c => {
      if (c.id === categoryId) {
        const updated = { ...c, monthlyLimit: newLimit };
        if (user) saveExpenseCategory(user.uid, updated);
        return updated;
      }
      return c;
    }));
  };

  // Handle transactions
  const handleAddTransaction = (newTxData: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = {
      ...newTxData,
      id: `tx-${Date.now()}`
    };
    setTransactions(prev => [...prev, newTx]);
    if (user) {
      saveTransaction(user.uid, newTx);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(tx => tx.id !== id));
    if (user) {
      deleteTransactionFromDb(user.uid, id);
    }
  };

  // Handle assets
  const handleAddAsset = (newAssetData: Omit<Asset, 'id' | 'currentPrice' | 'changePercent'>) => {
    const newAsset: Asset = {
      ...newAssetData,
      id: `asset-${Date.now()}`,
      currentPrice: newAssetData.buyPrice,
      changePercent: 0
    };
    setAssets(prev => [...prev, newAsset]);
    if (user) {
      saveAsset(user.uid, newAsset);
    }
  };

  const handleDeleteAsset = (id: string) => {
    setAssets(prev => prev.filter(a => a.id !== id));
    if (user) {
      deleteAssetFromDb(user.uid, id);
    }
  };

  // Callback to update asset prices from Investidor 10 / backend API
  const handleUpdateAssetPrices = (pricesMap: Record<string, { 
    price: number; 
    changePercent: number; 
    dividendYield?: number; 
    pvp?: number; 
    pl?: number; 
    investidor10Url?: string 
  }>) => {
    setAssets(prev => prev.map(asset => {
      const liveData = pricesMap[asset.symbol.toUpperCase()];
      if (liveData) {
        const updated = {
          ...asset,
          currentPrice: liveData.price,
          changePercent: liveData.changePercent,
          dividendYield: liveData.dividendYield !== undefined ? liveData.dividendYield : asset.dividendYield,
          pvp: liveData.pvp !== undefined ? liveData.pvp : asset.pvp,
          pl: liveData.pl !== undefined ? liveData.pl : asset.pl,
          investidor10Url: liveData.investidor10Url || asset.investidor10Url,
          lastUpdated: new Date().toISOString()
        };
        if (user) {
          saveAsset(user.uid, updated);
        }
        return updated;
      }
      return asset;
    }));
  };

  // Exceeded limits counter
  const categoryTotals = transactions.reduce((acc, tx) => {
    acc[tx.category] = (acc[tx.category] || 0) + tx.value;
    return acc;
  }, { essenciais: 0, lazer: 0, investimentos: 0 } as Record<string, number>);

  const exceededCount = limits.filter(l => categoryTotals[l.category] > l.limit && l.limit > 0).length;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col font-sans selection:bg-emerald-500 selection:text-white" id="main-applet-wrapper">
      
      {/* Main Header */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-40" id="main-app-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="bg-emerald-600 p-2.5 rounded-xl text-white shadow-md shadow-emerald-600/10">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-sans font-black text-slate-900 text-base tracking-tight">FORTUNA</span>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Investidor 10
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-200">
                  <Database className="w-3 h-3 text-emerald-600" />
                  Banco de Dados Ativo
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-medium block">
                Finanças Pessoais, Categorias & Investimentos
              </span>
            </div>
          </div>

          {/* Quick status bar & Auth buttons */}
          <div className="flex items-center gap-3 text-xs font-sans">
            
            {/* Database Sync Status Badge */}
            <div className="hidden md:flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full text-slate-600">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span>{user ? 'Firestore Sincronizado' : 'Banco Conectado'}</span>
            </div>

            {/* Exceeded alerts */}
            {exceededCount > 0 ? (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-full text-rose-600 font-bold animate-pulse">
                <Bell className="w-4 h-4 text-rose-500" />
                <span>{exceededCount} {exceededCount === 1 ? 'meta estourada' : 'metas estouradas'}!</span>
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-full text-emerald-700 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Orçamentos Sob Controle</span>
              </div>
            )}

            {/* Google Authentication */}
            {user ? (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-1 pr-3 rounded-full">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'Usuário'} className="w-6 h-6 rounded-full" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                    {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                  </div>
                )}
                <span className="text-xs font-semibold text-slate-700 max-w-[100px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  onClick={logoutUser}
                  title="Desconectar"
                  className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer p-0.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={loginWithGoogle}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-1.5 rounded-full transition-all shadow-xs cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>Salvar na Nuvem (Google)</span>
              </button>
            )}

          </div>

        </div>
      </header>

      {/* Navigation Bar */}
      <nav className="bg-white/60 border-b border-slate-200/80 py-2.5 sticky top-[61px] z-30 backdrop-blur-md" id="sub-navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex scrollbar-none space-x-1.5 md:space-x-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all font-sans text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>Painel Principal (Cálculos & Métricas)</span>
          </button>

          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all font-sans text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'expenses'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Lançamentos & Categorias</span>
          </button>

          <button
            onClick={() => setActiveTab('goals')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all font-sans text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'goals'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Metas e Alertas de Limite</span>
          </button>

          <button
            onClick={() => setActiveTab('investments')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all font-sans text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'investments'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Award className="w-4 h-4 text-emerald-600" />
            <span>Investidor 10 (Carteira & Cotações)</span>
          </button>

          <button
            onClick={() => setActiveTab('calculators')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all font-sans text-xs font-semibold whitespace-nowrap cursor-pointer ${
              activeTab === 'calculators'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold shadow-xs'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Simuladores Avançados</span>
          </button>
        </div>
      </nav>

      {/* Main Workspace Frame */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 md:py-8" id="application-body-view">
        {activeTab === 'dashboard' && (
          <FinanceDashboard 
            transactions={transactions} 
            limits={limits} 
            assets={assets} 
            income={income} 
            categories={categories}
            onUpdateIncome={handleUpdateIncome} 
            onNavigate={(id) => setActiveTab(id)}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesManager 
            transactions={transactions} 
            categories={categories}
            onAddTransaction={handleAddTransaction} 
            onDeleteTransaction={handleDeleteTransaction} 
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        )}

        {activeTab === 'goals' && (
          <BudgetGoalSetter 
            limits={limits} 
            transactions={transactions} 
            categories={categories}
            onUpdateLimit={handleUpdateLimit} 
            onUpdateCategoryLimit={handleUpdateCategoryLimit}
          />
        )}

        {activeTab === 'investments' && (
          <InvestmentsTracker 
            assets={assets} 
            onAddAsset={handleAddAsset} 
            onDeleteAsset={handleDeleteAsset} 
            onUpdatePrices={handleUpdateAssetPrices} 
          />
        )}

        {activeTab === 'calculators' && (
          <CalculatorsTab />
        )}
      </main>

      {/* Clean Human Footer */}
      <footer className="border-t border-slate-200 bg-white/60 py-6 text-center text-xs text-slate-500 font-sans" id="main-app-footer">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p>© 2026 Fortuna - Gestão Financeira Pessoal com Banco de Dados Firestore e Investidor 10.</p>
          <p className="text-[11px] text-slate-400">
            Dados persistidos com segurança no banco de dados na nuvem, controle por categorias e projeções em tempo real.
          </p>
        </div>
      </footer>

    </div>
  );
}
