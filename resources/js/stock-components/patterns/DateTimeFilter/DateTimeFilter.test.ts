import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/vue';
import DateTimeFilter from './DateTimeFilter.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

describe('DateTimeFilter', () => {
    it('shows the placeholder when no predicate is set', () => {
        const utils = render(DateTimeFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Updated', testid: 'updated' },
        });
        expect(utils.getByText('Any')).toBeTruthy();
    });

    it('renders a summary (not the placeholder) once a predicate is set', () => {
        const utils = render(DateTimeFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Updated',
                testid: 'updated',
                modelValue: { operator: 'after', value: '2026-03-01T14:30', value2: null },
            },
        });
        expect(utils.queryByText('Any')).toBeNull();
        expect(utils.getByText(/after/)).toBeTruthy();
    });
});
