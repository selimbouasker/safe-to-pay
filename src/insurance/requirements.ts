/** Insurance the general contractor asks of a sub. Amounts are minimums in US dollars. Same fields as coicheck. */
export type InsuranceRequirements = {
  generalLiabilityEachOccurrence: number;
  generalLiabilityAggregate: number;
  additionalInsured: boolean;
  waiverOfSubrogation: boolean;
  autoCombinedSingleLimit: number;
  workersCompensation: boolean;
  employersLiabilityEachAccident: number;
  umbrella: boolean;
  umbrellaEachOccurrence: number;
  expirationWarningDays: number;
};

const STANDARD: InsuranceRequirements = {
  generalLiabilityEachOccurrence: 1_000_000,
  generalLiabilityAggregate: 2_000_000,
  additionalInsured: true,
  waiverOfSubrogation: true,
  autoCombinedSingleLimit: 1_000_000,
  workersCompensation: true,
  employersLiabilityEachAccident: 1_000_000,
  umbrella: false,
  umbrellaEachOccurrence: 1_000_000,
  expirationWarningDays: 30,
};

/** Insurance clause of each contract, by contract number. */
export const REQUIREMENTS: Record<string, InsuranceRequirements> = {
  "SC-101": STANDARD,
  "SC-102": { ...STANDARD, umbrella: true, umbrellaEachOccurrence: 2_000_000 },
  "SC-103": STANDARD,
};
