import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/vue';
import NumberFilter from './NumberFilter.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

describe('NumberFilter', () => {
    it('shows the placeholder when no predicate is set', () => {
        const utils = render(NumberFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Tasks', testid: 'tasks' },
        });
        expect(utils.getByText('Any')).toBeTruthy();
    });

    it('summarises a single-operator predicate', () => {
        const utils = render(NumberFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Tasks',
                testid: 'tasks',
                modelValue: { operator: 'gt', value: 1000, value2: null },
            },
        });
        expect(utils.getByText(/> 1[.,]000/)).toBeTruthy();
    });

    it('summarises a between predicate', () => {
        const utils = render(NumberFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Tasks',
                testid: 'tasks',
                modelValue: { operator: 'between', value: 100, value2: 500 },
            },
        });
        expect(utils.getByText('100 – 500')).toBeTruthy();
    });

    it('respects precision in the summary', () => {
        const utils = render(NumberFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Rate',
                testid: 'rate',
                precision: 2,
                modelValue: { operator: 'lt', value: 0.5, value2: null },
            },
        });
        expect(utils.getByText(/< 0[.,]50/)).toBeTruthy();
    });
});
