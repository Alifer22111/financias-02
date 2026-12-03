import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Plus, 
  Trash2, 
  RefreshCw, 
  ExternalLink, 
  Award, 
  Briefcase, 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownRight,
  Info,
  DollarSign,
  Search,
  CheckCircle2
} from 'lucide-react';
import { Asset } from '../types';

interface InvestmentsTrackerProps {
  assets: Asset[];
  onAddAsset: (asset: Omit<Asset, 'id' | 'currentPrice' | 'changePercent'>) => void;
  onDeleteAsset: (id: string) => void;
  onUpdatePrices: (prices: Record<string, { price: number; changePercent: number; dividendYield?: number; pvp?: number; pl?: number; investidor10Url?: string }>) => void;
}

const POPULAR_TICKERS = [
  { symbol: 'PETR4', name: 'Petrobras PN', type: 'acao' as const, dy: '15.2%', pvp: '1.12' },
  { symbol: 'VALE3', name: 'Vale ON', type: 'acao' as const, dy: '8.6%', pvp: '1.34' },
  { symbol: 'ITUB4', name: 'Itaú Unibanco', type: 'acao' as const, dy: '7.8%', pvp: '1.62' },
  { symbol: 'BBAS3', name: 'Banco do Brasil', type: 'acao' as const, dy: '10.4%', pvp: '0.88' },
  { symbol: 'WEGE3', name: 'Weg ON', type: 'acao' as const, dy: '1.6%', pvp: '8.92' },
  { symbol: 'MXRF11', name: 'Maxi Renda FII', type: 'fii' as const, dy: '12.8%', pvp: '1.01' },
  { symbol: 'HGLG11', name: 'CSHG Logística', type: 'fii' as const, dy: '8.9%', pvp: '1.04' },
  { symbol: 'XPML11', name: 'XP Malls FII', type: 'fii' as const, dy: '9.2%', pvp: '0.98' },
  { symbol: 'BTC', name: 'Bitcoin', type: 'crypto' as const, dy: '0%', pvp: '-' }
];

export default function InvestmentsTracker({
  assets,
  onAddAsset,
  onDeleteAsset,
  onUpdatePrices
}: InvestmentsTrackerProps) {
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<Asset['type']>('acao');
  const [quantity, setQuantity] = useState<number | ''>('');
  const [buyPrice, setBuyPrice] = useState<number | ''>('');
  
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [lastSync, setLastSync] = useState<Date | null>(() => {
    const saved = localStorage.getItem('finance_last_assets_sync');
    return saved ? new Date(saved) : null;
  });

  // Automatically refresh asset prices when mounting
  useEffect(() => {
    if (assets.length > 0) {
      refreshData();
    }
  }, []);

  const refreshData = async () => {
    if (assets.length === 0) return;
    setIsUpdating(true);
    setUpdateError('');
    
    try {
      const symbolsList = assets.map(a => a.symbol.trim().toUpperCase()).join(',');
      const response = await fetch(`/api/quotes?symbols=${symbolsList}`);
      
      if (!response.ok) {
        throw new Error('Erro ao buscar dados do Investidor 10');
      }

      const resJson = await response.json();
      if (resJson.success && resJson.data) {
        onUpdatePrices(resJson.data);
        const now = new Date();
        setLastSync(now);
        localStorage.setItem('finance_last_assets_sync', now.toISOString());
      } else {
        throw new Error('Resposta de cotações inválida');
      }
    } catch (e: any) {
      console.error(e);
      setUpdateError('Conexão offline. Exibindo cotações armazenadas em cache local.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSelectPopular = (pop: typeof POPULAR_TICKERS[0]) => {
    setSymbol(pop.symbol);
    setName(pop.name);
    setType(pop.type);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol || !quantity || !buyPrice) return;
    
    const formattedSymbol = symbol.toUpperCase().trim();
    const assetName = name.trim() || `${formattedSymbol}`;

    onAddAsset({
      symbol: formattedSymbol,
      name: assetName,
      type,
      quantity: Number(quantity),
      buyPrice: Number(buyPrice)
    });

    setSymbol('');
    setName('');
    setQuantity('');
    setBuyPrice('');

    // Trigger price fetch for newly added asset
    setTimeout(() => {
      refreshData();
    }, 200);
  };

  // Portfolio Totals calculations
  const portfolioStats = assets.reduce((total, asset) => {
    const currentPrice = asset.currentPrice || asset.buyPrice;
    const cost = asset.quantity * asset.buyPrice;
    const currentVal = asset.quantity * currentPrice;
    const profit = currentVal - cost;
    const annualDividends = (asset.dividendYield || 0) > 0 ? (currentVal * ((asset.dividendYield || 0) / 100)) : 0;
    
    return {
      totalCost: total.totalCost + cost,
      totalCurrent: total.totalCurrent + currentVal,
      totalProfit: total.totalProfit + profit,
      totalAnnualDividends: total.totalAnnualDividends + annualDividends
    };
  }, { totalCost: 0, totalCurrent: 0, totalProfit: 0, totalAnnualDividends: 0 });

  const totalYieldPercent = portfolioStats.totalCost > 0 
    ? (portfolioStats.totalProfit / portfolioStats.totalCost) * 100 
    : 0;

  const averageDy = portfolioStats.totalCurrent > 0
    ? (portfolioStats.totalAnnualDividends / portfolioStats.totalCurrent) * 100
    : 0;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const getInvestidor10Link = (asset: Asset) => {
    if (asset.investidor10Url) return asset.investidor10Url;
    const sym = asset.symbol.toUpperCase().trim();
    if (asset.type === 'acao') {
      return `https://investidor10.com.br/acoes/${sym.toLowerCase()}/`;
    }
    if (asset.type === 'fii') {
      return `https://investidor10.com.br/fiis/${sym.toLowerCase()}/`;
    }
    if (asset.type === 'crypto') {
      const cryptoNameMap: Record<string, string> = {
        'BTC': 'bitcoin',
        'ETH': 'ethereum',
        'SOL': 'solana',
      };
      const nameInUrl = cryptoNameMap[sym] || 'bitcoin';
      return `https://investidor10.com.br/criptomoedas/${nameInUrl}/`;
    }
    return `https://investidor10.com.br/`;
  };

  return (
    <div className="space-y-6" id="investments-container">
      
      {/* Investidor 10 Official Header Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm" id="investidor10-board">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-sans font-black uppercase tracking-widest flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-emerald-600" />
                Sincronizado Investidor 10 • Tempo Real
              </span>
              {isUpdating && (
                <span className="text-[11px] text-emerald-600 flex items-center gap-1.5 animate-pulse font-semibold">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Atualizando cotações e indicadores...
                </span>
              )}
            </div>
            <h2 className="font-sans font-black text-2xl text-slate-900 tracking-tight">
              Carteira de Investimentos & Ativos B3
            </h2>
            <p className="font-sans text-xs text-slate-500 max-w-2xl leading-relaxed">
              Monitore cotações ao vivo, rentabilidade acumulada, Dividend Yield (DY), P/VP e proventos estimados diretamente integrados aos dados do <strong>Investidor 10</strong>.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://investidor10.com.br"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
            >
              <span>Abrir Investidor 10</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={refreshData}
              disabled={isUpdating || assets.length === 0}
              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>Sincronizar Cotações</span>
            </button>
          </div>
        </div>

        {/* Global Portfolio Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-100 mt-6 pt-6" id="portfolio-metric-cards">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <span className="text-[10px] uppercase font-sans text-slate-400 font-bold block tracking-wider">Custo Total de Aquisição</span>
            <span className="text-xl font-mono font-bold text-slate-800 mt-1 block">
              {formatCurrency(portfolioStats.totalCost)}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">Preço médio ponderado</span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <span className="text-[10px] uppercase font-sans text-slate-400 font-bold block tracking-wider">Patrimônio Atual (Mercado)</span>
            <span className="text-xl font-mono font-bold text-emerald-600 mt-1 block">
              {formatCurrency(portfolioStats.totalCurrent)}
            </span>
            <span className="text-[10px] text-emerald-600 mt-1 block font-semibold">Valor com cotações ao vivo</span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <span className="text-[10px] uppercase font-sans text-slate-400 font-bold block tracking-wider">Lucro / Prejuízo Acumulado</span>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-xl font-mono font-bold ${
                portfolioStats.totalProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}>
                {portfolioStats.totalProfit >= 0 ? '+' : ''}{formatCurrency(portfolioStats.totalProfit)}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                portfolioStats.totalProfit >= 0 
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                  : 'bg-rose-50 text-rose-700 border border-rose-100'
              }`}>
                {portfolioStats.totalProfit >= 0 ? '+' : ''}{totalYieldPercent.toFixed(2)}%
              </span>
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Rentabilidade nominal</span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <span className="text-[10px] uppercase font-sans text-slate-400 font-bold block tracking-wider">Dividendos Estimados (Ano)</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl font-mono font-bold text-sky-700">
                {formatCurrency(portfolioStats.totalAnnualDividends)}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono font-bold bg-sky-50 text-sky-700 border border-sky-100">
                DY {averageDy.toFixed(1)}%
              </span>
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">~ {formatCurrency(portfolioStats.totalAnnualDividends / 12)}/mês passivo</span>
          </div>
        </div>

        {updateError && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-800 mt-4 flex items-start gap-2">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
            <span>{updateError}</span>
          </div>
        )}
        
        {lastSync && (
          <div className="text-[9px] font-mono text-slate-400 mt-3 text-right">
            Última sincronização Investidor 10: {lastSync.toLocaleDateString()} às {lastSync.toLocaleTimeString()}
          </div>
        )}
      </div>

      {/* Main Grid: Form + Asset List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6" id="investments-grid">
        
        {/* Form Column */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5" id="asset-form-card">
          <h3 className="font-sans font-bold text-base text-slate-900 flex items-center gap-2">
            <Plus className="w-5 h-5 text-emerald-600" />
            Adicionar Ativo à Carteira
          </h3>

          {/* Quick Select Trending Assets on Investidor 10 */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Ativos Populares no Investidor 10
            </span>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_TICKERS.map((pop) => (
                <button
                  key={pop.symbol}
                  type="button"
                  onClick={() => handleSelectPopular(pop)}
                  className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                    symbol === pop.symbol
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-500 hover:text-emerald-700'
                  }`}
                >
                  {pop.symbol}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 font-semibold">Código do Ativo / Ticker</label>
              <input
                type="text"
                required
                placeholder="Ex: PETR4, VALE3, MXRF11, BTC"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-sans font-bold uppercase tracking-wider text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 font-semibold">Nome da Empresa ou Fundo</label>
              <input
                type="text"
                placeholder="Ex: Petrobras PN, Itaú Unibanco"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-sans text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-500 font-semibold">Classe do Ativo</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as Asset['type'])}
                className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-sans text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
              >
                <option value="acao">Ações (B3)</option>
                <option value="fii">Fundos Imobiliários (FIIs)</option>
                <option value="crypto">Criptomoedas</option>
                <option value="outro">Renda Fixa / Outros</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 font-semibold">Quantidade</label>
                <input
                  type="number"
                  required
                  min="0.00001"
                  step="any"
                  placeholder="Ex: 100"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-mono text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 font-semibold">Preço Médio (R$)</label>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  placeholder="Ex: 34.50"
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-[#f8fafc] border border-slate-200 rounded-xl px-4 py-2.5 font-mono text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-xs font-bold py-3 px-4 rounded-xl transition-all shadow-md mt-2 flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
            >
              <Briefcase className="w-4 h-4" />
              <span>Adicionar Ativo à Carteira</span>
            </button>
          </form>
        </div>

        {/* Asset Listing Column */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 flex flex-col justify-between shadow-sm" id="asset-list-card">
          <div>
            <div className="flex justify-between items-center mb-5">
              <div>
                <h3 className="font-sans font-bold text-base text-slate-900">Ativos em Carteira</h3>
                <p className="text-xs text-slate-400 mt-0.5">Indicadores sincronizados com a base do Investidor 10.</p>
              </div>
              <span className="text-[10px] bg-slate-50 border border-slate-200 px-3 py-1 rounded-full text-slate-600 font-mono font-bold">
                {assets.length} Ativos Cadastrados
              </span>
            </div>

            {assets.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl" id="asset-empty-state">
                <p className="font-sans text-xs text-slate-400">Nenhum investimento cadastrado na carteira.</p>
                <p className="font-sans text-[11px] text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                  Adicione ações (PETR4, VALE3), fundos imobiliários (MXRF11) ou criptomoedas no painel lateral para acompanhar cotações e proventos em tempo real!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto" id="asset-table-wrapper">
                <table className="w-full border-collapse" id="assets-tracker-table">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-[10px] font-sans font-bold text-slate-400 uppercase tracking-widest bg-slate-50/60">
                      <th className="py-2.5 px-3">Ativo / Indicadores</th>
                      <th className="py-2.5 px-3 text-right">Qtd</th>
                      <th className="py-2.5 px-3 text-right">Preço Médio</th>
                      <th className="py-2.5 px-3 text-right text-emerald-600">Cotação Atual</th>
                      <th className="py-2.5 px-3 text-right">DY 12M</th>
                      <th className="py-2.5 px-3 text-right">Rentabilidade</th>
                      <th className="py-2.5 px-3 text-center">Investidor 10</th>
                      <th className="py-2.5 px-3 text-center">Remover</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((asset) => {
                      const cost = asset.quantity * asset.buyPrice;
                      const currentVal = asset.quantity * (asset.currentPrice || asset.buyPrice);
                      const activeProfit = currentVal - cost;
                      const activeYieldPercent = cost > 0 ? (activeProfit / cost) * 100 : 0;
                      
                      return (
                        <tr 
                          key={asset.id} 
                          className="border-b border-slate-100 hover:bg-slate-50/50 text-xs font-sans transition-colors"
                        >
                          <td className="py-3 px-3">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-slate-900 uppercase tracking-wide">
                                  {asset.symbol}
                                </span>
                                <span className={`text-[8px] px-1.5 py-0.2 rounded font-sans font-extrabold uppercase ${
                                  asset.type === 'acao' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                  asset.type === 'fii' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                  asset.type === 'crypto' ? 'bg-sky-50 text-sky-700 border border-sky-100' :
                                  'bg-slate-50 text-slate-500'
                                }`}>
                                  {asset.type}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 block truncate max-w-[140px] mt-0.5">{asset.name}</span>
                              {asset.pvp !== undefined && (
                                <span className="text-[9px] text-slate-500 font-mono">
                                  P/VP: <strong>{asset.pvp}</strong> {asset.pl ? `• P/L: ${asset.pl}` : ''}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-3 font-mono font-bold text-slate-600 text-right">
                            {asset.quantity}
                          </td>

                          <td className="py-3 px-3 font-mono text-slate-500 text-right">
                            {formatCurrency(asset.buyPrice)}
                          </td>

                          <td className="py-3 px-3 text-right font-mono font-extrabold text-slate-900">
                            {formatCurrency(asset.currentPrice || asset.buyPrice)}
                            {asset.changePercent !== undefined && (
                              <span className={`text-[9px] font-mono font-bold block ${
                                asset.changePercent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                              }`}>
                                {asset.changePercent >= 0 ? '▲ +' : '▼ '}{asset.changePercent}%
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3 text-right font-mono text-sky-700 font-bold">
                            {asset.dividendYield !== undefined && asset.dividendYield > 0 ? (
                              <div>
                                <span>{asset.dividendYield}%</span>
                                <span className="text-[9px] text-slate-400 block font-normal">
                                  ~{formatCurrency((currentVal * (asset.dividendYield / 100)) / 12)}/mês
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400 font-normal">-</span>
                            )}
                          </td>

                          <td className="py-3 px-3 text-right">
                            <span className={`font-mono font-bold flex flex-col items-end ${
                              activeProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}>
                              <span>{activeProfit >= 0 ? '+' : ''}{formatCurrency(activeProfit)}</span>
                              <span className="text-[10px] flex items-center gap-0.5">
                                {activeProfit >= 0 ? <ArrowUpRight className="w-3 h-3 text-emerald-500" /> : <ArrowDownRight className="w-3 h-3 text-rose-500" />}
                                {activeProfit >= 0 ? '+' : ''}{activeYieldPercent.toFixed(2)}%
                              </span>
                            </span>
                          </td>

                          <td className="py-3 px-3 text-center">
                            <a
                              href={getInvestidor10Link(asset)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-slate-200 transition-all shadow-xs"
                              title="Ver indicadores completos no Investidor 10"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>investidor 10</span>
                            </a>
                          </td>

                          <td className="py-3 px-3 text-center">
                            <button
                              onClick={() => onDeleteAsset(asset.id)}
                              className="text-slate-300 hover:text-rose-500 p-1 rounded-lg transition-colors cursor-pointer"
                              title="Remover ativo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
          <div className="bg-[#f8fafc] p-4 border border-slate-200 rounded-2xl text-[10px] text-slate-500 flex items-start gap-2.5 mt-5 leading-normal" id="invest-tipbox">
            <Info className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <p className="text-slate-500 leading-relaxed">
              Integração ativa com a base de cotações e múltiplos do <strong>Investidor 10</strong>. O Dividend Yield (DY) e P/VP refletem os demonstrativos dos últimos 12 meses. Os cálculos de projeções e rentabilidade também estão acessíveis de forma integrada na <strong>tela principal</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
