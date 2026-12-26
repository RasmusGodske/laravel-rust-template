import { nextTick, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { usePagedRows } from './usePagedRows';

const rows = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

describe('usePagedRows', () => {
    it('gives all rows, one page, when there are no more than a page of them', () => {
        const paged = usePagedRows(() => rows(10), 25);
        expect(paged.pageRows.value).toHaveLength(10);
        expect(paged.paged.value).toBe(false);
    });

    it('gives a page of rows at a time and moves between pages, never past the ends', () => {
        const paged = usePagedRows(() => rows(60), 25);
        expect(paged.paged.value).toBe(true);
        expect(paged.pageRows.value[0]).toBe(1);
        paged.setPage(3);
        expect(paged.pageRows.value).toEqual(rows(60).slice(50));
        paged.setPage(9);
        expect(paged.page.value).toBe(3);
        paged.setPage(0);
        expect(paged.page.value).toBe(1);
    });

    it('goes back to the first page when a search leaves fewer rows than the page it was on', async () => {
        const source = ref(rows(80));
        const paged = usePagedRows(() => source.value, 25);
        paged.setPage(4);
        source.value = rows(5);
        await nextTick();
        expect(paged.page.value).toBe(1);
        expect(paged.pageRows.value).toHaveLength(5);
    });
});
