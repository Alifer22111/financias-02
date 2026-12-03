import React, { useState, useMemo } from 'react';
import { 
  PiggyBank, 
  TrendingUp, 
  Wallet, 
  Layers,
  Sparkles, 
  ChevronRight, 
  TrendingDown, 
  ShieldAlert,
  Calendar,
  Award,
  ExternalLink,
  Flame,
  Percent,
  Sliders,
  CheckCircle,
  HelpCircle,
  Clock,
  Coins,
  Gamepad,
  RefreshCw,
  Scale
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell,
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie,
  AreaChart,
  Area
} from 'recharts';
import { Transaction, BudgetLimit, Asset, ExpenseCategory } from '../types';

interface FinanceDashboardProps {
  transactions: Transaction[];
  limits: BudgetLimit[];
  assets: Asset[];
  income: number;
  categories: ExpenseCategory[];
  onUpdateIncome: (newIncome: number) => void;
  onNavigate: (tabId: 'dashboard' | 'expenses' | 'goals' | 'investments' | 'calculators') => void;
}

export default function FinanceDashboard({
  transactions,
  limits,
  assets,
  income,
  categories,
  onUpdateIncome,
  onNavigate
}: FinanceDashboardProps) {
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [tempIncome, setTempIncome] = useState<string>(income.toString());

  // Unified Calculator state right on the main screen
  const [calcTab, setCalcTab] = useState<'all' | 'despesas' | 'investimentos'>('all');
  
  // Interactive simulator sliders on the main screen
  const [simCutLazerPercent, setSimCutLazerPercent] = useState<number>(20);
  const [simAnnualRate, setSimAnnualRate] = useState<number>(11.5);
  const [simYearsHorizon, setSimYearsHorizon] = useState<number>(10);
  const [customMonthlyAporte, setCustomMonthlyAporte] = useState<number | null>(null);

  // 1. Calculations for transactions & spending
  const totals = useMemo(() => {
    let essenciais = 0;
    let lazer = 0;
    let investimentos = 0;

    transactions.forEach(t => {
      if (t.category === 'essenciais') essenciais += t.value;
      if (t.category === 'lazer') lazer += t.value;
      if (t.category === 'investimentos') investimentos += t.value;
    });

    const totalDespesas = essenciais + lazer; // Gastos reais
    const totalSpent = essenciais + lazer + investimentos;
    const remainingBalance = income - totalSpent;
    const savingsRate = income > 0 ? ((income - totalDespesas) / income) * 100 : 0;

    return {
      essenciais,
      lazer,
      investimentos,
      totalDespesas,
      totalSpent,
      remainingBalance,
      savingsRate
    };
  }, [transactions, income]);

  // 2. Asset portfolio value & Investidor 10 data
  const portfolioStats = useMemo(() => {
    let totalCost = 0;
    let totalCurrent = 0;
    let totalDividendsAnnual = 0;

    assets.forEach(asset => {
      const price = asset.currentPrice || asset.buyPrice;
      const cost = asset.quantity * asset.buyPrice;
      const current = asset.quantity * price;
      totalCost += cost;
      totalCurrent += current;
      if (asset.dividendYield && asset.dividendYield > 0) {
        totalDividendsAnnual += current * (asset.dividendYield / 100);
      }
    });

    const profit = totalCurrent - totalCost;
    const yieldPercent = totalCost > 0 ? (profit / totalCost) * 100 : 0;
    const averageDy = totalCurrent > 0 ? (totalDividendsAnnual / totalCurrent) * 100 : 0;
    const monthlyPassiveIncome = totalDividendsAnnual / 12;

    return {
      totalCost,
      totalCurrent,
      profit,
      yieldPercent,
      totalDividendsAnnual,
      averageDy,
      monthlyPassiveIncome
    };
  }, [assets]);

  // 3. Burn Rate & Projection of Expenses to Month-End
  const burnRateStats = useMemo(() => {
    const today = new Date();
    const dayOfMonth = Math.max(1, today.getDate());
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const daysRemaining = Math.max(0, daysInMonth - dayOfMonth);

    const dailyBurnRate = totals.totalDespesas / dayOfMonth;
    const projectedMonthEndExpenses = dailyBurnRate * daysInMonth;
    const projectedRemainingCash = income - (projectedMonthEndExpenses + totals.investimentos);

    return {
      dayOfMonth,
      daysInMonth,
      daysRemaining,
      dailyBurnRate,
      projectedMonthEndExpenses,
      projectedRemainingCash
    };
  }, [totals, income]);

  // 4. Calculations: First Million & Financial Independence (Connected to Live Assets)
  const effectiveMonthlyAporte = customMonthlyAporte !== null 
    ? customMonthlyAporte 
    : (totals.investimentos > 0 ? totals.investimentos : 1000);

  const millionProjection = useMemo(() => {
    const TARGET = 1000000;
    const monthlyRate = Math.pow(1 + simAnnualRate / 100, 1 / 12) - 1;
    let currentBalance = portfolioStats.totalCurrent;
    let months = 0;
    const maxMonths = 720; // 60 years cap

    const projectionData = [
      {
        year: 0,
        total: Math.round(currentBalance),
        contributed: Math.round(currentBalance)
      }
    ];

    let totalContributed = currentBalance;

    while (currentBalance < TARGET && months < maxMonths) {
      months++;
      const interestEarned = currentBalance * monthlyRate;
      currentBalance += interestEarned + effectiveMonthlyAporte;
      totalContributed += effectiveMonthlyAporte;

      if (months % 12 === 0 || currentBalance >= TARGET) {
        const yearIndex = Math.ceil(months / 12);
        projectionData.push({
          year: yearIndex,
          total: Math.round(Math.min(currentBalance, 2500000)),
          contributed: Math.round(totalContributed)
        });
      }
    }

    const years = (months / 12).toFixed(1);
    const progressPercent = Math.min(100, (portfolioStats.totalCurrent / TARGET) * 100);

    return {
      months,
      years,
      progressPercent,
      projectionData,
      totalContributed: Math.round(totalContributed),
      totalInterest: Math.max(0, Math.round(currentBalance - totalContributed))
    };
  }, [portfolioStats.totalCurrent, effectiveMonthlyAporte, simAnnualRate]);

  // 5. Savings Optimization Simulator
  const potentialSavingsFromLazer = useMemo(() => {
    const savedAmountMonthly = totals.lazer * (simCutLazerPercent / 100);
    // Compound interest of saving this extra amount over 5 years
    const monthlyRate = Math.pow(1 + simAnnualRate / 100, 1 / 12) - 1;
    let accumulatedIn5Years = 0;
    for (let i = 0; i < 60; i++) {
      accumulatedIn5Years = accumulatedIn5Years * (1 + monthlyRate) + savedAmountMonthly;
    }
    return {
      savedAmountMonthly,
      accumulatedIn5Years
    };
  }, [totals.lazer, simCutLazerPercent, simAnnualRate]);

  // 6. Financial Independence coverage (% of Essential Expenses covered by Passive Dividends)
  const independenceCoveragePercent = useMemo(() => {
    if (totals.essenciais <= 0) return 100;
    return Math.min(100, (portfolioStats.monthlyPassiveIncome / totals.essenciais) * 100);
  }, [portfolioStats.monthlyPassiveIncome, totals.essenciais]);

  const handleSaveIncome = () => {
    const val = Number(tempIncome);
    if (!isNaN(val) && val >= 0) {
      onUpdateIncome(val);
    }
    setIsEditingIncome(false);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  // Exceeded limits
  const exceededLimits = limits.filter(lim => {
    const spent = lim.category === 'essenciais' ? totals.essenciais :
                  lim.category === 'lazer' ? totals.lazer : totals.investimentos;
    return spent > lim.limit && lim.limit > 0;
  });

  // Chart 1: Doughnut Breakdown
  const pieChartData = [
    { name: 'Essenciais', value: totals.essenciais, color: '#10b981' },
    { name: 'Lazer', value: totals.lazer, color: '#f59e0b' },
    { name: 'Investimentos', value: totals.investimentos, color: '#0ea5e9' }
  ].filter(item => item.value > 0);

  // Chart 2: Planned vs Realized Bar chart
  const barChartData = limits.map(lim => {
    const categoryNames: Record<string, string> = {
      essenciais: 'Essenciais',
      lazer: 'Lazer',
      investimentos: 'Investimentos'
    };
    const spentValue = lim.category === 'essenciais' ? totals.essenciais :
                     lim.category === 'lazer' ? totals.lazer : totals.investimentos;
    return {
      name: categoryNames[lim.category],
      Limite: lim.limit,
      Real: spentValue
    };
  });

  return (
    <div className="space-y-8" id="dashboard-tab-content">
      
      {/* Exceeded alert banner if any budget was blown */}
      {exceededLimits.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-slate-800 shadow-sm" id="dashboard-exceed-alert">
          <div className="flex items-start sm:items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-xs">
              <span className="font-extrabold text-rose-800 block text-sm">Atenção: Limite Orçamentário Ultrapassado!</span>
              <p className="text-slate-600 mt-0.5">
                Você estourou a meta em: {exceededLimits.map(l => l.category === 'essenciais' ? 'Gastos Essenciais' : l.category === 'lazer' ? 'Lazer' : 'Investimentos').join(', ')}.
              </p>
            </div>
          </div>
          <button 
            onClick={() => onNavigate('goals')} 
            className="text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 rounded-xl transition-all shadow-sm whitespace-nowrap cursor-pointer"
          >
            Ajustar Orçamentos
          </button>
        </div>
      )}

      {/* Top 4 KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="dashboard-metric-cards">
        
        {/* Income Card */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:scale-125 transition-all"></div>
          <div>
            <div className="flex justify-between items-start">
              <span className="text-xs text-slate-500 font-semibold">Receita Mensal Líquida</span>
              <Wallet className="w-4 h-4 text-emerald-600" />
            </div>

            {isEditingIncome ? (
              <div className="flex items-center gap-1.5 mt-3">
                <input
                  type="number"
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 font-mono font-bold text-sm text-slate-800 w-full focus:outline-none focus:border-emerald-500"
                  value={tempIncome}
                  onChange={(e) => setTempIncome(e.target.value)}
                />
                <button
                  onClick={handleSaveIncome}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  OK
                </button>
              </div>
            ) : (
              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-2xl font-mono font-black text-slate-900">{formatCurrency(income)}</span>
                <button 
                  onClick={() => { setTempIncome(income.toString()); setIsEditingIncome(true); }}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold hover:underline cursor-pointer"
                >
                  Alterar
                </button>
              </div>
            )}
          </div>
          <div className="border-t border-slate-100 mt-4 pt-3 flex justify-between items-center text-[10.5px] text-slate-400">
            <span>Base de cálculo</span>
            <span className="text-emerald-600 font-semibold">Salário / Entradas</span>
          </div>
        </div>

        {/* Expenses Total (Essenciais + Lazer) */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex justify-between items-start">
              <span className="text-xs text-slate-500 font-semibold">Total Despesas do Mês</span>
              <TrendingDown className="w-4 h-4 text-amber-500" />
            </div>
            <span className="text-2xl font-mono font-black text-slate-900 mt-3 block">
              {formatCurrency(totals.totalDespesas)}
            </span>
          </div>
          <div className="border-t border-slate-100 mt-4 pt-3 flex justify-between items-center text-[10.5px] text-slate-500">
            <span>Essenciais (R$ {totals.essenciais.toFixed(0)}) + Lazer (R$ {totals.lazer.toFixed(0)})</span>
            <span className="text-amber-600 font-semibold">
              {((totals.totalDespesas / (income || 1)) * 100).toFixed(0)}% da renda
            </span>
          </div>
        </div>

        {/* Free flow Cash / Balance */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex justify-between items-start">
              <span className="text-xs text-slate-500 font-semibold">Saldo Livre Disponível</span>
              <PiggyBank className="w-4 h-4 text-sky-500" />
            </div>
            <span className={`text-2xl font-mono font-black mt-3 block ${totals.remainingBalance >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
              {formatCurrency(totals.remainingBalance)}
            </span>
          </div>
          <div className="border-t border-slate-100 mt-4 pt-3 flex justify-between items-center text-[10.5px] text-slate-400">
            <span>Poupança líquida</span>
            {totals.remainingBalance >= 0 ? (
              <span className="text-emerald-600 font-bold font-mono">+{totals.savingsRate.toFixed(1)}% livre</span>
            ) : (
              <span className="text-rose-600 font-bold font-mono">Déficit</span>
            )}
          </div>
        </div>

        {/* Real Investidor 10 Assets Total */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between shadow-sm relative overflow-hidden group">
          <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:scale-125 transition-all"></div>
          <div>
            <div className="flex justify-between items-start">
              <span className="text-xs text-slate-500 font-semibold">Patrimônio Investidor 10</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-2 mt-3">
              <span className="text-2xl font-mono font-black text-emerald-600">
                {formatCurrency(portfolioStats.totalCurrent)}
              </span>
            </div>
          </div>
          <div className="border-t border-slate-100 mt-4 pt-3 flex justify-between items-center text-[10.5px] text-slate-400">
            <span>Rendimento Total</span>
            <span className={`font-bold font-mono px-2 py-0.5 rounded text-[10px] ${
              portfolioStats.yieldPercent >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}>
              {portfolioStats.yieldPercent >= 0 ? '+' : ''}{portfolioStats.yieldPercent.toFixed(1)}%
            </span>
          </div>
        </div>

      </div>

      {/* =========================================================================
          CENTRAL UNIFICADA DE CÁLCULOS: GASTOS, DESPESAS E INVESTIMENTOS NO MESMO LOCAL
          ========================================================================= */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6" id="unified-calculations-hub">
        
        {/* Header with Investidor 10 badge & Switch tabs */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Award className="w-3 h-3 text-emerald-600" />
                Painel Integrado de Cálculos
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Tempo Real</span>
            </div>
            <h3 className="font-sans font-black text-xl text-slate-900 tracking-tight">
              Cálculos de Gastos, Despesas & Investimentos
            </h3>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Diagnósticos do seu ritmo de consumo mensal lado a lado com projeções dinâmicas de juros compostos, primeiro milhão e dividendos atrelados ao <strong>Investidor 10</strong>.
            </p>
          </div>

          {/* Toggle View Options */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setCalcTab('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                calcTab === 'all' 
                  ? 'bg-white text-slate-900 shadow-xs font-bold' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Visão Completa Unificada
            </button>
            <button
              onClick={() => setCalcTab('despesas')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                calcTab === 'despesas' 
                  ? 'bg-white text-amber-700 shadow-xs font-bold' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Cálculos de Gastos
            </button>
            <button
              onClick={() => setCalcTab('investimentos')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                calcTab === 'investimentos' 
                  ? 'bg-white text-emerald-700 shadow-xs font-bold' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Cálculos de Investimentos
            </button>
          </div>
        </div>

        {/* Side-by-side or Grid View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* ================= COLUMN 1: CÁLCULOS DE GASTOS E DESPESAS ================= */}
          {(calcTab === 'all' || calcTab === 'despesas') && (
            <div className={`${calcTab === 'all' ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-5 bg-[#f8fafc] border border-slate-200/80 rounded-2xl p-5`}>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    <TrendingDown className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <h4 className="font-sans font-bold text-sm text-slate-900">Raio-X de Gastos e Despesas</h4>
                    <span className="text-[10px] text-slate-400">Burn rate, projeção mensal e simulador de economia</span>
                  </div>
                </div>

                <span className="text-[10px] font-mono font-bold bg-amber-50 border border-amber-200 text-amber-700 px-2 py-0.5 rounded-full">
                  Dia {burnRateStats.dayOfMonth} de {burnRateStats.daysInMonth}
                </span>
              </div>

              {/* 1. Burn Rate Diário & Projeção de Fechamento */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Taxa de Queima Diária (Burn Rate)
                    </span>
                    <span className="text-lg font-mono font-black text-slate-800 mt-0.5 block">
                      {formatCurrency(burnRateStats.dailyBurnRate)} <span className="text-xs font-normal text-slate-400">/dia</span>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Projeção Fim do Mês
                    </span>
                    <span className={`text-lg font-mono font-black mt-0.5 block ${
                      burnRateStats.projectedMonthEndExpenses > income ? 'text-rose-600' : 'text-slate-800'
                    }`}>
                      {formatCurrency(burnRateStats.projectedMonthEndExpenses)}
                    </span>
                  </div>
                </div>

                {/* Progress bar of current month vs budget */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-500 font-semibold">
                    <span>Comprometimento Atual: {((totals.totalDespesas / (income || 1)) * 100).toFixed(0)}%</span>
                    <span>Projetado: {((burnRateStats.projectedMonthEndExpenses / (income || 1)) * 100).toFixed(0)}% da renda</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        burnRateStats.projectedMonthEndExpenses > income ? 'bg-rose-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(100, (totals.totalDespesas / (income || 1)) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="text-[10.5px] text-slate-500 flex items-center justify-between pt-1">
                  <span>Restam {burnRateStats.daysRemaining} dias no ciclo mensal</span>
                  <span className={`font-bold ${burnRateStats.projectedRemainingCash >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    Previsão de {burnRateStats.projectedRemainingCash >= 0 ? 'sobra' : 'rombo'}: {formatCurrency(Math.abs(burnRateStats.projectedRemainingCash))}
                  </span>
                </div>
              </div>

              {/* 2. Regra 50-30-20 de Saúde Financeira */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Equilíbrio Orçamentário (Regra 50 / 30 / 20)
                </span>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-emerald-50/60 border border-emerald-100 p-2.5 rounded-xl">
                    <span className="text-[10px] text-emerald-700 font-bold block">Essenciais (50%)</span>
                    <span className="font-mono font-black text-slate-800 text-sm mt-0.5 block">
                      {((totals.essenciais / (income || 1)) * 100).toFixed(0)}%
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono mt-0.5 block">
                      Alvo: {formatCurrency(income * 0.5)}
                    </span>
                  </div>

                  <div className="bg-amber-50/60 border border-amber-100 p-2.5 rounded-xl">
                    <span className="text-[10px] text-amber-700 font-bold block">Lazer (30%)</span>
                    <span className="font-mono font-black text-slate-800 text-sm mt-0.5 block">
                      {((totals.lazer / (income || 1)) * 100).toFixed(0)}%
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono mt-0.5 block">
                      Alvo: {formatCurrency(income * 0.3)}
                    </span>
                  </div>

                  <div className="bg-sky-50/60 border border-sky-100 p-2.5 rounded-xl">
                    <span className="text-[10px] text-sky-700 font-bold block">Investir (20%)</span>
                    <span className="font-mono font-black text-slate-800 text-sm mt-0.5 block">
                      {((totals.investimentos / (income || 1)) * 100).toFixed(0)}%
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono mt-0.5 block">
                      Alvo: {formatCurrency(income * 0.2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Simulador de Otimização de Gastos & Conversão em Aportes */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-amber-600" />
                    Simulador: Cortar Gastos supérfluos
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-600">
                    +{simCutLazerPercent}% em Lazer
                  </span>
                </div>

                <input 
                  type="range"
                  min="0"
                  max="60"
                  step="5"
                  value={simCutLazerPercent}
                  onChange={(e) => setSimCutLazerPercent(Number(e.target.value))}
                  className="w-full accent-emerald-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                />

                <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 text-xs text-slate-700 space-y-1">
                  <div className="flex justify-between items-center">
                    <span>Economia mensal gerada:</span>
                    <span className="font-mono font-bold text-emerald-700 text-sm">
                      +{formatCurrency(potentialSavingsFromLazer.savedAmountMonthly)}/mês
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-slate-500">
                    <span>Se aportada em 5 anos a {simAnnualRate}% a.a.:</span>
                    <span className="font-mono font-bold text-slate-900">
                      acumula {formatCurrency(potentialSavingsFromLazer.accumulatedIn5Years)}
                    </span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ================= COLUMN 2: CÁLCULOS DE INVESTIMENTOS (INVESTIDOR 10) ================= */}
          {(calcTab === 'all' || calcTab === 'investimentos') && (
            <div className={`${calcTab === 'all' ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-5 bg-[#f8fafc] border border-slate-200/80 rounded-2xl p-5`}>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-sans font-bold text-sm text-slate-900">Cálculos de Investimentos & Ativos</h4>
                    <span className="text-[10px] text-slate-400">Juros compostos, primeiro milhão e independência</span>
                  </div>
                </div>

                <a
                  href="https://investidor10.com.br"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-mono font-bold bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded-full flex items-center gap-1 hover:bg-emerald-100 transition-colors"
                >
                  Investidor 10 <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>

              {/* 1. Projeção Dinâmica do 1º Milhão */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Meta: R$ 1.000.000 (Primeiro Milhão)
                    </span>
                    <span className="text-xl font-mono font-black text-emerald-600 mt-0.5 block">
                      {millionProjection.years} <span className="text-xs font-normal text-slate-500">anos restantes</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      (em aprox. {millionProjection.months} meses com aportes de {formatCurrency(effectiveMonthlyAporte)}/mês)
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Progresso Atual
                    </span>
                    <span className="text-lg font-mono font-black text-slate-800 mt-0.5 block">
                      {millionProjection.progressPercent.toFixed(1)}%
                    </span>
                    <span className="text-[9px] text-emerald-600 font-semibold">
                      {formatCurrency(portfolioStats.totalCurrent)} de R$ 1M
                    </span>
                  </div>
                </div>

                {/* Progress bar to 1 million */}
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                  <div 
                    className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(1, millionProjection.progressPercent))}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[10.5px]">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <span className="text-slate-400 block">Total Aportado do Bolso:</span>
                    <strong className="font-mono text-slate-800">{formatCurrency(millionProjection.totalContributed)}</strong>
                  </div>
                  <div className="bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
                    <span className="text-emerald-700 block">Multiplicação por Juros:</span>
                    <strong className="font-mono text-emerald-700">+{formatCurrency(millionProjection.totalInterest)}</strong>
                  </div>
                </div>
              </div>

              {/* 2. Projeção de Renda Passiva / Dividend Yield do Investidor 10 */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Renda Passiva Mensal (Dividendos)
                  </span>
                  <span className="text-xs font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-100">
                    DY Médio: {portfolioStats.averageDy.toFixed(1)}% a.a.
                  </span>
                </div>

                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-xl font-mono font-black text-slate-900 block">
                      {formatCurrency(portfolioStats.monthlyPassiveIncome)} <span className="text-xs font-normal text-slate-400">/mês hoje</span>
                    </span>
                    <span className="text-[10.5px] text-slate-400">
                      R$ {portfolioStats.totalDividendsAnnual.toFixed(0)} previstos no ano pelos ativos
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Cobertura de Gastos Essenciais</span>
                    <span className="font-mono font-bold text-xs text-emerald-600">
                      {independenceCoveragePercent.toFixed(1)}% coberto
                    </span>
                  </div>
                </div>

                {/* Progress bar to cover essential expenses */}
                <div className="space-y-1">
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                    <div 
                      className="h-full bg-sky-600 rounded-full transition-all"
                      style={{ width: `${independenceCoveragePercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    Meta de Independência: cobrir {formatCurrency(totals.essenciais)} de gastos essenciais apenas com dividendos.
                  </span>
                </div>
              </div>

              {/* 3. Controles Interativos Rápidos de Juros Compostos */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                  Ajustar Parâmetros da Simulação
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500 font-semibold">
                      <span>Aporte Mensal:</span>
                      <span className="font-mono font-bold text-slate-800">{formatCurrency(effectiveMonthlyAporte)}</span>
                    </div>
                    <input 
                      type="range"
                      min="200"
                      max="10000"
                      step="100"
                      value={effectiveMonthlyAporte}
                      onChange={(e) => setCustomMonthlyAporte(Number(e.target.value))}
                      className="w-full accent-emerald-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500 font-semibold">
                      <span>Rentabilidade Anual:</span>
                      <span className="font-mono font-bold text-slate-800">{simAnnualRate}% a.a.</span>
                    </div>
                    <input 
                      type="range"
                      min="6"
                      max="20"
                      step="0.5"
                      value={simAnnualRate}
                      onChange={(e) => setSimAnnualRate(Number(e.target.value))}
                      className="w-full accent-emerald-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-500">
                  <span>Patrimônio Inicial: {formatCurrency(portfolioStats.totalCurrent)}</span>
                  <button 
                    onClick={() => onNavigate('calculators')}
                    className="text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-0.5 hover:underline cursor-pointer"
                  >
                    Abrir simulador avançado <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>

      </section>

      {/* Dynamic charts Grid: 2 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-charts-bento">
        
        {/* Doughnut distribution breakout chart */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between shadow-sm" id="dashboard-doughnut-card">
          <div className="mb-4">
            <h4 className="font-sans font-bold text-sm text-slate-900">Distribuição do Mês</h4>
            <p className="font-sans text-[11px] text-slate-400 mt-0.5">Participação dos 3 pilares nas saídas registradas.</p>
          </div>

          <div className="h-56 relative flex items-center justify-center" id="doughnut-chart-canvas">
            {pieChartData.length === 0 ? (
              <div className="text-center text-xs text-slate-400 font-sans p-6" id="empty-state-doughnut">
                Adicione lançamentos nas despesas para ver a composição gráfica.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip 
                    formatter={(value: any) => [formatCurrency(Number(value)), 'Valor']} 
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px', color: '#1e293b' }}
                  />
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => {
                      let fillCol = '#10b981';
                      if (entry.name.includes('Lazer')) fillCol = '#f59e0b';
                      if (entry.name.includes('Investimentos')) fillCol = '#0ea5e9';
                      return <Cell key={`cell-${index}`} fill={fillCol} />;
                    })}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Table index indicators */}
          <div className="space-y-2 mt-4" id="doughnut-index-table">
            <div className="flex items-center justify-between text-xs font-sans">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block"></span>
                Gastos Essenciais
              </span>
              <span className="font-mono font-bold text-slate-800">{formatCurrency(totals.essenciais)}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-sans">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 bg-amber-500 rounded-full inline-block"></span>
                Lazer
              </span>
              <span className="font-mono font-bold text-slate-800">{formatCurrency(totals.lazer)}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-sans">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 bg-sky-500 rounded-full inline-block"></span>
                Investimentos Realizados
              </span>
              <span className="font-mono font-bold text-slate-800">{formatCurrency(totals.investimentos)}</span>
            </div>
          </div>
        </div>

        {/* Side-by-side comparison bar chart */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between shadow-sm" id="dashboard-bar-card">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h4 className="font-sans font-bold text-sm text-slate-900">Orçamento Planejado vs Realizado</h4>
              <p className="font-sans text-[11px] text-slate-400 mt-0.5">Comparativo dos limites fixados contra os lançamentos reais.</p>
            </div>
            <button
              onClick={() => onNavigate('goals')}
              className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 hover:bg-emerald-100 transition-all cursor-pointer"
            >
              Definir Metas
            </button>
          </div>

          <div className="h-56 flex-1" id="comparison-bar-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} barGap={5}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} fontWeight={600} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={(val) => `R$ ${val}`} />
                <Tooltip 
                  formatter={(value: any) => [formatCurrency(Number(value)), '']}
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', fontSize: '11px', color: '#10b981' }}
                  labelStyle={{ color: '#0f172a', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Legend iconType="circle" fontSize={11} />
                <Bar dataKey="Limite" fill="#e2e8f0" radius={[6, 6, 0, 0]} maxBarSize={35} />
                <Bar dataKey="Real" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={35}>
                  {barChartData.map((entry, index) => {
                    const isOver = entry.Real > entry.Limite && entry.Limite > 0;
                    return <Cell key={`real-cell-${index}`} fill={isOver ? '#f43f5e' : '#10b981'} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="text-[10px] text-slate-500 flex justify-between items-center mt-4 pt-4 border-t border-slate-100">
            <span className="flex items-center gap-1">💡 Barras vermelhas alertam categorias com limites estourados.</span>
            <button 
              onClick={() => onNavigate('expenses')} 
              className="text-emerald-600 hover:text-emerald-700 font-bold transition-all text-[11px] flex items-center gap-0.5 cursor-pointer"
            >
              Ver todos lançamentos <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* Top Assets from Investidor 10 & Recent Transactions Dual Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Ativos Investidor 10 Quick Glance */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h4 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-600" />
                  Ativos em Destaque (Investidor 10)
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Cotações e DY sincronizados da sua carteira.</p>
              </div>
              <button 
                onClick={() => onNavigate('investments')}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-bold hover:underline cursor-pointer"
              >
                Gerenciar Carteira
              </button>
            </div>

            {assets.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                Nenhum ativo cadastrado. Cadastre seus investimentos para puxar cotações do Investidor 10.
              </div>
            ) : (
              <div className="space-y-2">
                {assets.slice(0, 3).map((asset) => (
                  <div 
                    key={asset.id}
                    className="bg-[#f8fafc] border border-slate-200/80 p-3 rounded-2xl flex items-center justify-between text-xs font-sans"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-slate-900">{asset.symbol}</span>
                        <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-slate-200 text-slate-600 font-bold">
                          {asset.type}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 block truncate max-w-[140px]">{asset.name}</span>
                    </div>

                    <div className="text-right">
                      <span className="font-mono font-bold text-slate-800 block">
                        {formatCurrency(asset.currentPrice || asset.buyPrice)}
                      </span>
                      {asset.dividendYield !== undefined && asset.dividendYield > 0 ? (
                        <span className="text-[10px] font-mono text-sky-700 font-semibold">
                          DY {asset.dividendYield}%
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-mono">
                          {asset.quantity} cotas
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Transactions Glance */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div>
                <h4 className="font-sans font-bold text-sm text-slate-900">Últimos Lançamentos</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Movimentações recentes no fluxo financeiro.</p>
              </div>
              <button 
                onClick={() => onNavigate('expenses')}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-bold hover:underline cursor-pointer"
              >
                Ver Extrato
              </button>
            </div>

            {transactions.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                Nenhum lançamento registrado neste mês.
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.slice(-3).reverse().map((tx) => (
                  <div 
                    key={tx.id} 
                    className="bg-[#f8fafc] border border-slate-200/80 p-3 rounded-2xl flex items-center justify-between text-xs font-sans"
                  >
                    <div>
                      <span className="font-bold text-slate-800 block">{tx.description}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-400 font-mono">{tx.date}</span>
                        <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-semibold">{tx.tag}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`font-mono font-bold text-sm ${
                        tx.category === 'investimentos' ? 'text-sky-600' : 'text-slate-800'
                      }`}>
                        {tx.category === 'investimentos' ? '+' : '-'}{formatCurrency(tx.value)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
