/**
 * TablePanelFooter's fixtures: its states (a range with page links, the range alone, the links alone, and pages the
 * owner loads in place) as plain data, which the page's artboards and the tests render.
 */

/** Laravel paginator link shape (mirrors Pagination's PaginationLink, kept local so this file stays import-free). */
export interface TablePanelFooterLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface TablePanelFooterStoryArgs {
    summary?: string;
    links?: TablePanelFooterLink[];
    page?: number;
    total?: number;
    perPage?: number;
}

interface TablePanelFooterStory {
    name: string;
    args: TablePanelFooterStoryArgs;
}

const DEMO_LINKS: TablePanelFooterLink[] = [
    { url: null, label: '&laquo; Previous', active: false },
    { url: '/app/tasks?page=1', label: '1', active: true },
    { url: '/app/tasks?page=2', label: '2', active: false },
    { url: '/app/tasks?page=3', label: '3', active: false },
    { url: '/app/tasks?page=2', label: 'Next &raquo;', active: false },
];

/**
 * TablePanelFooter axes: the range summary and the pagination control, shown
 * together and each on its own.
 */
export const tablePanelFooterStories: TablePanelFooterStory[] = [
    { name: 'Full', args: { summary: 'Showing 1–8 of 18', links: DEMO_LINKS } },
    { name: 'SummaryOnly', args: { summary: 'Showing 1–3 of 3' } },
    { name: 'LinksOnly', args: { links: DEMO_LINKS } },
    { name: 'Controlled', args: { page: 2, total: 38, perPage: 10 } },
];
