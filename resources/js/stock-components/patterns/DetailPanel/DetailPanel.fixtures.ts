import type { DetailPanelRow } from './DetailPanel.vue';

/** DetailPanel's fixtures: the facts of one thing, one of them empty, and one very long. */
export const detailPanelRows: DetailPanelRow[] = [
    { key: 'repository', label: 'Repository', value: 'https://example.com/acme/shop' },
    { key: 'branch', label: 'Branch', value: 'main' },
    { key: 'note', label: 'Note', value: null },
    { key: 'state', label: 'State', value: 'Up to date' },
];

export const detailPanelLongValue = 'a-very-long-value-with-no-spaces-in-it-at-all-'.repeat(8);
