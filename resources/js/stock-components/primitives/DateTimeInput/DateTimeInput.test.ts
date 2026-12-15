import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/vue';
import DateTimeInput from './DateTimeInput.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

describe('DateTimeInput', () => {
    it('shows the placeholder on the trigger when empty', () => {
        const t = render(DateTimeInput, {
            props: { componentEnvironment: createComponentEnvironment(), placeholder: 'Pick date & time' },
        });
        expect(t.getByText('Pick date & time')).toBeTruthy();
    });

    it('shows a formatted date-time label on the trigger when a value is set', () => {
        const t = render(DateTimeInput, {
            props: { componentEnvironment: createComponentEnvironment(), modelValue: '2026-03-01T14:30', ariaLabel: 'Updated' },
        });
        // Format is locale-dependent; assert it reflects the value rather than the placeholder.
        expect(t.getByRole('button').textContent).toMatch(/2026/);
    });
});
