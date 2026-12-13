/**
 * Pagination's fixtures: its states as plain data, which the page's artboards and the tests render. The links-mode
 * states are paginator links (a middle, the first and the last page); the controlled ones are a page and a total.
 */
import type { PaginationLink } from './Pagination.vue';

export interface PaginationStoryArgs {
    links?: PaginationLink[];
    page?: number;
    pageCount?: number;
    total?: number;
    perPage?: number;
    compact?: boolean;
    ariaLabel?: string;
}

interface PaginationStory {
    name: string;
    args: PaginationStoryArgs;
}

/** Typical 10-page paginator — page 3 active, ellipsis on the right side. */
const tenPageLinks: PaginationLink[] = [
    { url: '/items?page=2', label: '&laquo; Previous', active: false },
    { url: '/items?page=1', label: '1', active: false },
    { url: '/items?page=2', label: '2', active: false },
    { url: null, label: '3', active: true },
    { url: '/items?page=4', label: '4', active: false },
    { url: '/items?page=5', label: '5', active: false },
    { url: null, label: '...', active: false },
    { url: '/items?page=10', label: '10', active: false },
    { url: '/items?page=4', label: 'Next &raquo;', active: false },
];

/** First page — prev is disabled. */
const firstPageLinks: PaginationLink[] = [
    { url: null, label: '&laquo; Previous', active: false },
    { url: null, label: '1', active: true },
    { url: '/items?page=2', label: '2', active: false },
    { url: '/items?page=3', label: '3', active: false },
    { url: '/items?page=2', label: 'Next &raquo;', active: false },
];

/** Last page — next is disabled, ellipsis on the left side. */
const lastPageLinks: PaginationLink[] = [
    { url: '/items?page=9', label: '&laquo; Previous', active: false },
    { url: '/items?page=1', label: '1', active: false },
    { url: null, label: '...', active: false },
    { url: '/items?page=8', label: '8', active: false },
    { url: '/items?page=9', label: '9', active: false },
    { url: null, label: '10', active: true },
    { url: null, label: 'Next &raquo;', active: false },
];

export const paginationStories: PaginationStory[] = [
    {
        name: 'MiddlePage',
        args: { links: tenPageLinks, ariaLabel: 'Pagination' },
    },
    {
        name: 'FirstPage',
        args: { links: firstPageLinks, ariaLabel: 'Pagination' },
    },
    {
        name: 'LastPage',
        args: { links: lastPageLinks, ariaLabel: 'Pagination' },
    },
    {
        name: 'ControlledDefault',
        args: { page: 6, total: 120, perPage: 10, ariaLabel: 'Pagination' },
    },
    {
        name: 'ControlledCompact',
        args: { page: 6, total: 120, perPage: 10, compact: true, ariaLabel: 'Pagination' },
    },
];
