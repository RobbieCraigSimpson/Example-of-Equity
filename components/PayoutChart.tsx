import React, { useMemo, useState } from 'react';
import { VestingTranche } from '../types';

interface PayoutChartProps {
  schedule: VestingTranche[];
  currentDate: Date;
  startDate: Date;
  minPrice: number;
  midPrice: number;
  maxPrice: number;
}

export const PayoutChart: React.FC<PayoutChartProps> = ({
  schedule,
  currentDate,
  startDate,
  minPrice,
  midPrice,
  maxPrice,
}) => {
  const [hoverX, setHoverX] = useState<number | null>(null);

  // Dimensions
  const width = 1000;
  const height = 350;
  const padding = 50;
  
  const maxCumulativeShares = schedule[schedule.length - 1].cumulativeVested;
  const maxPossibleValue = maxCumulativeShares * maxPrice;
  
  // Scales
  const getX = (date: Date) => {
    const totalTime = schedule[schedule.length - 1].date.getTime() - startDate.getTime();
    const pointTime = date.getTime() - startDate.getTime();
    const ratio = Math.max(0, Math.min(1, pointTime / totalTime));
    return padding + ratio * (width - padding * 2);
  };

  const getY = (value: number) => {
    const ratio = value / maxPossibleValue;
    return height - padding - (ratio * (height - padding * 2));
  };

  // Generate Area Paths (for gradients) and Line Paths
  const generatePaths = (price: number) => {
    let lineD = `M ${getX(startDate)} ${getY(0)}`;
    let areaD = `M ${getX(startDate)} ${height - padding}`; // Start at bottom left
    areaD += ` L ${getX(startDate)} ${getY(0)}`;

    schedule.forEach((tranche) => {
      const x = getX(tranche.date);
      const y = getY(tranche.cumulativeVested * price);
      lineD += ` L ${x} ${y}`;
      areaD += ` L ${x} ${y}`;
    });

    // Close area path
    const lastX = getX(schedule[schedule.length-1].date);
    areaD += ` L ${lastX} ${height - padding} Z`;

    return { line: lineD, area: areaD };
  };

  const minPaths = useMemo(() => generatePaths(minPrice), [schedule, minPrice]);
  const midPaths = useMemo(() => generatePaths(midPrice), [schedule, midPrice]);
  const maxPaths = useMemo(() => generatePaths(maxPrice), [schedule, maxPrice]);

  const currentX = getX(currentDate);

  // Grid Generation
  const yLabels = [0, maxPossibleValue / 4, maxPossibleValue / 2, maxPossibleValue * 0.75, maxPossibleValue];

  return (
    <div 
      className="w-full relative group cursor-crosshair"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        setHoverX(x);
      }}
      onMouseLeave={() => setHoverX(null)}
    >
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className="w-full h-auto overflow-visible"
        style={{ filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.3))' }}
      >
        <defs>
          <linearGradient id="gradMin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f87171" stopOpacity="0.3"/>
            <stop offset="100%" stopColor="#f87171" stopOpacity="0"/>
          </linearGradient>
          <linearGradient id="gradMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.3"/>
            <stop offset="100%" stopColor="#60a5fa" stopOpacity="0"/>
          </linearGradient>
          <linearGradient id="gradMax" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ade80" stopOpacity="0.3"/>
            <stop offset="100%" stopColor="#4ade80" stopOpacity="0"/>
          </linearGradient>
        </defs>

        {/* Grid */}
        {yLabels.map((val, i) => (
          <g key={i} opacity="0.1">
            <line x1={padding} y1={getY(val)} x2={width - padding} y2={getY(val)} stroke="white" strokeWidth="1" />
            <text x={padding - 10} y={getY(val) + 4} textAnchor="end" className="fill-white font-mono text-[10px]">${(val / 1000).toFixed(0)}k</text>
          </g>
        ))}

        {/* Areas */}
        <path d={maxPaths.area} fill="url(#gradMax)" />
        <path d={midPaths.area} fill="url(#gradMid)" />
        <path d={minPaths.area} fill="url(#gradMin)" />

        {/* Lines */}
        <path d={maxPaths.line} fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d={midPaths.line} fill="none" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d={minPaths.line} fill="none" stroke="#f87171" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Current Time Line */}
        <line 
          x1={currentX} 
          y1={padding} 
          x2={currentX} 
          y2={height - padding} 
          stroke="white" 
          strokeWidth="2" 
          strokeDasharray="4 4" 
          opacity="0.8"
        />
        
        {/* Dynamic Dots at Current Time */}
        {(() => {
           // Percentage Progress
           const totalTime = schedule[schedule.length - 1].date.getTime() - startDate.getTime();
           const elapsed = currentDate.getTime() - startDate.getTime();
           const progress = Math.max(0, Math.min(1, elapsed / totalTime));
           const shareFactor = progress * maxCumulativeShares;

           const yMax = getY(shareFactor * maxPrice);
           const yMid = getY(shareFactor * midPrice);
           const yMin = getY(shareFactor * minPrice);

           if (currentX > padding && currentX < width - padding) {
               return (
                 <g>
                    <circle cx={currentX} cy={yMax} r="6" className="fill-green-900 stroke-green-400 stroke-2 animate-pulse" />
                    <circle cx={currentX} cy={yMid} r="6" className="fill-blue-900 stroke-blue-400 stroke-2 animate-pulse" />
                    <circle cx={currentX} cy={yMin} r="6" className="fill-red-900 stroke-red-400 stroke-2 animate-pulse" />
                    
                    {/* Tooltip for Max (Top one) */}
                    <rect x={currentX + 10} y={yMax - 25} width="110" height="50" rx="4" fill="#1e293b" stroke="#4ade80" strokeWidth="1" opacity="0.9" />
                    <text x={currentX + 20} y={yMax - 10} fill="#4ade80" className="text-xs font-bold font-mono">Max: ${(shareFactor * maxPrice).toLocaleString()}</text>
                    <text x={currentX + 20} y={yMax + 10} fill="#94a3b8" className="text-[10px]">Projection</text>
                 </g>
               )
           }
           return null;
        })()}

      </svg>
    </div>
  );
};