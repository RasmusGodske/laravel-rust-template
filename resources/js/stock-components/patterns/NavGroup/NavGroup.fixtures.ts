/**
 * NavGroup's fixtures: its states (an always-open group with one active row, a collapsible group) as plain data, which
 * the page's artboards and the tests render. The rows are described by data (label, href, active) and rendered as nav
 * items, since the rows themselves go in the group's slot.
 */
export interface NavGroupRowArgs {
    label: string;
    href: string;
    active?: boolean;
}

export interface NavGroupStoryArgs {
    /** The group heading. */
    label: string;
    /** Whether the group expands/collapses from its label. */
    collapsible?: boolean;
    /** The rows rendered inside the group (mapped to NavItems by the story). */
    rows: NavGroupRowArgs[];
}

interface NavGroupStory {
    name: string;
    args: NavGroupStoryArgs;
}

const BILLING_ROWS: NavGroupRowArgs[] = [
    { label: 'Invoices', href: '/invoices', active: true },
    { label: 'Receipts', href: '/receipts' },
    { label: 'Account', href: '/account' },
];

/**
 * The states NavGroup varies on: a labelled always-open group (with one active
 * row), and a collapsible group.
 */
export const navGroupStories: NavGroupStory[] = [
    { name: 'Default', args: { label: 'Billing', rows: BILLING_ROWS } },
    { name: 'Collapsible', args: { label: 'Data', collapsible: true, rows: BILLING_ROWS } },
];
