export interface Plan {
  id: 'monthly' | 'quarterly' | 'annual';
  revenueCatId: string;
  /** Billing period length; used to show a per-month price and the saving against monthly. */
  months: number;
  /** i18n key of the plan name. */
  labelKey: string;
  highlighted?: boolean;
}

// Prices come from the store at runtime (localized, with the right currency); never hardcode them.
export const PLANS: Plan[] = [
  { id: 'monthly', revenueCatId: 'tarocarta_monthly', months: 1, labelKey: 'paywall.plan_monthly' },
  { id: 'quarterly', revenueCatId: 'tarocarta_quarterly', months: 3, labelKey: 'paywall.plan_quarterly' },
  { id: 'annual', revenueCatId: 'tarocarta_annual', months: 12, labelKey: 'paywall.plan_annual', highlighted: true },
];

export const FREE_LIMITS = {
  /** Free AI interpretations per day; must match FREE_AI_READINGS_PER_DAY on the server. */
  readingsPerDay: 1,
  /** Extra readings per day from rewarded ads; must match MAX_REWARDED_PER_DAY on the server. */
  rewardedPerDay: 2,
};

