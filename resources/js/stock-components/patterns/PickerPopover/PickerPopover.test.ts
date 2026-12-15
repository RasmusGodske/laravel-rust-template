import { describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/vue';
import { makeRows, renderPickerPopover } from './PickerPopover.harness';

describe('PickerPopover', () => {
    describe('opening', () => {
        it('is closed until the trigger is pressed', async () => {
            const picker = renderPickerPopover();

            expect(picker.isOpen()).toBe(false);
            await picker.openPopover();
            expect(picker.isOpen()).toBe(true);
        });

        it('puts focus in the search field, which says what it searches by', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            expect(picker.searchField().placeholder).toBe('Search by name');
            await waitFor(() => expect(document.activeElement).toBe(picker.searchField()));
        });

        it('asks the host for the first rows as it opens', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            expect(picker.searches).toEqual(['']);
        });

        it('starts the search with the text it is given and asks for it at once', async () => {
            const picker = renderPickerPopover({ initialSearch: 'n' });
            await picker.openPopover();

            expect(picker.searchField().value).toBe('n');
            expect(picker.searches).toEqual(['n']);
        });

        it('closes on Escape', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await fireEvent.keyDown(document, { key: 'Escape' });

            await waitFor(() => expect(picker.isOpen()).toBe(false));
        });

        it('closes on Tab', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await picker.press('Tab');

            await waitFor(() => expect(picker.isOpen()).toBe(false));
        });
    });

    describe('states', () => {
        it('shows five placeholder rows on the first load', async () => {
            const picker = renderPickerPopover({ rows: [], loading: true });
            await picker.openPopover();

            expect(picker.skeletonRowCount()).toBe(5);
            expect(picker.optionNames()).toEqual([]);
        });

        it('shows the rows, and ticks the selected one', async () => {
            const picker = renderPickerPopover({ selectedId: 2 });
            await picker.openPopover();

            expect(picker.optionNames()).toEqual(['Customer 1', 'Customer 2', 'Customer 3', 'Customer 4', 'Customer 5']);
            expect(picker.selectedOptionNames()).toEqual(['Customer 2']);
        });

        it('keeps the old rows and shows a spinner in the search field while searching', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await picker.answer({ loading: true });

            expect(picker.optionNames()).toHaveLength(5);
            expect(screen.getByRole('status').textContent).toBe('Searching');
            expect(screen.getByRole('listbox').getAttribute('aria-busy')).toBe('true');
        });

        it('shows no spinner when nothing is loading', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            expect(screen.queryByRole('status')).toBeNull();
        });

        it('says what matched nothing and clears the search from a button, putting focus back', async () => {
            const picker = renderPickerPopover({ rows: [] });
            await picker.openPopover();
            await picker.type('zzz');
            await picker.answer({ rows: [], total: 0 });

            expect(screen.getByText('Nothing matches “zzz”')).toBeTruthy();

            await fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

            expect(picker.searchField().value).toBe('');
            expect(picker.searches.at(-1)).toBe('');
            expect(document.activeElement).toBe(picker.searchField());
        });

        it('says so when there is nothing to choose from at all', async () => {
            const picker = renderPickerPopover({ rows: [] });
            await picker.openPopover();

            expect(screen.getByText('Nothing to choose from')).toBeTruthy();
            expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
        });

        it('announces a failure and asks again from a button', async () => {
            const picker = renderPickerPopover({ rows: [], error: 'Boom' });
            await picker.openPopover();

            expect(screen.getByRole('alert').textContent).toContain('Couldn’t load the list');

            await fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

            expect(picker.searches).toEqual(['', '']);
        });

        it('says when only the first rows of the matches are shown', async () => {
            const picker = renderPickerPopover({ rows: makeRows(50), total: 639 });
            await picker.openPopover();

            expect(screen.getByText('Showing the first 50 of 639. Search to narrow it down.')).toBeTruthy();
        });

        it('says nothing about hidden rows when all of them are shown', async () => {
            const picker = renderPickerPopover({ rows: makeRows(5), total: 5 });
            await picker.openPopover();

            expect(screen.queryByText(/Showing the first/)).toBeNull();
        });

        it('bolds the match in the rows it draws', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();
            await picker.type('stomer');

            expect(screen.getAllByRole('option')[2].querySelector('strong')?.textContent).toBe('stomer');
        });
    });

    describe('search', () => {
        it('waits for the typing to pause, then searches once', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await picker.type('n');
            await picker.type('no');
            await picker.type('nor');
            expect(picker.searches).toEqual(['']);

            await picker.waitForSearchDelay();
            expect(picker.searches).toEqual(['', 'nor']);
        });

        it('searches at once when the field is cleared', async () => {
            const picker = renderPickerPopover({ initialSearch: 'nor' });
            await picker.openPopover();

            await picker.type('');

            expect(picker.searches).toEqual(['nor', '']);
        });
    });

    describe('keyboard', () => {
        it('starts on the first row, or on the selected one', async () => {
            const first = renderPickerPopover();
            await first.openPopover();
            expect(first.activeOptionName()).toBe('Customer 1');
            first.unmount();

            const selected = renderPickerPopover({ selectedId: 3 });
            await selected.openPopover();
            expect(selected.activeOptionName()).toBe('Customer 3');
        });

        it('moves down and up, wrapping at both ends', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await picker.press('ArrowDown');
            expect(picker.activeOptionName()).toBe('Customer 2');

            await picker.press('ArrowUp');
            await picker.press('ArrowUp');
            expect(picker.activeOptionName()).toBe('Customer 5');

            await picker.press('ArrowDown');
            expect(picker.activeOptionName()).toBe('Customer 1');
        });

        it('jumps with Home and End while the search is empty', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await picker.press('End');
            expect(picker.activeOptionName()).toBe('Customer 5');

            await picker.press('Home');
            expect(picker.activeOptionName()).toBe('Customer 1');
        });

        it('leaves Home and End to the text field once something is typed', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();
            await picker.type('cus');

            await picker.press('End');

            expect(picker.activeOptionName()).toBe('Customer 1');
        });

        it('picks the active row with Enter, hands back the whole record and closes', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await picker.press('ArrowDown');
            await picker.press('Enter');

            expect(picker.picks).toEqual([{ id: 2, name: 'Customer 2' }]);
            await waitFor(() => expect(picker.isOpen()).toBe(false));
        });

        it('picks a row with the pointer', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await fireEvent.click(screen.getAllByRole('option')[3]);

            expect(picker.picks).toEqual([{ id: 4, name: 'Customer 4' }]);
        });

        it('makes the row under the pointer the active one', async () => {
            const picker = renderPickerPopover();
            await picker.openPopover();

            await fireEvent.mouseMove(screen.getAllByRole('option')[4]);

            expect(picker.activeOptionName()).toBe('Customer 5');
        });

        it('during a search waits for the answer and picks its first row', async () => {
            const picker = renderPickerPopover({ loadsOnSearch: true });
            await picker.openPopover();
            await picker.answer({ loading: false });
            await picker.type('x');
            await picker.press('ArrowDown');

            await picker.press('Enter');
            expect(picker.picks).toEqual([]);

            await picker.waitForSearchDelay();
            expect(picker.picks).toEqual([]);
            await picker.answer({ loading: false, rows: [{ id: 99, name: 'Xavier' }], total: 1 });

            expect(picker.picks).toEqual([{ id: 99, name: 'Xavier' }]);
        });
    });
});
