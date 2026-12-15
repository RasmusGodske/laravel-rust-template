import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/vue';
import DateFilter from './DateFilter.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

describe('DateFilter', () => {
    it('shows the placeholder when no predicate is set', () => {
        const utils = render(DateFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Period', testid: 'period' },
        });
        expect(utils.getByText('Any')).toBeTruthy();
    });

    it('renders a summary (not the placeholder) once a predicate is set', () => {
        const utils = render(DateFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Period',
                testid: 'period',
                modelValue: { operator: 'after', value: '2026-03-01', value2: null },
            },
        });
        expect(utils.queryByText('Any')).toBeNull();
        expect(utils.getByText(/after/)).toBeTruthy();
    });
});
