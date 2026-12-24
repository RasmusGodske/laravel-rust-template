import { describe, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { renderTablePanelFooter } from './TablePanelFooter.harness';
import type { PaginationLink } from '@/stock-components/patterns/Pagination';

const LINKS: PaginationLink[] = [
    { url: null, label: '&laquo; Previous', active: false },
    { url: '/app/tasks?page=1', label: '1', active: true },
    { url: '/app/tasks?page=2', label: '2', active: false },
    { url: '/app/tasks?page=2', label: 'Next &raquo;', active: false },
];

describe('TablePanelFooter', () => {
    it('renders the summary text when provided', () => {
        const f = renderTablePanelFooter({ summary: 'Showing 1–8 of 18' });
        expect(f.summary('Showing 1–8 of 18')).not.toBeNull();
    });

    it('renders the Pagination control when links are provided', () => {
        const f = renderTablePanelFooter({ links: LINKS });
        expect(f.pagination()).not.toBeNull();
    });

    it('does not render Pagination when links are omitted', () => {
        const f = renderTablePanelFooter({ summary: 'Showing 1–3 of 3' });
        expect(f.pagination()).toBeNull();
    });

    it('does not render Pagination when links is an empty array', () => {
        const f = renderTablePanelFooter({ links: [] });
        expect(f.pagination()).toBeNull();
    });

    describe('controlled mode', () => {
        it('defaults the summary to the shown range', () => {
            const f = renderTablePanelFooter({ page: 2, perPage: 10, total: 38 });
            expect(f.summaryText()).toBe('Showing 11–20 of 38');
        });

        it('clips the range end to the total on the last page', () => {
            const f = renderTablePanelFooter({ page: 4, perPage: 10, total: 38 });
            expect(f.summaryText()).toBe('Showing 31–38 of 38');
        });

        it('clamps a page past the end like Pagination does', () => {
            const f = renderTablePanelFooter({ page: 5, perPage: 10, total: 38 });
            expect(f.summaryText()).toBe('Showing 31–38 of 38');
        });

        it('formats numbers with the locale', () => {
            const f = renderTablePanelFooter({ page: 1, perPage: 1000, total: 12345 });
            expect(f.summaryText()).toBe(`Showing ${(1).toLocaleString()}–${(1000).toLocaleString()} of ${(12345).toLocaleString()}`);
        });

        it('has no default summary when the total is 0', () => {
            const f = renderTablePanelFooter({ page: 1, perPage: 10, total: 0 });
            expect(f.summaryText()).toBeNull();
        });

        it('lets an explicit summary or the summary slot win', () => {
            expect(renderTablePanelFooter({ summary: 'Custom', page: 1, perPage: 10, total: 38 }).summaryText()).toBe('Custom');
            expect(renderTablePanelFooter({ slotSummary: 'Slotted', page: 1, perPage: 10, total: 38 }).summaryText()).toBe('Slotted');
        });

        it('renders controlled Pagination and hands the chosen page to @page', async () => {
            const f = renderTablePanelFooter({ page: 1, perPage: 10, total: 38 });
            expect(f.pagination()).not.toBeNull();
            await fireEvent.click(f.getByRole('button', { name: 'Go to page 2' }));
            expect(f.chosenPages()).toEqual([2]);
        });

        it('hides Pagination for a single page', () => {
            const f = renderTablePanelFooter({ page: 1, perPage: 10, total: 5 });
            expect(f.pagination()).toBeNull();
        });
    });

    it('says a plain count with the word the page gives', () => {
        expect(renderTablePanelFooter({ count: 6, countLabel: 'projects' }).summaryText()).toBe('6 projects');
        expect(renderTablePanelFooter({ count: 1, countLabel: 'project' }).summaryText()).toBe('1 project');
    });

    it('says the number alone when there is no word, and groups a large one by the locale', () => {
        expect(renderTablePanelFooter({ count: 0 }).summaryText()).toBe('0');
        expect(renderTablePanelFooter({ count: 12345, countLabel: 'artifacts' }).summaryText()).toBe('12,345 artifacts');
    });

    it('lets a summary win over a count', () => {
        expect(renderTablePanelFooter({ summary: 'Showing 1–3 of 3', count: 3, countLabel: 'rows' }).summaryText()).toBe('Showing 1–3 of 3');
    });
});
