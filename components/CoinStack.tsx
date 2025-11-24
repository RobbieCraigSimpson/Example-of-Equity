import React from 'react';
import { VestingTranche } from '../types';

interface CoinStackProps {
  tranche: VestingTranche;
  currentDate: Date;
  maxShares: number;
  isBlackout: boolean;
  stockPrice: number;
}

export const CoinStack: React.FC<CoinStackProps> = ({
  tranche,
  currentDate,
  maxShares,
  isBlackout,
  stockPrice,
}) => {
  const isVested = currentDate >= tranche.date;
  
  // Height calculation relative to max grant size
  // Ensure a minimum height so even small grants are visible
  const heightPercent = Math.max((tranche.cumulativeVested / maxShares) * 100, 4);

  // Distinguish between Annual milestones and interim Quarters
  const isAnnual = tranche.label.includes("Year") || tranche.label.includes("Start");

  // Dynamic Styles
  let containerClass = "opacity-40 grayscale blur-[0.5px]";
  let barGradient = isAnnual ? "from-slate-600 to-slate-800" : "from-slate-700 to-slate-800";
  let topColor = isAnnual ? "bg-slate-500" : "bg-slate-600";
  let glowClass = "";
  let textColor = isAnnual ? "text-slate-500" : "text-slate-600";
  
  if (isVested) {
    containerClass = "opacity-100 scale-100 blur-0";
    if (isBlackout) {
      // LOCKED / DANGER STATE
      barGradient = "from-red-600 to-red-900";
      topColor = "bg-red-500";
      glowClass = "animate-locked-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]";
      textColor = "text-red-400 font-bold";
    } else {
      // VESTED / SUCCESS STATE
      if (isAnnual) {
          barGradient = "from-yellow-400 to-yellow-600";
          topColor = "bg-yellow-200";
          glowClass = "animate-glow-pulse shadow-[0_0_20px_rgba(234,179,8,0.5)]";
          textColor = "text-yellow-400 font-bold";
      } else {
          barGradient = "from-blue-500 to-blue-700";
          topColor = "bg-blue-300";
          glowClass = "shadow-[0_0_10px_rgba(59,130,246,0.4)]";
          textColor = "text-blue-400 font-medium";
      }
    }
  } else if (tranche.sharesVesting === 0 && tranche.cumulativeVested === 0) {
     // Start Date (special case)
     containerClass = "opacity-80 grayscale-0";
     barGradient = "from-cyan-700 to-cyan-900";
     topColor = "bg-cyan-500";
     textColor = "text-cyan-400";
  }

  // Calculate value for tooltip
  const value = tranche.cumulativeVested * stockPrice;

  return (
    <div 
      className={`group flex flex-col items-center justify-end h-full relative transition-all duration-500 ease-out ${containerClass}`} 
      style={{ flex: 1, minWidth: isAnnual ? '40px' : '20px' }} 
    >
        {/* Floating Tooltip (Glassmorphism) */}
        <div className="absolute bottom-[110%] mb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 min-w-[160px] left-1/2 -translate-x-1/2">
            <div className="bg-slate-900/95 backdrop-blur-xl text-xs rounded-xl p-3 shadow-2xl border border-white/10 transform scale-95 group-hover:scale-100 transition-transform">
                <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-white">{tranche.label}</span>
                    <span className={`text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded ${isVested ? "bg-green-500/20 text-green-400" : "bg-slate-700 text-slate-400"}`}>
                        {isVested ? "Unlocked" : "Pending"}
                    </span>
                </div>
                <div className="h-px bg-white/10 my-2"></div>
                <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400">Date</span>
                    <span className="text-slate-200 font-mono">{tranche.date.toLocaleDateString(undefined, {month:'short', year: '2-digit'})}</span>
                </div>
                <div className="flex justify-between items-center mt-1 text-[10px]">
                    <span className="text-slate-400">Total</span>
                    <span className="text-white font-mono">{Math.round(tranche.cumulativeVested).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center mt-1 bg-white/5 p-1 rounded">
                    <span className="text-slate-300 text-[10px]">Value</span>
                    <span className="text-green-400 font-mono font-bold text-xs">${value.toLocaleString()}</span>
                </div>
            </div>
        </div>

      {/* Pay Review Badge Floating Above - Only on Annual */}
      {tranche.hasPayReview && (
        <div className={`absolute -top-10 transition-all duration-500 z-20 ${isVested ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
            <div className="bg-purple-600/90 backdrop-blur-sm text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full border border-purple-400/50 flex items-center gap-1 whitespace-nowrap shadow-lg">
                <span>📈</span> Review
            </div>
            <div className="w-px h-3 bg-purple-500/50 mx-auto"></div>
        </div>
      )}

      {/* The Bar (Pillar) */}
      <div 
        className={`w-full relative rounded-t transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${glowClass}`}
        style={{ 
            height: `${heightPercent}%`,
            width: isAnnual ? '80%' : '60%' // Annual bars slightly thicker
        }}
      >
        {/* Main Body Gradient */}
        <div className={`absolute inset-0 bg-gradient-to-b ${barGradient} opacity-90 rounded-t overflow-hidden border-x border-t border-white/10`}>
           {/* Futuristic Texture */}
           <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNCIgaGVpZ2h0PSI0IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIwLjUiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4yKSIvPjwvc3ZnPg==')] opacity-30"></div>
           
           {/* Active Shine Effect */}
           {isVested && (
             <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12 translate-x-[-200%] animate-[shine_2.5s_infinite]"></div>
           )}
        </div>

        {/* Top Cap (3D effect) */}
        <div className={`absolute top-0 w-full h-1 ${topColor} opacity-100 shadow-sm z-10 rounded-t`} />
        
        {/* Cliff Icon */}
        {tranche.isCliff && (
            <div className={`absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs transition-all duration-500 ${isVested ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}`}>
                🚀
            </div>
        )}
      </div>

      {/* Label - Only show text for Annual, maybe distinct style for quarters if needed */}
      <div className={`mt-3 text-[9px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors duration-300 ${textColor} ${isVested ? 'scale-105' : ''}`}>
        {isAnnual ? tranche.label.replace(' (Cliff)', '') : tranche.label}
      </div>
    </div>
  );
};