// Every number that comes from the law, with its date and source.

export type CapRate = {
  id: string;
  /** Highest yearly rate, in percent. */
  cap: number;
  /** What a late payment charge may add to that rate, in points. */
  late: number;
  effectiveDate: string;
  source: string;
};

export const CHECKED_ON = '2026-12-30';

export const CAP_RATES: CapRate[] = [
  { id: 'gn39-2015', cap: 12, late: 2, effectiveDate: '2015-04-01', source: 'GN 39 of 2015' },
];

/** First Schedule of the Act, as amended by GN 111 of 2000. */
export const LIMITS = {
  hire: { maxMonths: 30, minDepositPercent: 0 },
  credit: { maxMonths: 12, minDepositPercent: 50 },
};

/** Percentage points allowed over the cap, since shops round instalments. */
export const TOLERANCE = 0.1;

export const ACT_URL = 'https://www.mra.mu/download/TheHirePurchaseAndCreditSaleAct1964.pdf';
export const REGULATIONS_URL = 'https://www.mcci.org/media/35807/hire-purchase-and-credit-sale-charges-regulations-2000.pdf';
export const CAP_URL = 'https://www.mcci.org/media/111698/hire-purchase-and-credit-sale-charges-amendment-regulations-2015.pdf';
