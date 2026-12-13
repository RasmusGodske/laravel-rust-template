import type { NumberPredicate } from '@/stock-components/patterns/NumberFilter';

/**
 * A money predicate is a numeric predicate plus the user-selected currency —
 * the currency is part of the value (not fixed page config), which is what
 * makes MoneyFilter its own component rather than a NumberFilter format.
 */
export interface MoneyPredicate extends NumberPredicate {
    currency: string;
}
