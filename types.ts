export interface VestingConfig {
  startDate: Date;
  totalGrant: number;
  cliffDurationMonths: number;
  totalVestingMonths: number;
  stockPrice: number;
}

export interface VestingTranche {
  date: Date;
  label: string;
  sharesVesting: number;
  cumulativeVested: number;
  cumulativeValue: number;
  isCliff: boolean;
  hasPayReview: boolean;
}

export interface SimulationState {
  currentDate: Date;
  isBlackout: boolean;
  totalVestedShares: number;
  totalVestedValue: number;
}

export enum SimulationStatus {
  PreCliff = "PRE_CLIFF",
  Vesting = "VESTING",
  FullyVested = "FULLY_VESTED",
}