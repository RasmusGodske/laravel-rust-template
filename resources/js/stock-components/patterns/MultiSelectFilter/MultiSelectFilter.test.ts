import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import { nextTick } from 'vue';
import MultiSelectFilter from './MultiSelectFilter.vue';
import type { FilterOption } from './MultiSelectFilter.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

const options: FilterOption[] = [
    { value: 'current', label: 'Current', count: 128 },
    { value: 'awaiting', label: 'Awaiting approval', count: 34 },
];

describe('MultiSelectFilter', () => {
    it('summarises the selection with overflow in the chip', () => {
        const utils = render(MultiSelectFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Status',
                testid: 'status',
                options,
                modelValue: ['current', 'awaiting'],
            },
        });
        expect(utils.getByText('Current +1')).toBeTruthy();
    });

    it('passes its aria label to the chip button, which is named after the label otherwise', () => {
        const unnamed = render(MultiSelectFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Status', testid: 'status', options },
        });
        expect(unnamed.getByRole('button', { name: 'Status' })).toBeTruthy();
        unnamed.unmount();

        const named = render(MultiSelectFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Status',
                ariaLabel: 'Filter by status',
                testid: 'status',
                options,
            },
        });
        expect(named.getByRole('button', { name: 'Filter by status' })).toBeTruthy();
    });

    it('shows the placeholder when nothing is selected', () => {
        const utils = render(MultiSelectFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Status', testid: 'status', options },
        });
        expect(utils.getByText('Any')).toBeTruthy();
    });

    it('renders option rows when open and toggles a value on click', async () => {
        const utils = render(MultiSelectFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Status', testid: 'status', options, open: true },
        });
        await nextTick();

        const row = await screen.findByText('Current');
        await fireEvent.click(row);

        const emitted = utils.emitted()['update:modelValue'];
        expect(emitted).toBeTruthy();
        expect(emitted![emitted!.length - 1]).toEqual([['current']]);
    });

    it('hands a picked row to @change', async () => {
        const onChange = vi.fn(() => Promise.resolve([{ kind: 'loaded', detail: 'Loaded the approved invoices.' }]));
        render(MultiSelectFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Status',
                testid: 'status',
                options,
                open: true,
                onChange,
            },
        });
        await nextTick();

        await fireEvent.click(await screen.findByText('Current'));

        expect(onChange).toHaveBeenCalledWith(['current']);
    });
});
