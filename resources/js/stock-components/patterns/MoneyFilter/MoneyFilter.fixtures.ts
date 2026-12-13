/**
 * MoneyFilter's fixtures: its states (empty, above, between, open) and sample currencies, as plain data, which the
 * page's artboards and the tests render. `open` opens the popover.
 */
import type { MoneyPredicate } from './money-filter.types';

export interface MoneyFilterStoryArgs {
    label: string;
    testid: string;
    currencies: string[];
    defaultCurrency?: string;
    precision?: number;
    placeholder?: string;
    disabled?: boolean;
    contentClass?: string;
    modelValue?: MoneyPredicate | null;
    /** When true the popover is open. */
    open?: boolean;
}

const currencies: string[] = ['DKK', 'EUR', 'USD'];

interface MoneyFilterStory {
    name: string;
    args: MoneyFilterStoryArgs;
}

export const moneyFilterStories: MoneyFilterStory[] = [
    { name: 'Empty', args: { label: 'Amount', testid: 'amount', currencies } },
    {
        name: 'Above',
        args: { label: 'Amount', testid: 'amount', currencies, modelValue: { operator: 'gt', value: 1000, value2: null, currency: 'DKK' } },
    },
    {
        name: 'Between',
        args: {
            label: 'Amount',
            testid: 'amount',
            currencies,
            modelValue: { operator: 'between', value: 500, value2: 2000, currency: 'EUR' },
        },
    },
    {
        name: 'Open',
        args: {
            label: 'Amount',
            testid: 'amount',
            currencies,
            modelValue: { operator: 'gt', value: 1000, value2: null, currency: 'DKK' },
            open: true,
        },
    },
];
