import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/vue';
import MoneyFilter from './MoneyFilter.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

const currencies = ['DKK', 'EUR', 'USD'];

describe('MoneyFilter', () => {
    it('shows the placeholder when no predicate is set', () => {
        const utils = render(MoneyFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Amount', testid: 'amount', currencies },
        });
        expect(utils.getByText('Any')).toBeTruthy();
    });

    it('includes the currency in the summary', () => {
        const utils = render(MoneyFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Amount',
                testid: 'amount',
                currencies,
                modelValue: { operator: 'gt', value: 1000, value2: null, currency: 'DKK' },
            },
        });
        expect(utils.getByText(/> 1[.,]000 DKK/)).toBeTruthy();
    });

    it('summarises a between predicate with currency', () => {
        const utils = render(MoneyFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Amount',
                testid: 'amount',
                currencies,
                modelValue: { operator: 'between', value: 500, value2: 2000, currency: 'EUR' },
            },
        });
        expect(utils.getByText(/500 – 2[.,]000 EUR/)).toBeTruthy();
    });
});
