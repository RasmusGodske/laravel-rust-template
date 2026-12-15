import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/vue';
import { nextTick } from 'vue';
import FilterBar from './FilterBar.vue';

describe('FilterBar', () => {
    it('hides "Clear all" when no filters are active', () => {
        const utils = render(FilterBar, { props: { activeCount: 0 }, slots: { default: () => 'x' } });
        expect(utils.queryByText('Clear all')).toBeNull();
    });

    it('shows "Clear all" with the active count and calls @clearAll', async () => {
        const onClearAll = vi.fn();
        const utils = render(FilterBar, { props: { activeCount: 3, onClearAll }, slots: { default: () => 'x' } });
        expect(utils.getByText('3')).toBeTruthy();

        await fireEvent.click(utils.getByText('Clear all'));
        expect(onClearAll).toHaveBeenCalledOnce();
    });

    it('renders an always-visible search input when searchable', () => {
        const utils = render(FilterBar, {
            props: { searchable: true, searchPlaceholder: 'Search users' },
            slots: { default: () => 'x' },
        });
        expect(utils.getByPlaceholderText('Search users')).toBeTruthy();
    });

    it('names the search input "Search" by default and takes a more specific name', () => {
        const unnamed = render(FilterBar, { props: { searchable: true }, slots: { default: () => 'x' } });
        expect(unnamed.getByRole('textbox', { name: 'Search' })).toBeTruthy();
        unnamed.unmount();

        const named = render(FilterBar, {
            props: { searchable: true, searchAriaLabel: 'Search projects' },
            slots: { default: () => 'x' },
        });
        expect(named.getByRole('textbox', { name: 'Search projects' })).toBeTruthy();
    });

    it('clears the search input on clear-all and calls ONLY @clearAllAction (no search)', async () => {
        const onClearAll = vi.fn();
        const onSearch = vi.fn();
        const utils = render(FilterBar, {
            props: { searchable: true, activeCount: 2, onClearAll, onSearch },
            slots: { default: () => 'x' },
        });
        const input = utils.getByRole('textbox', { name: 'Search' }) as HTMLInputElement;

        await fireEvent.click(utils.getByText('Clear all'));

        expect(onClearAll).toHaveBeenCalledOnce();
        expect(onSearch).not.toHaveBeenCalled();
        expect(input.value).toBe('');
    });

    it('does not fire a late debounced search after clear-all following typed input', async () => {
        vi.useFakeTimers();
        try {
            const onClearAll = vi.fn();
            const onSearch = vi.fn();
            const utils = render(FilterBar, {
                props: { searchable: true, activeCount: 2, onClearAll, onSearch },
                slots: { default: () => 'x' },
            });
            const input = utils.getByRole('textbox', { name: 'Search' });

            // Typing produces exactly one (debounced) search.
            await fireEvent.update(input, 'ali');
            vi.advanceTimersByTime(250);
            expect(onSearch).toHaveBeenCalledOnce();

            // Clear-all must not add a second search — now or after the debounce window.
            await fireEvent.click(utils.getByText('Clear all'));
            vi.advanceTimersByTime(250);
            await nextTick();

            expect(onSearch).toHaveBeenCalledOnce();
            expect(onClearAll).toHaveBeenCalledOnce();
        } finally {
            vi.useRealTimers();
        }
    });

    it('sends one search, with the last text, for letters typed in a row', async () => {
        vi.useFakeTimers();
        try {
            const onSearch = vi.fn(() => Promise.resolve([{ kind: 'loaded', detail: 'Loaded 2 of 9 people.' }]));
            const utils = render(FilterBar, { props: { searchable: true, onSearch }, slots: { default: () => 'x' } });
            const input = utils.getByRole('textbox', { name: 'Search' });

            await fireEvent.update(input, 'a');
            await fireEvent.update(input, 'al');
            await vi.advanceTimersByTimeAsync(250);

            expect(onSearch).toHaveBeenCalledExactlyOnceWith('al');
        } finally {
            vi.useRealTimers();
        }
    });
});
