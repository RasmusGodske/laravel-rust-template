import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import { nextTick } from 'vue';
import SelectFilter from './SelectFilter.vue';
import type { FilterOption } from '@/stock-components/patterns/MultiSelectFilter';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

const options: FilterOption[] = [
    { value: 'current', label: 'Current', count: 128 },
    { value: 'approved', label: 'Approved', count: 512 },
];

describe('SelectFilter', () => {
    it('shows the selected option label in the chip', () => {
        const utils = render(SelectFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'Status',
                testid: 'status',
                options,
                modelValue: 'approved',
            },
        });
        expect(utils.getByText('Approved')).toBeTruthy();
    });

    it('shows the placeholder when nothing is selected', () => {
        const utils = render(SelectFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Status', testid: 'status', options },
        });
        expect(utils.getByText('Any')).toBeTruthy();
    });

    it('selecting a row commits the value and closes the popover', async () => {
        const utils = render(SelectFilter, {
            props: { componentEnvironment: createComponentEnvironment(), label: 'Status', testid: 'status', options, open: true },
        });
        await nextTick();

        const row = await screen.findByText('Approved');
        await fireEvent.click(row);

        const value = utils.emitted()['update:modelValue'];
        expect(value![value!.length - 1]).toEqual(['approved']);
        const openEvents = utils.emitted()['update:open'];
        expect(openEvents![openEvents!.length - 1]).toEqual([false]);
    });

    it('hands a picked row to @change', async () => {
        const onChange = vi.fn(() => Promise.resolve([{ kind: 'loaded', detail: 'Loaded the approved invoices.' }]));
        render(SelectFilter, {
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

        await fireEvent.click(await screen.findByText('Approved'));

        expect(onChange).toHaveBeenCalledWith('approved');
    });
});
