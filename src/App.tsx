/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  TrendingUp, TrendingDown, DollarSign, Activity, AlertCircle, Play, Square, Settings, ShieldCheck, Download,
  Target, BarChart3, PieChart
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
interface Position {
  id: string; symbol: string; type: string; lot: number;
  openPrice: number; currentPrice: number; sl: number; tp: number; profit: number;
}
interface LogEntry { time: string; type: string; msg: string; }
interface EquityPoint { time: string; equity: number; }
interface RejectedSignal { time: string; msg: string; }

interface PerformanceStats {
  win_rate: number;
  profit_factor: number;
  total_trades: number;
  drawdown: number;
  pnl_daily: number;
  pnl_weekly: number;
  winning_trades: number;
  losing_trades: number;
}

export default function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState({ equity: 0, balance: 0 });
  const [performance, setPerformance] = useState<PerformanceStats>({
    win_rate: 0, profit_factor: 0, total_trades: 0, drawdown: 0,
    pnl_daily: 0, pnl_weekly: 0, winning_trades: 0, losing_trades: 0
  });
  const [positions, setPositions] = useState<Position[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [rejectedSignals, setRejectedSignals] = useState<RejectedSignal[]>([]);
  const [equityData, setEquityData] = useState<EquityPoint[]>([]);

  const API_URL = "http://127.0.0.1:5000/api";

  const fetchData = async () => {
    try {
      const resStatus = await fetch(`${API_URL}/status`);
      const dataStatus = await resStatus.json();
      setIsRunning(dataStatus.isRunning);
      setStatus({ equity: dataStatus.equity || 0, balance: dataStatus.balance || 0 });
      
      if (dataStatus.performance) {
        setPerformance(dataStatus.performance);
      }
      
      if (dataStatus.equity > 0) {
        setEquityData(prev => {
          const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
          if (prev.length > 0 && prev[prev.length - 1].time === now) return prev;
          return [...prev, { time: now, equity: dataStatus.equity }].slice(-20);
        });
      }

      const resPos = await fetch(`${API_URL}/positions`);
      const dataPos = await resPos.json();
      setPositions(Array.isArray(dataPos) ? dataPos : []);

      const resLogs = await fetch(`${API_URL}/logs`);
      const dataLogs = await resLogs.json();
      setLogs(Array.isArray(dataLogs) ? dataLogs : []);
      
      const resRejected = await fetch(`${API_URL}/rejected_signals`);
      const dataRejected = await resRejected.json();
      setRejectedSignals(Array.isArray(dataRejected) ? dataRejected : []);

    } catch (err) {
      console.error("API non joignable. Le bot Python est-il lancé ?");
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const toggleBot = async () => {
    try {
      await fetch(`${API_URL}/${isRunning ? 'stop' : 'start'}`, { method: 'POST' });
      fetchData();
    } catch (err) {
      alert("Impossible de contacter le bot Python. Assurez-vous qu'il est en cours d'exécution sur le port 5000.");
    }
  };

  const currentProfit = status.equity - status.balance;
  const profitStr = currentProfit >= 0 ? `+$${currentProfit.toFixed(2)}` : `-$${Math.abs(currentProfit).toFixed(2)}`;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-100 font-sans selection:bg-blue-500/30">
      {/* Top Navigation */}
      <nav className="border-b border-gray-800 bg-[#111111] px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Pro Quant <span className="text-blue-500">Forex Bot</span></h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-sm text-gray-400">
            <span className="relative flex h-3 w-3">
              <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", isRunning ? "bg-green-400" : "bg-red-400")}></span>
              <span className={cn("relative inline-flex rounded-full h-3 w-3", isRunning ? "bg-green-500" : "bg-red-500")}></span>
            </span>
            {isRunning ? 'Système Actif' : 'Système Suspendu'}
          </span>
          <button 
            onClick={toggleBot}
            className={cn(
              "px-4 py-2 rounded-md font-medium text-sm transition-all flex items-center gap-2",
              isRunning 
                ? "bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20" 
                : "bg-green-500/10 text-green-500 hover:bg-green-500/20 border border-green-500/20"
            )}
          >
            {isRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isRunning ? 'Arrêter Bot' : 'Démarrer Bot'}
          </button>
          
          <button className="p-2 text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-md transition-colors border border-gray-700/50">
            <Download className="w-5 h-5" title="Télécharger le code Python" />
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        
        {/* Notice for AI Studio Environment */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div className="text-sm text-blue-200/80 leading-relaxed">
            <strong className="text-blue-300">Architecture Distribuée :</strong> Le système a été divisé en trois modules : <code className="bg-blue-900/50 px-1 rounded text-blue-200">bot-dashboard</code> (cette interface), <code className="bg-blue-900/50 px-1 rounded text-blue-200">bot-api</code> (serveur Flask) et <code className="bg-blue-900/50 px-1 rounded text-blue-200">trading-engine</code> (moteur MT5 Python). Exportez ce projet et exécutez <code className="bg-blue-900/50 px-1 rounded text-blue-200">START_BOT.bat</code> sur votre machine Windows pour lancer l'API et le moteur de trading localement.
          </div>
        </div>

        {/* Top Metrics Cards - Financials */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard 
            title="Équité Actuelle" 
            value={`$${status.equity.toLocaleString('en-US', {minimumFractionDigits: 2})}`}
            trend={isRunning ? "En direct" : "En attente"} 
            isPositive={true} 
            icon={<DollarSign className="w-5 h-5 text-green-400" />} 
          />
          <MetricCard 
            title="Profit Latent" 
            value={profitStr} 
            trend={currentProfit >= 0 ? "Positif" : "Négatif"} 
            isPositive={currentProfit >= 0} 
            icon={<TrendingUp className="w-5 h-5 text-blue-400" />} 
          />
          <MetricCard 
            title="PnL Journalier" 
            value={`$${performance.pnl_daily.toFixed(2)}`} 
            trend="Aujourd'hui" 
            isPositive={performance.pnl_daily >= 0} 
            icon={<Activity className="w-5 h-5 text-purple-400" />} 
          />
          <MetricCard 
            title="PnL Hebdomadaire" 
            value={`$${performance.pnl_weekly.toFixed(2)}`} 
            trend="Cette semaine" 
            isPositive={performance.pnl_weekly >= 0} 
            icon={<BarChart3 className="w-5 h-5 text-orange-400" />} 
          />
        </div>

        {/* Second Row Metrics - Performance */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard 
            title="Win Rate" 
            value={`${performance.win_rate}%`} 
            trend={`${performance.winning_trades} W / ${performance.losing_trades} L`} 
            isPositive={performance.win_rate >= 50} 
            icon={<PieChart className="w-5 h-5 text-blue-400" />} 
          />
          <MetricCard 
            title="Profit Factor" 
            value={performance.profit_factor.toString()} 
            trend="Moyenne" 
            isPositive={performance.profit_factor >= 1.5} 
            icon={<Target className="w-5 h-5 text-green-400" />} 
          />
          <MetricCard 
            title="Max Drawdown" 
            value={`${performance.drawdown}%`} 
            trend="Historique" 
            isPositive={performance.drawdown <= 10} 
            icon={<TrendingDown className="w-5 h-5 text-red-400" />} 
          />
          <MetricCard 
            title="Nombre de Trades" 
            value={performance.total_trades.toString()} 
            trend="Total historique" 
            isPositive={true} 
            icon={<Activity className="w-5 h-5 text-gray-400" />} 
          />
        </div>

        {/* Charts & Active Positions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Equity Chart */}
          <div className="lg:col-span-2 bg-[#111111] border border-gray-800 rounded-xl p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold tracking-tight">Courbe d'Équité (En Temps Réel)</h2>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={equityData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis 
                    dataKey="time" 
                    stroke="#666" 
                    tick={{ fill: '#666', fontSize: 12 }} 
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    stroke="#666" 
                    tick={{ fill: '#666', fontSize: 12 }} 
                    axisLine={false}
                    tickLine={false}
                    domain={['dataMin - 50', 'dataMax + 50']}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1A1A1A', borderColor: '#333', borderRadius: '8px', color: '#fff' }}
                    itemStyle={{ color: '#60A5FA' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="equity" 
                    stroke="#3B82F6" 
                    strokeWidth={3} 
                    dot={false}
                    activeDot={{ r: 6, fill: '#3B82F6', stroke: '#111', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Regime & System Health */}
          <div className="bg-[#111111] border border-gray-800 rounded-xl p-6 shadow-2xl flex flex-col">
            <h2 className="text-lg font-semibold tracking-tight mb-6">Analyse IA (Régime)</h2>
            <div className="space-y-4 flex-1">
              <RegimeIndicator pair="EURUSD" status="TREND_BULLISH" confidence={92} />
              <RegimeIndicator pair="GBPUSD" status="TREND_BULLISH" confidence={85} />
              <RegimeIndicator pair="USDJPY" status="RANGE" confidence={78} />
              <RegimeIndicator pair="XAUUSD" status="TREND_BEARISH" confidence={88} />
            </div>
            
            <div className="mt-6 p-4 rounded-lg bg-gray-900 border border-gray-800">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-400">Risque par Trade</span>
                <span className="font-mono text-sm">1.0%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5">
                <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: '10%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section: Positions & Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Active Positions Table */}
          <div className="bg-[#111111] border border-gray-800 rounded-xl p-6 shadow-2xl overflow-hidden flex flex-col">
            <h2 className="text-lg font-semibold tracking-tight mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-gray-400" /> Positions Ouvertes ({positions.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400">
                    <th className="pb-3 font-medium">Symbole</th>
                    <th className="pb-3 font-medium">Type</th>
                    <th className="pb-3 font-medium">Lot</th>
                    <th className="pb-3 font-medium">Entrée</th>
                    <th className="pb-3 font-medium">Actuel</th>
                    <th className="pb-3 font-medium text-right">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50 font-mono text-xs">
                  {positions.map((pos) => (
                    <tr key={pos.id} className="hover:bg-gray-800/30 transition-colors">
                      <td className="py-3 font-sans font-medium text-gray-200">{pos.symbol}</td>
                      <td className="py-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold tracking-wider",
                          pos.type === 'BUY' ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
                        )}>
                          {pos.type}
                        </span>
                      </td>
                      <td className="py-3 text-gray-400">{pos.lot}</td>
                      <td className="py-3 text-gray-400">{pos.openPrice}</td>
                      <td className="py-3 text-gray-300">{pos.currentPrice}</td>
                      <td className={cn("py-3 text-right font-medium", pos.profit >= 0 ? "text-green-400" : "text-red-400")}>
                        {pos.profit >= 0 ? '+' : ''}{pos.profit.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {positions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-gray-500">Aucune position ouverte</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* System Terminal Logs */}
          <div className="bg-[#0A0A0A] border border-gray-800 rounded-xl p-0 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-[#111111]"> 
              <h2 className="text-lg font-semibold tracking-tight">Journal Système (Logs)</h2>
              <Settings className="w-4 h-4 text-gray-500 hover:text-gray-300 cursor-pointer" />
            </div>
            <div className="p-6 font-mono text-xs space-y-3 h-[250px] overflow-y-auto">
              {logs.map((log, i) => (
                <div key={i} className="flex gap-4">
                  <span className="text-gray-600 shrink-0">{log.time}</span>
                  <span className={cn(
                    "shrink-0 w-12",
                    log.type === 'INFO' ? "text-blue-400" : log.type === 'WARN' ? "text-yellow-400" : log.type === 'ERROR' ? "text-red-400" : "text-gray-400"
                  )}>
                    [{log.type}]
                  </span>
                  <span className="text-gray-300">{log.msg}</span>
                </div>
              ))}
              {logs.length === 0 && (
                <div className="text-gray-500">En attente des logs système... Assurez-vous que l'API Python est lancée.</div>
              )}
            </div>
          </div>
        </div>
        
        {/* Rejected Signals */}
        <div className="bg-[#111111] border border-gray-800 rounded-xl p-6 shadow-2xl overflow-hidden">
          <h2 className="text-lg font-semibold tracking-tight mb-4 flex items-center gap-2 text-yellow-500">
            <AlertCircle className="w-5 h-5" /> Derniers Signaux Refusés
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400">
                  <th className="pb-3 font-medium w-32">Heure</th>
                  <th className="pb-3 font-medium">Raison du Refus (Filtrage Qualité)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50 font-mono text-xs">
                {rejectedSignals.map((sig, i) => (
                  <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                    <td className="py-3 text-gray-500">{sig.time}</td>
                    <td className="py-3 text-gray-300">{sig.msg}</td>
                  </tr>
                ))}
                {rejectedSignals.length === 0 && (
                  <tr>
                    <td colSpan={2} className="py-4 text-center text-gray-500">Aucun signal refusé récemment</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}

function MetricCard({ title, value, trend, isPositive, icon }: { title: string, value: string, trend: string, isPositive: boolean, icon: React.ReactNode }) {
  return (
    <div className="bg-[#111111] border border-gray-800 rounded-xl p-5 shadow-lg flex flex-col">
      <div className="flex justify-between items-start mb-4">
        <span className="text-gray-400 text-sm font-medium">{title}</span>
        <div className="p-2 bg-gray-900 rounded-lg border border-gray-800">
          {icon}
        </div>
      </div>
      <div className="mt-auto">
        <h3 className="text-2xl font-bold tracking-tight text-white mb-1">{value}</h3>
        <span className={cn(
          "text-xs font-medium px-2 py-1 rounded-full w-fit",
          isPositive ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
        )}>
          {trend}
        </span>
      </div>
    </div>
  );
}

function RegimeIndicator({ pair, status, confidence }: { pair: string, status: string, confidence: number }) {
  const isTrend = status.includes('TREND');
  const isBullish = status.includes('BULLISH');
  const isRange = status === 'RANGE';

  return (
    <div className="flex items-center justify-between p-3 rounded-lg border border-gray-800 bg-gray-900/50">
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-2 h-2 rounded-full",
          isRange ? "bg-yellow-500" : isBullish ? "bg-green-500" : "bg-red-500"
        )}></div>
        <span className="font-semibold text-gray-200">{pair}</span>
      </div>
      <div className="flex flex-col items-end">
        <span className={cn(
          "text-xs font-bold tracking-wider",
          isRange ? "text-yellow-500" : isBullish ? "text-green-500" : "text-red-500"
        )}>
          {status}
        </span>
        <span className="text-[10px] text-gray-500 mt-0.5">Conf: {confidence}%</span>
      </div>
    </div>
  );
}
