/**
 * FolderTabs' fixtures: its states as plain data, which the page's artboards and the tests render. A state describes
 * the whole tree: the `tabs` (each a value and a label, optionally a count, and its panel's text), the `active` tab,
 * and the `panel` and `padded` looks of the content.
 */
export interface FolderTab {
    value: string;
    label: string;
    /** When non-null, renders a count Badge after the label on the trigger. */
    count?: number | null;
    /** Panel body text — rendered into the active FolderTabsContent. */
    content: string;
}

export interface FolderTabsStoryArgs {
    tabs: FolderTab[];
    /** The active (default) tab value. */
    active: string;
    /** Forwarded to FolderTabsContent — render the bordered panel surface. */
    panel?: boolean;
    /** Forwarded to FolderTabsContent — apply the default inner padding. */
    padded?: boolean;
}

interface FolderTabsStory {
    name: string;
    args: FolderTabsStoryArgs;
}

const baseTabs: FolderTab[] = [
    { value: 'details', label: 'Details', content: 'Project details and key figures.' },
    { value: 'history', label: 'History', count: 12, content: 'Audit history of changes.' },
    { value: 'invoices', label: 'Invoices', content: 'Issued invoice lines.' },
];

/**
 * FolderTabs axes: which tab is active (changes the raised-folder + connected
 * panel rendering), the optional count Badge on a trigger, and the panel /
 * line-only modes of the content surface.
 */
export const folderTabsStories: FolderTabsStory[] = [
    // First tab active — the panel opens under the leftmost folder.
    { name: 'Default', args: { tabs: baseTabs, active: 'details' } },
    // A middle tab active, with a count Badge on it.
    { name: 'MiddleActive', args: { tabs: baseTabs, active: 'history' } },
    // Line-only tabs: no bordered panel box (panel: false).
    { name: 'LineOnly', args: { tabs: baseTabs, active: 'details', panel: false } },
];
