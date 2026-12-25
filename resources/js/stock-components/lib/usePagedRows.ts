import { computed, ref, watch } from 'vue';

/**
 * usePagedRows — a long list shown a page at a time (every state is designed: a list that can grow has a plan before it grows).
 *
 * `rows` is what the list shows after its search and filters; the composable keeps the current page, gives back only that page's rows
 * and goes back to the first page when the rows change so many that the page is gone (a new search). With `perPage` rows or fewer
 * there is one page and a page control has nothing to do (`paged` is false).
 */
export function usePagedRows<T>(rows: () => T[], perPage = 25) {
    const page = ref(1);
    const total = computed(() => rows().length);
    const pageCount = computed(() => Math.max(1, Math.ceil(total.value / perPage)));
    watch(total, () => {
        if (page.value > pageCount.value) page.value = 1;
    });
    const pageRows = computed(() => rows().slice((page.value - 1) * perPage, page.value * perPage));
    const paged = computed(() => total.value > perPage);
    const setPage = (next: number): void => {
        page.value = Math.min(Math.max(1, next), pageCount.value);
    };
    return { page, perPage, total, pageCount, pageRows, paged, setPage };
}
