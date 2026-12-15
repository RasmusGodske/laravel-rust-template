import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { PaginationLink } from './Pagination.vue';
import { Pagination } from './index';

/**
 * Test harness for the Pagination pattern — the component-test analogue of a
 * Pest page object. Tests query by role and accessible name, never by class
 * strings.
 *
 * Queries are scoped to `within(utils.container)` so multiple mounted instances
 * in the same test don't cross-contaminate.
 */
interface PaginationHarness extends RenderResult {
    /** The pages the owner's `@pageAction` was handed, in order (controlled mode). */
    chosenPages(): number[];
    nav(): HTMLElement | null;
    link(label: string): HTMLElement | null;
    currentPage(): HTMLElement | null;
    disabledControl(label: string): HTMLElement | null;
    button(name: string): HTMLElement | null;
}

interface PaginationOptions {
    ariaLabel?: string;
    class?: string;
}

function paginationApi(utils: RenderResult, chosenPages: number[] = []): PaginationHarness {
    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        chosenPages: () => chosenPages,
        nav: () => scope().queryByRole('navigation'),
        link: (label: string) => scope().queryByRole('link', { name: label }),
        currentPage: () => (utils.container as HTMLElement).querySelector('[aria-current="page"]') as HTMLElement | null,
        button: (name: string) => scope().queryByRole('button', { name }),
        disabledControl: (label: string) =>
            (utils.container as HTMLElement).querySelector(`[aria-disabled="true"]`)
                ? ((utils.container as HTMLElement).querySelector(`[aria-disabled="true"][aria-label="${label}"]`) ??
                  (Array.from((utils.container as HTMLElement).querySelectorAll('[aria-disabled="true"]')).find(el =>
                      el.textContent?.includes(label),
                  ) as HTMLElement | null) ??
                  null)
                : null,
    };
}

/** Render Pagination with the given links and optional props. */
export function renderPagination(links: PaginationLink[], options: PaginationOptions = {}): PaginationHarness {
    const { ariaLabel, class: cls } = options;
    return paginationApi(
        render(Pagination, {
            props: {
                links,
                ...(ariaLabel !== undefined && { ariaLabel }),
                ...(cls !== undefined && { class: cls }),
            },
        }),
    );
}

interface ControlledPaginationOptions {
    page: number;
    pageCount?: number;
    total?: number;
    perPage?: number;
    onEachSide?: number;
    compact?: boolean;
}

/** Render Pagination in controlled mode (no `links`). `chosenPages()` lists what `@pageAction` was handed. */
export function renderControlledPagination(options: ControlledPaginationOptions & { onPage?: (page: number) => unknown }): PaginationHarness {
    const chosenPages: number[] = [];
    const onPage = options.onPage ?? ((page: number) => void chosenPages.push(page));

    return paginationApi(render(Pagination, { props: { ...options, onPage } }), chosenPages);
}
