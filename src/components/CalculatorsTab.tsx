import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  ArrowRightLeft, 
  DollarSign, 
  Sparkles, 
  Scale, 
  HelpCircle,
  Percent,
  Calendar,
  Layers
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  BarChart, 
  Bar 
} from 'recharts';

type CalculatorType = 'compound' | 'simple' | 'independence' | 'anticipation' | 'million';

export default function CalculatorsTab() {
  const [activeCalc, setActiveCalc] = useState<CalculatorType>('compound');

  // --- State for Compound Interest ---
  const [ciInitial, setCiInitial] = useState(10000);
  const [ciContribution, setCiContribution] = useState(500);
  const [ciRate, setCiRate] = useState(11.5); // % annual
  const [ciYears, setCiYears] = useState(10);

  // --- State for Simple Interest ---
  const [siInitial, setSiInitial] = useState(5000);
  const [siRate, setSiRate] = useState(1); // % monthly
  const [siMonths, setSiMonths] = useState(24);

  // --- State for Independence ---
  const [indExpense, setIndExpense] = useState(5000); // desired monthly cost
  const [indWithdrawal, setIndWithdrawal] = useState(4); // 4% rule
  const [indCurrent, setIndCurrent] = useState(50000); // currently invested
  const [indMonthlyContrib, setIndMonthlyContrib] = useState(1000); // monthly contribution
  const [indRealRate, setIndRealRate] = useState(6.5); // real rate above inflation

  // --- State for Anticipation ---
  const [antValue, setAntValue] = useState(10000); // nominal value
  const [antMonths, setAntMonths] = useState(3);
  const [antRate, setAntRate] = useState(2.5); // % monthly discount rate
  const [antType, setAntType] = useState<'racional' | 'comercial'>('comercial');

  // --- State for First Million ---
  const [milInitial, setMilInitial] = useState(5000);
  const [milContrib, setMilContrib] = useState(800);
  const [milRate, setMilRate] = useState(12); // % annual

  // ================= CALCULATIONS PACK =================

  // 1. Compound Interest Data
  const compoundInterestData = useMemo(() => {
    const monthlyRate = Math.pow(1 + ciRate / 100, 1 / 12) - 1;
    const totalMonths = ciYears * 12;
    const result = [];
    
    let currentBalance = ciInitial;
    let totalContributed = ciInitial;
    
    // Add initial state
    result.push({
      year: 0,
      total: Math.round(currentBalance),
      contribuido: Math.round(totalContributed),
      juros: 0,
    });

    for (let m = 1; m <= totalMonths; m++) {
      const interestEarned = currentBalance * monthlyRate;
      currentBalance += interestEarned + ciContribution;
      totalContributed += ciContribution;

      if (m % 12 === 0 || m === totalMonths) {
        const yearNum = Math.ceil(m / 12);
        result.push({
          year: yearNum,
          total: Math.round(currentBalance),
          contribuido: Math.round(totalContributed),
          juros: Math.round(currentBalance - totalContributed),
        });
      }
    }
    return result;
  }, [ciInitial, ciContribution, ciRate, ciYears]);

  const ciFinal = compoundInterestData[compoundInterestData.length - 1];

  // 2. Simple Interest Calculation
  const simpleInterestResult = useMemo(() => {
    const rateFraction = siRate / 100;
    const totalInterest = siInitial * rateFraction * siMonths;
    const totalAccumulated = siInitial + totalInterest;
    return {
      interest: totalInterest,
      total: totalAccumulated,
    };
  }, [siInitial, siRate, siMonths]);

  // 3. Financial Independence Calculation
  const independenceResult = useMemo(() => {
    // Required capital = (monthlyCost * 12) / (withdrawalRatePercent)
    const requiredCapital = (indExpense * 12) / (indWithdrawal / 100);
    
    // Time projection to reach capital using compound interest with real rate of return
    const monthlyRealRate = Math.pow(1 + indRealRate / 100, 1 / 12) - 1;
    
    let monthsToTarget = 0;
    let currentBalance = indCurrent;
    const maxMonths = 600; // Cap at 50 years to avoid infinite loops

    if (currentBalance >= requiredCapital) {
      monthsToTarget = 0;
    } else if (indMonthlyContrib <= 0 && monthlyRealRate <= 0) {
      monthsToTarget = Infinity;
    } else {
      while (currentBalance < requiredCapital && monthsToTarget < maxMonths) {
        currentBalance = currentBalance * (1 + monthlyRealRate) + indMonthlyContrib;
        monthsToTarget++;
      }
    }

    const yearsToTarget = monthsToTarget === Infinity ? 'Infinito' : (monthsToTarget / 12).toFixed(1);

    return {
      requiredCapital,
      monthsToTarget,
      yearsToTarget,
      achievedPercent: Math.min(100, Number(((indCurrent / requiredCapital) * 100).toFixed(1))),
    };
  }, [indExpense, indWithdrawal, indCurrent, indMonthlyContrib, indRealRate]);

  // 4. Cash Flow Anticipation
  const anticipationResult = useMemo(() => {
    const rateFraction = antRate / 100;
    let presentValue = 0;
    let discountValue = 0;
    let effectiveRate = 0;

    if (antType === 'comercial') {
      // Simple Commercial Discount (Desconto por fora)
      // D = N * d * t
      discountValue = antValue * rateFraction * antMonths;
      presentValue = Math.max(0, antValue - discountValue);
      // Effective financial rate: (Discount / Present Value) * 100
      effectiveRate = presentValue > 0 ? (discountValue / presentValue) * 100 : 100;
    } else {
      // Rational Compound Discount (Desconto por dentro composto)
      // VP = VF / (1 + i)^t
      presentValue = antValue / Math.pow(1 + rateFraction, antMonths);
      discountValue = antValue - presentValue;
      effectiveRate = (Math.pow(antValue / presentValue, 1 / antMonths) - 1) * 100;
    }

    return {
      presentValue,
      discountValue,
      effectiveRate: effectiveRate.toFixed(2),
    };
  }, [antValue, antMonths, antRate, antType]);

  // 5. Reach the First Million
  const millionProjection = useMemo(() => {
    const TARGET = 1000000;
    const monthlyRate = Math.pow(1 + milRate / 100, 1 / 12) - 1;
    
    let current = milInitial;
    let months = 0;
    const maxMonths = 1200; // 100 years cap
    
    const chartData = [];
    chartData.push({
      year: 0,
      total: Math.round(current),
      contributed: Math.round(current),
      interest: 0
    });

    let accumulatedContrib = milInitial;

    while (current < TARGET && months < maxMonths) {
      months++;
      const interestEarned = current * monthlyRate;
      current += interestEarned + milContrib;
      accumulatedContrib += milContrib;

      if (months % 12 === 0 || current >= TARGET) {
        const yearIndex = Math.ceil(months / 12);
        chartData.push({
          year: yearIndex,
          total: Math.round(Math.min(current, 2000000)), // Limit rendering to 2m
          contributed: Math.round(accumulatedContrib),
          interest: Math.round(Math.max(0, current - accumulatedContrib))
        });
      }
    }

    const yearsLeft = Number((months / 12).toFixed(1));
    const totalContributed = accumulatedContrib;
    const totalInterest = Math.max(0, current - accumulatedContrib);

    return {
      months,
      yearsLeft,
      totalContributed,
      totalInterest,
      chartData,
      isFeasible: months < maxMonths
    };
  }, [milInitial, milContrib, milRate]);

  // Dynamic formatting
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  return (
    <div className="space-y-6" id="calculators-container">
      {/* Mini Tabs Header */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2 flex flex-wrap gap-1" id="utils-tab-navigation">
        <button
          onClick={() => setActiveCalc('compound')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-sans text-xs font-semibold cursor-pointer ${
            activeCalc === 'compound' 
              ? 'bg-emerald-600 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
          id="tab-btn-compound"
        >
          <TrendingUp className="w-4 h-4" />
          <span>Juros Compostos</span>
        </button>

        <button
          onClick={() => setActiveCalc('million')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-sans text-xs font-semibold cursor-pointer ${
            activeCalc === 'million' 
              ? 'bg-slate-800 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
          id="tab-btn-million"
        >
          <Sparkles className="w-4 h-4" />
          <span>Primeiro Milhão</span>
        </button>

        <button
          onClick={() => setActiveCalc('independence')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-sans text-xs font-semibold cursor-pointer ${
            activeCalc === 'independence' 
              ? 'bg-violet-600 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
          id="tab-btn-independence"
        >
          <Scale className="w-4 h-4" />
          <span>Independência Financeira</span>
        </button>

        <button
          onClick={() => setActiveCalc('simple')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-sans text-xs font-semibold cursor-pointer ${
            activeCalc === 'simple' 
              ? 'bg-slate-600 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
          id="tab-btn-simple"
        >
          <Percent className="w-4 h-4" />
          <span>Juros Simples</span>
        </button>

        <button
          onClick={() => setActiveCalc('anticipation')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-sans text-xs font-semibold cursor-pointer ${
            activeCalc === 'anticipation' 
              ? 'bg-amber-600 text-white shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
          }`}
          id="tab-btn-anticipation"
        >
          <ArrowRightLeft className="w-4 h-4" />
          <span>Antecipação Fluxo</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="calculators-grid">
        
        {/* Left Column: Inputs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm" id="calc-inputs-pane">
          <div className="mb-6">
            <h3 className="font-sans font-bold text-lg text-slate-900 flex items-center gap-2">
              {activeCalc === 'compound' && 'Simulador de Juros Compostos'}
              {activeCalc === 'million' && 'Planejador rumo ao Primeiro Milhão'}
              {activeCalc === 'independence' && 'Previsão de Independência Financeira'}
              {activeCalc === 'simple' && 'Calculadora de Juros Simples'}
              {activeCalc === 'anticipation' && 'Antecipação / Desconto de Recebíveis'}
            </h3>
            <p className="font-sans text-xs text-slate-450 mt-1 leading-relaxed">
              {activeCalc === 'compound' && 'Veja o poder no longo prazo com aportes recorrentes.'}
              {activeCalc === 'million' && 'Ajuste os parâmetros para descobrir quando atingirá a meta de R$ 1.000.000.'}
              {activeCalc === 'independence' && 'Estime o patrimônio necessário para viver de renda passiva.'}
              {activeCalc === 'simple' && 'Cálculo linear de rendimentos baseado na taxa fixa.'}
              {activeCalc === 'anticipation' && 'Descubra o valor presente de faturas ou parcelas antecipadas.'}
            </p>
          </div>

          <div className="space-y-5" id="dynamic-inputs">
            {/* COMPOUND INTEREST INPUTS */}
            {activeCalc === 'compound' && (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-xs font-semibold text-slate-500">Capital Inicial (R$)</label>
                    <span className="text-xs font-mono font-bold text-emerald-600">{formatCurrency(ciInitial)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="500000"
                    step="1000"
                    value={ciInitial}
                    onChange={(e) => setCiInitial(Number(e.target.value))}
                    className="w-full accent-emerald-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                  />
                  <input
                    type="number"
                    value={ciInitial}
                    onChange={(e) => setCiInitial(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-1.5 font-mono text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-xs font-semibold text-slate-500">Aporte Mensal (R$)</label>
                    <span className="text-xs font-mono font-bold text-emerald-600">{formatCurrency(ciContribution)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10000"
                    step="100"
                    value={ciContribution}
                    onChange={(e) => setCiContribution(Number(e.target.value))}
                    className="w-full accent-emerald-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                  />
                  <input
                    type="number"
                    value={ciContribution}
                    onChange={(e) => setCiContribution(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-1.5 font-mono text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                      Taxa Anual (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={ciRate}
                        onChange={(e) => setCiRate(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">% a.a.</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500">Período (Anos)</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={ciYears}
                        onChange={(e) => setCiYears(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">anos</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* FIRST MILLION INPUTS */}
            {activeCalc === 'million' && (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-xs font-semibold text-slate-500">Capital já Acumulado (R$)</label>
                    <span className="text-xs font-mono font-bold text-slate-850">{formatCurrency(milInitial)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="500000"
                    step="5000"
                    value={milInitial}
                    onChange={(e) => setMilInitial(Number(e.target.value))}
                    className="w-full accent-slate-800 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                  />
                  <input
                    type="number"
                    value={milInitial}
                    onChange={(e) => setMilInitial(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-1.5 font-mono text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-850 focus:border-slate-850 focus:bg-white transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-xs font-semibold text-slate-500">Aporte Mensal (R$)</label>
                    <span className="text-xs font-mono font-bold text-slate-850">{formatCurrency(milContrib)}</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="20000"
                    step="100"
                    value={milContrib}
                    onChange={(e) => setMilContrib(Number(e.target.value))}
                    className="w-full accent-slate-800 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                  />
                  <input
                    type="number"
                    value={milContrib}
                    onChange={(e) => setMilContrib(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-1.5 font-mono text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-850 focus:border-slate-850 focus:bg-white transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500">Taxa de Juros Anual Esperada (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.25"
                      min="1"
                      value={milRate}
                      onChange={(e) => setMilRate(Number(e.target.value))}
                      className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-850 focus:border-slate-850 focus:bg-white transition-all"
                    />
                    <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">% a.a.</span>
                  </div>
                </div>
              </>
            )}

            {/* FINANCIAL INDEPENDENCE INPUTS */}
            {activeCalc === 'independence' && (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-xs font-semibold text-slate-500">Custo de Vida Mensal Desejado (R$)</label>
                    <span className="text-xs font-mono font-bold text-violet-600">{formatCurrency(indExpense)}</span>
                  </div>
                  <input
                    type="range"
                    min="1000"
                    max="50000"
                    step="500"
                    value={indExpense}
                    onChange={(e) => setIndExpense(Number(e.target.value))}
                    className="w-full accent-violet-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500">Taxa de Retirada Anual (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        max="10"
                        min="1"
                        value={indWithdrawal}
                        onChange={(e) => setIndWithdrawal(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-10 py-2 font-mono text-sm text-slate-850 focus:outline-none"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">%</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block leading-normal">Regra dos 4% é a mais convencional e conservadora.</span>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500 font-sans">Retorno Real Acima Inflação (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        value={indRealRate}
                        onChange={(e) => setIndRealRate(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-850 focus:outline-none"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">% a.a.</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500">Capital já Acumulado (R$)</label>
                  <input
                    type="number"
                    value={indCurrent}
                    onChange={(e) => setIndCurrent(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-2 font-mono text-sm text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500">Aporte de Investimento Mensal (R$)</label>
                  <input
                    type="number"
                    value={indMonthlyContrib}
                    onChange={(e) => setIndMonthlyContrib(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-2 font-mono text-sm text-slate-800 focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* SIMPLE INTEREST INPUTS */}
            {activeCalc === 'simple' && (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500">Capital de Entrada (R$)</label>
                  <input
                    type="number"
                    value={siInitial}
                    onChange={(e) => setSiInitial(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-2 font-mono text-sm text-slate-800 focus:outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500">Taxa de Juros (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        value={siRate}
                        onChange={(e) => setSiRate(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-800 focus:outline-none focus:border-slate-400 focus:bg-white"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">% a.m.</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500">Prazo (Meses)</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={siMonths}
                        onChange={(e) => setSiMonths(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-800 focus:outline-none focus:border-slate-400 focus:bg-white"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">meses</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ANTICIPATION DISCOUNT INPUTS */}
            {activeCalc === 'anticipation' && (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 font-sans">Valor Nominal Futuro (R$)</label>
                  <input
                    type="number"
                    value={antValue}
                    onChange={(e) => setAntValue(Number(e.target.value))}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-3 py-2 font-mono text-sm text-slate-800 focus:outline-none decoration-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500">Taxa de Desconto (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        value={antRate}
                        onChange={(e) => setAntRate(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-800 focus:outline-none"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">% a.m.</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-500">Tempo Antecipação (Meses)</label>
                    <div className="relative">
                      <input
                        type="number"
                        value={antMonths}
                        onChange={(e) => setAntMonths(Number(e.target.value))}
                        className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl pl-3 pr-14 py-2 font-mono text-sm text-slate-800 focus:outline-none"
                      />
                      <span className="absolute right-3 top-2 text-xs text-slate-400 font-mono">meses</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Método de Desconto</label>
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1 border border-slate-200 rounded-xl">
                    <button
                      onClick={() => setAntType('comercial')}
                      className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        antType === 'comercial'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Bancário (Comercial Simples)
                    </button>
                    <button
                      onClick={() => setAntType('racional')}
                      className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        antType === 'racional'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Real (Racional Composto)
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Results & Visualization */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6" id="calc-results-pane">
          
          {/* Card Results Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="stat-cards-calc">
            {activeCalc === 'compound' && (
              <>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Montante Total Acumulado</span>
                  <span className="text-2xl font-mono font-bold text-slate-800 mt-2 block">
                    {formatCurrency(ciFinal?.total || 0)}
                  </span>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400 flex justify-between">
                    <span>Em {ciYears} anos no total</span>
                    <span className="text-emerald-600 font-sans font-bold">Rendimento Líquido</span>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Total de Juros Ganhos</span>
                  <span className="text-2xl font-mono font-bold text-emerald-600 mt-2 block animate-pulse">
                    {formatCurrency(ciFinal?.juros || 0)}
                  </span>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400 flex justify-between">
                    <span>Total Aportado: {formatCurrency(ciFinal?.contribuido || 0)}</span>
                    <span className="text-emerald-700 font-mono font-semibold">
                      {ciFinal ? Math.round((ciFinal.juros / ciFinal.total) * 105) % 100 : 0}% juros
                    </span>
                  </div>
                </div>
              </>
            )}

            {activeCalc === 'million' && (
              <>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Tempo até R$ 1 Milhão</span>
                  <div>
                    <span className="text-3xl font-sans font-black text-slate-800 mt-1 block">
                      {millionProjection.yearsLeft} <span className="text-lg font-bold text-slate-400">Anos</span>
                    </span>
                    <span className="text-xs font-mono font-semibold text-slate-450 mt-0.5 block">
                      ou exatamente {millionProjection.months} meses
                    </span>
                  </div>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400">
                    Aportes de {formatCurrency(milContrib)}/mês a {milRate}% a.a.
                  </div>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Divisão do Milhão</span>
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Suas Economias:</span>
                      <span className="text-slate-700 font-mono font-bold">{formatCurrency(millionProjection.totalContributed)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-emerald-600">Juros de Mercado:</span>
                      <span className="text-emerald-600 font-mono font-bold">{formatCurrency(millionProjection.totalInterest)}</span>
                    </div>
                  </div>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400 flex justify-between">
                    <span>Proporção de Juros:</span>
                    <span className="text-emerald-700 font-mono font-bold">
                      {Math.round((millionProjection.totalInterest / 1000000) * 100)}% do total!
                    </span>
                  </div>
                </div>
              </>
            )}

            {activeCalc === 'independence' && (
              <>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Patrimônio Ideal Desejado</span>
                  <span className="text-2xl font-mono font-bold text-violet-600 mt-2 block">
                    {formatCurrency(independenceResult.requiredCapital)}
                  </span>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400">
                    Gera {formatCurrency(indExpense)}/mês no rendimento anual perpétuo.
                  </div>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Tempo com Aportes Atuais</span>
                  <div>
                    <span className="text-2xl font-sans font-bold text-fuchsia-600 mt-2 block">
                      {independenceResult.yearsToTarget === 'Infinity' ? 'Tempo Infinito' : `${independenceResult.yearsToTarget} Anos`}
                    </span>
                    <div className="w-full bg-slate-100 h-2 mt-2 rounded-full overflow-hidden border border-slate-200">
                      <div 
                        className="bg-violet-600 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${independenceResult.achievedPercent}%` }}
                      />
                    </div>
                  </div>
                  <div className="border-t border-slate-100 mt-3 pt-1.5 text-[10px] text-slate-400 flex justify-between">
                    <span>Já acumulou {independenceResult.achievedPercent}% da meta</span>
                  </div>
                </div>
              </>
            )}

            {activeCalc === 'simple' && (
              <>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Montante Final (Simples)</span>
                  <span className="text-2xl font-mono font-bold text-slate-800 mt-2 block">
                    {formatCurrency(simpleInterestResult.total)}
                  </span>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400">
                    Em {siMonths} meses a {siRate}% ao mês.
                  </div>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Juros Acumulados</span>
                  <span className="text-2xl font-mono font-bold text-slate-500 mt-2 block">
                    {formatCurrency(simpleInterestResult.interest)}
                  </span>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400">
                    Equivale a um ganho bruto de {((simpleInterestResult.interest / siInitial) * 100).toFixed(0)}%.
                  </div>
                </div>
              </>
            )}

            {activeCalc === 'anticipation' && (
              <>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Valor Líquido Recebido Hoje</span>
                  <span className="text-2xl font-mono font-bold text-amber-600 mt-2 block">
                    {formatCurrency(anticipationResult.presentValue)}
                  </span>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400">
                    Base: {antMonths} meses de prazo antecipado.
                  </div>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-3xl flex flex-col justify-between shadow-sm">
                  <span className="text-xs text-slate-405 font-sans">Custo do Desconto (Taxas)</span>
                  <span className="text-2xl font-mono font-bold text-rose-600 mt-2 block">
                    {formatCurrency(anticipationResult.discountValue)}
                  </span>
                  <div className="border-t border-slate-100 mt-3 pt-2 text-[10px] text-slate-400 flex justify-between">
                    <span>Taxa Efetiva de {anticipationResult.effectiveRate}%</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Dynamic Interactive Charts rendering depending on state */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 flex-1 min-h-[280px] flex flex-col justify-between shadow-sm" id="compost-chart-pane">
            <div className="flex justify-between items-center mb-4">
              <span className="font-sans font-bold text-xs text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-600" />
                Destaque de Evolução do Patrimônio
              </span>
              <span className="text-[10px] text-slate-400 font-mono font-bold">Valores brutos simulados</span>
            </div>

            <div className="flex-1 h-56" id="projection-graphic-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                {activeCalc === 'million' ? (
                  <AreaChart data={millionProjection.chartData}>
                    <defs>
                      <linearGradient id="colorMilTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorMilCont" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} minTickGap={10} tickFormatter={(val) => `Ano ${val}`} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickFormatter={(val) => `R$ ${val / 1000}k`} />
                    <Tooltip 
                      formatter={(value: any) => [formatCurrency(Number(value)), '']}
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.05)' }}
                      labelStyle={{ color: '#0f172a', fontSize: '11px', fontFamily: 'monospace' }}
                    />
                    <Area type="monotone" dataKey="total" name="Patrimônio Acumulado" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorMilTotal)" />
                    <Area type="monotone" dataKey="contributed" name="Total Poupado" stroke="#64748b" strokeWidth={1} fillOpacity={1} strokeDasharray="3 3" fill="url(#colorMilCont)" />
                  </AreaChart>
                ) : (
                  <AreaChart data={compoundInterestData}>
                    <defs>
                      <linearGradient id="colorCi" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} tickFormatter={(val) => `Ano ${val}`} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickFormatter={(val) => `R$ ${val / 1000}k`} />
                    <Tooltip 
                      formatter={(value: any) => [formatCurrency(Number(value)), '']}
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.05)' }}
                      labelStyle={{ color: '#0f172a', fontSize: '11px', fontFamily: 'monospace' }}
                    />
                    <Area type="monotone" dataKey="total" name="Patrimônio Total" stroke="#059669" strokeWidth={2} fillOpacity={1} fill="url(#colorCi)" />
                    <Area type="monotone" dataKey="contribuido" name="Seus Aportes" stroke="#94a3b8" strokeWidth={1.5} fillOpacity={0} strokeDasharray="4 4" />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
            
            {/* Aesthetic disclaimer panel */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-[10px] text-slate-500 mt-4 leading-relaxed" id="info-note-interest">
              💡 <strong>Dica de Planejamento:</strong> No início, seus depósitos constituem a maior parte do capital. Com o passar do tempo, o efeito dos <strong>juros compostos</strong> acelera, tornando-se dominante. Mantenha a constância e reinvista dividendos para maximizar seus retornos.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
