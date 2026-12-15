import { describe, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { renderPagination, renderControlledPagination } from './Pagination.harness';
import type { PaginationLink } from './Pagination.vue';

// Typical multi-page links array (> 3 entries, so Pagination renders).
const multiPageLinks: PaginationLink[] = [
    { url: '/items?page=2', label: '&laquo; Previous', active: false },
    { url: '/items?page=1', label: '1', active: false },
    { url: null, label: '2', active: true },
    { url: '/items?page=3', label: '3', active: false },
    { url: '/items?page=3', label: 'Next &raquo;', active: false },
];

// Single-page sentinel (≤ 3 entries — Pagination renders nothing).
const singlePageLinks: PaginationLink[] = [
    { url: null, label: '&laquo; Previous', active: false },
    { url: null, label: '1', active: true },
    { url: null, label: 'Next &raquo;', active: false },
];

// Links where prev is disabled (first page).
const firstPageLinks: PaginationLink[] = [
    { url: null, label: '&laquo; Previous', active: false },
    { url: null, label: '1', active: true },
    { url: '/items?page=2', label: '2', active: false },
    { url: '/items?page=2', label: 'Next &raquo;', active: false },
];

describe('Pagination', () => {
    it('renders a nav landmark for multi-page results', () => {
        const p = renderPagination(multiPageLinks);
        expect(p.nav()).not.toBeNull();
    });

    it('does NOT render when there is only one page (links.length ≤ 3)', () => {
        const p = renderPagination(singlePageLinks);
        expect(p.nav()).toBeNull();
    });

    it('marks the active page with aria-current="page"', () => {
        const p = renderPagination(multiPageLinks);
        const current = p.currentPage();
        expect(current).not.toBeNull();
        expect(current?.textContent?.trim()).toBe('2');
    });

    it('renders navigable page links as anchor elements', () => {
        const p = renderPagination(multiPageLinks);
        // Page 1 and 3 have URLs and should be links.
        expect(p.link('1')).not.toBeNull();
        expect(p.link('3')).not.toBeNull();
    });

    it('renders disabled prev control with aria-disabled when on first page', () => {
        const p = renderPagination(firstPageLinks);
        const disabled = (p.container as HTMLElement).querySelector('[aria-disabled="true"]');
        expect(disabled).not.toBeNull();
        // Disabled prev should NOT be an anchor.
        expect(disabled?.tagName.toLowerCase()).not.toBe('a');
    });

    it('renders ellipsis without an href', () => {
        const linksWithEllipsis: PaginationLink[] = [
            { url: '/items?page=2', label: '&laquo; Previous', active: false },
            { url: '/items?page=1', label: '1', active: false },
            { url: null, label: '...', active: false },
            { url: null, label: '5', active: true },
            { url: null, label: 'Next &raquo;', active: false },
        ];
        const p = renderPagination(linksWithEllipsis);
        const ellipsis = (p.container as HTMLElement).querySelector('[aria-hidden="true"]');
        expect(ellipsis).not.toBeNull();
        expect(ellipsis?.tagName.toLowerCase()).not.toBe('a');
    });

    it('uses the ariaLabel prop on the nav element', () => {
        const p = renderPagination(multiPageLinks, { ariaLabel: 'Results navigation' });
        expect(p.nav()?.getAttribute('aria-label')).toBe('Results navigation');
    });

    it('decodes HTML entities in labels (« and »)', () => {
        const p = renderPagination(multiPageLinks);
        const container = p.container as HTMLElement;
        const text = container.textContent ?? '';
        expect(text).toContain('«');
        expect(text).toContain('»');
    });
});

describe('Pagination (controlled mode)', () => {
    it('renders buttons, not links, and marks the current page', () => {
        const p = renderControlledPagination({ page: 2, pageCount: 5 });
        expect(p.nav()).not.toBeNull();
        expect(p.container.querySelectorAll('a')).toHaveLength(0);
        expect(p.button('Go to page 3')).not.toBeNull();
        expect(p.currentPage()?.textContent?.trim()).toBe('2');
        expect(p.currentPage()?.tagName.toLowerCase()).toBe('span');
    });

    it('derives the page count from total and perPage', () => {
        const p = renderControlledPagination({ page: 1, total: 38, perPage: 10 });
        expect(p.button('Go to page 4')).not.toBeNull();
        expect(p.button('Go to page 5')).toBeNull();
    });

    it('is hidden when there is one page', () => {
        expect(renderControlledPagination({ page: 1, pageCount: 1 }).nav()).toBeNull();
        expect(renderControlledPagination({ page: 1, total: 0, perPage: 10 }).nav()).toBeNull();
    });

    it('clamps an out-of-range page for rendering', () => {
        const p = renderControlledPagination({ page: 99, pageCount: 3 });
        expect(p.currentPage()?.textContent?.trim()).toBe('3');
    });

    it('hands the chosen page to @pageAction when a page button is clicked', async () => {
        const p = renderControlledPagination({ page: 2, pageCount: 5 });
        await fireEvent.click(p.button('Go to page 4')!);
        expect(p.chosenPages()).toEqual([4]);
    });

    it('hands over previous and next pages', async () => {
        const p = renderControlledPagination({ page: 2, pageCount: 5 });
        await fireEvent.click(p.button('Previous page')!);
        await fireEvent.click(p.button('Next page')!);
        expect(p.chosenPages()).toEqual([1, 3]);
    });

    it('does not emit for the active page or disabled controls', async () => {
        const p = renderControlledPagination({ page: 1, pageCount: 3 });
        await fireEvent.click(p.currentPage()!);
        const prev = p.container.querySelector('[aria-disabled="true"]') as HTMLElement;
        expect(prev.tagName.toLowerCase()).toBe('span');
        await fireEvent.click(prev);
        expect(p.queryByRole('button', { name: /Previous/ })).toBeNull();
        expect(p.currentPage()?.tagName.toLowerCase()).not.toBe('button');
        expect(p.chosenPages()).toEqual([]);
    });

    it('shows full labels by default and only arrows when compact', () => {
        const full = renderControlledPagination({ page: 2, pageCount: 3 });
        expect(full.container.textContent).toContain('« Previous');
        expect(full.container.textContent).toContain('Next »');
        const compact = renderControlledPagination({ page: 2, pageCount: 3, compact: true });
        expect(compact.container.textContent).not.toContain('Previous');
        expect(compact.button('Previous page')?.textContent?.trim()).toBe('«');
        expect(compact.button('Next page')?.textContent?.trim()).toBe('»');
    });

    it('renders an aria-hidden ellipsis for long ranges, keeping onEachSide 1 in compact mode', () => {
        const p = renderControlledPagination({ page: 6, pageCount: 12, compact: true });
        expect(p.container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
        expect(p.button('Go to page 5')).not.toBeNull();
        expect(p.button('Go to page 7')).not.toBeNull();
        expect(p.button('Go to page 4')).toBeNull();
    });
});
