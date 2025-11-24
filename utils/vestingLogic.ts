import { VestingTranche } from "../types";

export const addMonths = (date: Date, months: number): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};

export const isBlackoutDate = (date: Date): boolean => {
  // Logic: Blackout is 15 days before quarter end until quarter end
  // Quarter ends: Mar 31 (2), Jun 30 (5), Sep 30 (8), Dec 31 (11)
  const month = date.getMonth();
  const day = date.getDate();

  const isQuarterEndMonth = [2, 5, 8, 11].includes(month);
  
  if (isQuarterEndMonth && day >= 15) {
    return true;
  }
  return false;
};

export const calculateSchedule = (
  startDate: Date,
  totalGrant: number,
  stockPrice: number
): VestingTranche[] => {
  const tranches: VestingTranche[] = [];
  
  // 1. Initial State (Start Date)
  tranches.push({
    date: startDate,
    label: "Start",
    sharesVesting: 0,
    cumulativeVested: 0,
    cumulativeValue: 0,
    isCliff: false,
    hasPayReview: false,
  });

  // 2. The Cliff (Year 1)
  // Standard 25% vest at 12 months
  const cliffDate = addMonths(startDate, 12);
  const quarterShares = totalGrant * 0.25; // 25% of total
  const annualShares = totalGrant * 0.25; // Amount vesting per year

  tranches.push({
    date: cliffDate,
    label: "Year 1 (Cliff)",
    sharesVesting: quarterShares,
    cumulativeVested: quarterShares,
    cumulativeValue: quarterShares * stockPrice,
    isCliff: true,
    hasPayReview: true, // Annual Review
  });

  // 3. Post-Cliff: Quarterly Vesting for Years 2, 3, 4
  // Remaining 75% vests over 3 years (12 quarters)
  // Each quarter vests 1/16th of total grant (6.25%)
  const quarterlyVestAmount = totalGrant / 16; 

  // We start from month 15 (Year 1 Q1 equivalent) up to Month 48
  let currentCumulative = quarterShares;

  for (let month = 15; month <= 48; month += 3) {
    currentCumulative += quarterlyVestAmount;
    
    const isYearlyMarker = month % 12 === 0; // 24, 36, 48
    const yearNum = month / 12;
    
    let label = "";
    if (isYearlyMarker) {
        label = `Year ${yearNum}`;
    } else {
        // Calculate Quarter relative to the year
        // Month 15 = Y2 Q1, 18 = Y2 Q2, 21 = Y2 Q3
        const qNum = ((month - 12) / 3) % 4;
        const actualQ = qNum === 0 ? 4 : qNum; 
        label = `Q${actualQ}`;
    }

    tranches.push({
      date: addMonths(startDate, month),
      label: label,
      sharesVesting: quarterlyVestAmount,
      cumulativeVested: currentCumulative,
      cumulativeValue: currentCumulative * stockPrice,
      isCliff: false,
      hasPayReview: isYearlyMarker, // Pay review only on annual markers
    });
  }

  return tranches;
};

export const getVestedAtDate = (
  currentDate: Date,
  schedule: VestingTranche[]
): { vestedShares: number; nextVestDate: Date | null } => {
  let vested = 0;
  let nextVest: Date | null = null;

  for (const tranche of schedule) {
    if (currentDate >= tranche.date) {
      vested = tranche.cumulativeVested;
    } else {
      nextVest = tranche.date;
      break;
    }
  }

  return { vestedShares: vested, nextVestDate: nextVest };
};