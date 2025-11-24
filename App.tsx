import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { calculateSchedule, addMonths, isBlackoutDate, getVestedAtDate } from './utils/vestingLogic';
import { CoinStack } from './components/CoinStack';
import { PayoutChart } from './components/PayoutChart';
import { VestingConfig, SimulationState } from './types';
import { generateEquityExplanation } from './services/geminiService';

const App: React.FC = () => {
  // --- Config State ---
  const [totalGrant, setTotalGrant] = useState<number>(10000);
  const [stockPrice, setStockPrice] = useState<number>(10);
  const [startDateStr, setStartDateStr] = useState<string>(
    new Date(new Date().setFullYear(new Date().getFullYear() - 1)).toISOString().split('T')[0]
  );
  
  // Scenario State
  const [scenarioMin, setScenarioMin] = useState<number>(5);
  const [scenarioMid, setScenarioMid] = useState<number>(15);
  const [scenarioMax, setScenarioMax] = useState<number>(40);

  // --- Simulation State ---
  const [monthsElapsed, setMonthsElapsed] = useState<number>(13); 
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [geminiExplanation, setGeminiExplanation] = useState<string>("");
  const [isLoadingGemini, setIsLoadingGemini] = useState<boolean>(false);

  // Derived Values
  const startDate = useMemo(() => new Date(startDateStr), [startDateStr]);
  const currentDate = useMemo(() => addMonths(startDate, monthsElapsed), [startDate, monthsElapsed]);
  
  const schedule = useMemo(() => 
    calculateSchedule(startDate, totalGrant, stockPrice), 
    [startDate, totalGrant, stockPrice]
  );

  const isBlackout = isBlackoutDate(currentDate);
  const { vestedShares } = getVestedAtDate(currentDate, schedule);
  
  const currentTotalValue = vestedShares * stockPrice;
  const potentialTotalValue = totalGrant * stockPrice;
  const percentVested = (vestedShares / totalGrant) * 100;

  // Animation Loop
  useEffect(() => {
    let interval: number;
    if (isAnimating) {
      interval = window.setInterval(() => {
        setMonthsElapsed((prev) => {
          if (prev >= 48) {
            setIsAnimating(false);
            return 48;
          }
          return prev + 0.2; 
        });
      }, 30); 
    }
    return () => clearInterval(interval);
  }, [isAnimating]);

  const handleAskAI = useCallback(async () => {
    setIsLoadingGemini(true);
    setGeminiExplanation("");
    
    const config: VestingConfig = {
      startDate,
      totalGrant,
      stockPrice,
      cliffDurationMonths: 12,
      totalVestingMonths: 48,
    };
    
    const simState: SimulationState = {
      currentDate,
      isBlackout,
      totalVestedShares: vestedShares,
      totalVestedValue: currentTotalValue
    };

    const text = await generateEquityExplanation(config, simState);
    setGeminiExplanation(text);
    setIsLoadingGemini(false);
  }, [startDate, totalGrant, stockPrice, currentDate, isBlackout, vestedShares, currentTotalValue]);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900 via-slate-900 to-black text-white font-sans selection:bg-pink-500 selection:text-white pb-20">
      
      {/* Navbar / HUD */}
      <header className="fixed top-0 w-full z-50 bg-slate-900/40 backdrop-blur-xl border-b border-white/10 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.5)]">
                <span className="text-xl">💎</span>
             </div>
             <div>
                <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-white via-cyan-200 to-blue-400 bg-clip-text text-transparent">
                  VEST<span className="text-blue-500">.</span>IO
                </h1>
                <p className="text-[10px] text-blue-300 font-mono tracking-widest uppercase">Liquidity Intelligence System</p>
             </div>
          </div>
          
          {/* Top Stats HUD */}
          <div className="flex items-center gap-6 bg-black/40 p-2 pr-6 rounded-full border border-white/10 shadow-inner">
            <div className="pl-4">
               <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Unlocked Value</p>
               <div className="flex items-center gap-2">
                 <span className={`text-2xl font-mono font-bold ${isBlackout ? 'text-red-500' : 'text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]'}`}>
                    ${currentTotalValue.toLocaleString()}
                 </span>
                 {isBlackout && <span className="animate-pulse text-red-500">🔒</span>}
               </div>
            </div>
            <div className="h-8 w-px bg-white/10"></div>
            <div>
               <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Potential Max</p>
               <p className="text-xl font-mono font-bold text-slate-300">
                  ${potentialTotalValue.toLocaleString()}
               </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-32 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Control Panel */}
        <div className="lg:col-span-3 space-y-6 animate-float" style={{ animationDuration: '8s' }}>
          
          {/* Glass Card 1: Configuration */}
          <div className="bg-slate-800/40 backdrop-blur-md rounded-2xl p-6 border border-white/10 shadow-2xl relative overflow-hidden group hover:border-blue-500/30 transition-colors">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-blue-500"></div>
            <h2 className="text-sm font-bold uppercase text-blue-300 mb-4 tracking-wider flex items-center gap-2">
               <span>⚙️</span> Grant Parameters
            </h2>
            
            <div className="space-y-5">
              <div className="group/input">
                <label className="block text-xs font-medium text-slate-400 mb-1 group-hover/input:text-cyan-400 transition-colors">Shares Granted</label>
                <input 
                  type="number" 
                  value={totalGrant}
                  onChange={(e) => setTotalGrant(Number(e.target.value))}
                  className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-mono"
                />
              </div>

              <div className="group/input">
                <label className="block text-xs font-medium text-slate-400 mb-1 group-hover/input:text-cyan-400 transition-colors">Vesting Start Date</label>
                <input 
                  type="date" 
                  value={startDateStr}
                  onChange={(e) => setStartDateStr(e.target.value)}
                  className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-mono"
                />
              </div>

              <div className="group/input">
                <label className="block text-xs font-medium text-slate-400 mb-1 flex justify-between group-hover/input:text-cyan-400 transition-colors">
                  <span>Current Stock Price</span>
                  <span className="text-yellow-400 font-mono font-bold text-lg">${stockPrice}</span>
                </label>
                <input 
                  type="range" 
                  min="1" 
                  max="200" 
                  step="1"
                  value={stockPrice}
                  onChange={(e) => setStockPrice(Number(e.target.value))}
                  className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-yellow-500 hover:accent-yellow-400"
                />
              </div>
            </div>
          </div>

          {/* Glass Card 2: Scenarios */}
          <div className="bg-slate-800/40 backdrop-blur-md rounded-2xl p-6 border border-white/10 shadow-2xl hover:border-purple-500/30 transition-colors">
             <h2 className="text-sm font-bold uppercase text-purple-300 mb-4 tracking-wider flex items-center gap-2">
                <span>📈</span> Future Scenarios
             </h2>
             <div className="space-y-4">
                {/* Min */}
                <div>
                   <label className="flex justify-between text-xs text-red-400 mb-1 font-mono">
                      <span>BEAR CASE</span>
                      <span>${scenarioMin}</span>
                   </label>
                   <input type="range" min="1" max="50" step="1" value={scenarioMin} onChange={(e) => setScenarioMin(Number(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-red-500"/>
                </div>
                {/* Mid */}
                <div>
                   <label className="flex justify-between text-xs text-blue-400 mb-1 font-mono">
                      <span>BASE CASE</span>
                      <span>${scenarioMid}</span>
                   </label>
                   <input type="range" min="1" max="100" step="1" value={scenarioMid} onChange={(e) => setScenarioMid(Number(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"/>
                </div>
                {/* Max */}
                <div>
                   <label className="flex justify-between text-xs text-green-400 mb-1 font-mono">
                      <span>BULL CASE</span>
                      <span>${scenarioMax}</span>
                   </label>
                   <input type="range" min="1" max="300" step="5" value={scenarioMax} onChange={(e) => setScenarioMax(Number(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-green-500"/>
                </div>
             </div>
          </div>

          {/* AI Assistant */}
          <div className="bg-gradient-to-br from-indigo-900/80 to-purple-900/80 backdrop-blur-xl rounded-2xl p-1 border border-indigo-400/30 shadow-[0_0_20px_rgba(99,102,241,0.2)]">
             <div className="bg-black/40 rounded-xl p-5 relative overflow-hidden min-h-[160px] flex flex-col justify-between">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500 rounded-full blur-[50px] opacity-30 animate-pulse"></div>
                
                <div>
                    <h2 className="text-sm font-bold text-indigo-200 flex items-center gap-2 mb-2">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                    </span>
                    AI ADVISOR
                    </h2>
                    
                    <div className="text-xs text-indigo-100/90 leading-relaxed font-light">
                    {isLoadingGemini ? (
                        <div className="flex flex-col gap-2 mt-2">
                            <div className="h-1 bg-indigo-500/50 rounded w-3/4 animate-pulse"></div>
                            <div className="h-1 bg-indigo-500/50 rounded w-1/2 animate-pulse delay-75"></div>
                            <div className="h-1 bg-indigo-500/50 rounded w-full animate-pulse delay-150"></div>
                            <p className="mt-2 text-indigo-300">Calculating liquidity trajectory...</p>
                        </div>
                    ) : geminiExplanation ? (
                        <p className="animate-fade-in">{geminiExplanation}</p>
                    ) : (
                        <p className="opacity-60 italic">"Ready to analyze your position. Tap the button below."</p>
                    )}
                    </div>
                </div>

                <button 
                onClick={handleAskAI}
                className="mt-4 w-full bg-indigo-600 hover:bg-indigo-500 hover:shadow-[0_0_15px_rgba(99,102,241,0.6)] text-white text-xs font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-2 border border-indigo-400/50"
                >
                ANALYZE POSITION
                </button>
             </div>
          </div>
        </div>

        {/* Right Visualization Column */}
        <div className="lg:col-span-9 flex flex-col gap-8">
          
          {/* Timeline Controller */}
          <div className="bg-slate-800/60 backdrop-blur-xl rounded-3xl p-8 border border-white/5 shadow-2xl relative overflow-hidden">
             {/* Background Glow */}
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[50%] bg-blue-500/10 blur-[80px] rounded-full"></div>

             <div className="relative z-10 flex justify-between items-end mb-8">
                <div>
                   <h3 className="text-xl font-bold text-white mb-1">Timeline Simulation</h3>
                   <div className="flex items-center gap-2 text-xs text-blue-300">
                     <span className="bg-blue-500/20 px-2 py-0.5 rounded border border-blue-500/30">
                        {Math.floor(monthsElapsed)} Months
                     </span>
                     <span>Elapsed</span>
                   </div>
                </div>
                <div className="text-right">
                    <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
                        {currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                    </div>
                    {isBlackout ? (
                        <div className="inline-flex items-center gap-1 text-red-400 bg-red-900/30 border border-red-500/30 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mt-2 animate-pulse">
                            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> TRADING SUSPENDED
                        </div>
                    ) : (
                         <div className="inline-flex items-center gap-1 text-green-400 bg-green-900/30 border border-green-500/30 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mt-2">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> TRADING OPEN
                        </div>
                    )}
                </div>
             </div>

             {/* The Scrubber */}
             <div className="relative z-10 mb-6">
                <input 
                  type="range" 
                  min="0" 
                  max="48" 
                  step="0.1"
                  value={monthsElapsed}
                  onChange={(e) => {
                      setMonthsElapsed(Number(e.target.value));
                      setIsAnimating(false);
                  }}
                  className="w-full relative z-20"
                />
                {/* Year Markers */}
                <div className="flex justify-between text-[10px] text-slate-500 mt-3 px-1 font-mono uppercase tracking-wider">
                    <span>Day 1</span>
                    <span>Year 1</span>
                    <span>Year 2</span>
                    <span>Year 3</span>
                    <span>Year 4</span>
                </div>
             </div>

             <div className="flex justify-center relative z-10">
                <button 
                    onClick={() => setIsAnimating(!isAnimating)}
                    className={`px-8 py-3 rounded-full font-bold text-sm transition-all transform active:scale-95 shadow-lg flex items-center gap-2 ${
                        isAnimating 
                        ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/40' 
                        : 'bg-white text-slate-900 hover:bg-blue-50 shadow-white/20'
                    }`}
                >
                    {isAnimating ? (
                        <><span>⏹</span> Stop Timelapse</>
                    ) : (
                        <><span>▶</span> Play Timelapse</>
                    )}
                </button>
             </div>
          </div>

          {/* Visualization Area */}
          <div className="grid grid-cols-1 gap-8">
            
            {/* 1. Bar Chart (Coin Stacks) */}
            <div className="bg-slate-900/40 backdrop-blur-md rounded-3xl border border-white/5 p-8 shadow-xl min-h-[450px] flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <span>📊</span> Quarterly Vesting Schedule
                    </h3>
                    
                    {/* Progress Bar */}
                    <div className="hidden md:flex flex-col items-end gap-1">
                        <div className="text-xs font-mono text-cyan-400">{percentVested.toFixed(1)}% Vested</div>
                        <div className="w-32 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                            <div className="h-full bg-cyan-400 transition-all duration-300" style={{ width: `${percentVested}%` }}></div>
                        </div>
                    </div>
                </div>

                <div className="flex-grow flex items-end justify-between gap-2 relative perspective-1000 px-2 pb-4">
                     {/* Horizontal Guide Lines */}
                     <div className="absolute inset-0 pointer-events-none flex flex-col justify-between opacity-10 pb-4 px-4">
                        {[1,2,3,4].map(i => <div key={i} className="w-full h-px bg-white border-t border-dashed border-white/50"></div>)}
                     </div>

                     {schedule.map((tranche, idx) => (
                        <CoinStack 
                            key={idx}
                            tranche={tranche}
                            currentDate={currentDate}
                            maxShares={totalGrant}
                            isBlackout={isBlackout}
                            stockPrice={stockPrice}
                        />
                     ))}
                </div>
            </div>

            {/* 2. Payout Chart */}
            <div className="bg-slate-900/40 backdrop-blur-md rounded-3xl border border-white/5 p-8 shadow-xl">
                 <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <span>🔮</span> Wealth Projection
                    </h3>
                    <div className="flex gap-4 text-[10px] font-mono uppercase tracking-wider">
                        <span className="text-green-400 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400"></span>Bull</span>
                        <span className="text-blue-400 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400"></span>Base</span>
                        <span className="text-red-400 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400"></span>Bear</span>
                    </div>
                 </div>
                 
                 <PayoutChart 
                    schedule={schedule}
                    currentDate={currentDate}
                    startDate={startDate}
                    minPrice={scenarioMin}
                    midPrice={scenarioMid}
                    maxPrice={scenarioMax}
                 />
            </div>
            
            {/* 3. Equity 101 Glossary */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-800/60 backdrop-blur-sm rounded-xl p-5 border border-white/5 hover:bg-slate-800 transition-colors">
                    <div className="text-3xl mb-3">🎟️</div>
                    <h4 className="font-bold text-white mb-2">The Grant</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                        The total pie promised to you. It's allocated to you on day one, but you can't eat it yet. It sits in a locked safe until it "vests."
                    </p>
                </div>
                <div className="bg-slate-800/60 backdrop-blur-sm rounded-xl p-5 border border-white/5 hover:bg-slate-800 transition-colors">
                    <div className="text-3xl mb-3">🏔️</div>
                    <h4 className="font-bold text-white mb-2">The Cliff</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                        A 1-year waiting period. If you leave before 12 months, you get nothing. Cross the line, and you instantly unlock 25% of your total grant.
                    </p>
                </div>
                <div className="bg-slate-800/60 backdrop-blur-sm rounded-xl p-5 border border-white/5 hover:bg-slate-800 transition-colors">
                    <div className="text-3xl mb-3">⏳</div>
                    <h4 className="font-bold text-white mb-2">Vesting</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                        The process of unlocking shares over time. After the cliff, you typically unlock small chunks every 3 months just for staying employed.
                    </p>
                </div>
                <div className="bg-slate-800/60 backdrop-blur-sm rounded-xl p-5 border border-white/5 hover:bg-slate-800 transition-colors">
                    <div className="text-3xl mb-3">🛑</div>
                    <h4 className="font-bold text-white mb-2">Blackout</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                        The "No-Fly Zone." Before quarterly earnings reports, insiders (you) can't trade stock to prevent unfair advantages.
                    </p>
                </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;