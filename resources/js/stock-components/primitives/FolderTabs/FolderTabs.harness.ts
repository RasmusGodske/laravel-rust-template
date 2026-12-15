import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { FolderTabs, FolderTabsList, FolderTabsTrigger, FolderTabsContent } from './index';

/**
 * Test harness for the FolderTabs primitive (page-object analogue).
 *
 * FolderTabs wraps the UI SDK's Tabs. Its TabsPanel renders its
 * children immediately (not teleported) so `within(container)` queries are safe
 * and synchronous — no `findByRole` needed.
 *
 * The harness uses the uncontrolled `defaultValue` mode so that the SDK's
 * own internal state drives selection, removing the controlled/reactive gap that
 * exists in JSDOM. Tests assert the resulting accessible state (aria-selected,
 * aria-controls, data-selected) rather than an external model value.
 *
 * The SDK's tab opens on a click, so fireEvent.click is used.
 */

interface FolderTabsHarness extends RenderResult {
    /** The tablist element. */
    tablist(): HTMLElement;
    /** Get a tab trigger by its accessible name. */
    tab(name: string): HTMLElement;
    /** Get the currently selected tab's accessible name (or null). */
    selectedTabName(): string | null;
    /** Activate a tab trigger by its accessible name. */
    clickTab(name: string): Promise<void>;
    /** Get the active tabpanel element (`data-selected`). */
    activePanel(): HTMLElement | null;
}

/**
 * Builds the shared tree of tab triggers and panels.
 * @param historyCount   when non-null, renders a count Badge on the History trigger
 */
function buildTree(initial: string, historyCount: number | null, extraProps: Record<string, unknown> = {}) {
    return h(
        FolderTabs,
        { defaultValue: initial, ...extraProps },
        {
            default: () => [
                h(FolderTabsList, {}, () => [
                    h(FolderTabsTrigger, { value: 'details' }, () => 'Details'),
                    h(
                        FolderTabsTrigger,
                        {
                            value: 'history',
                            ...(historyCount != null ? { count: historyCount } : {}),
                        },
                        () => 'History',
                    ),
                    h(FolderTabsTrigger, { value: 'invoices' }, () => 'Invoices'),
                ]),
                h(FolderTabsContent, { value: 'details' }, () => 'Details panel content'),
                h(FolderTabsContent, { value: 'history' }, () => 'History panel content'),
                h(FolderTabsContent, { value: 'invoices' }, () => 'Invoices panel content'),
            ],
        },
    );
}

/**
 * @param initial        initial tab value (default: 'details')
 * @param historyCount   when non-null, renders a count Badge on the History trigger
 */
export function renderFolderTabs(
    initial = 'details',
    historyCount: number | null = null,
    extraProps: Record<string, unknown> = {},
): FolderTabsHarness {
    const utils = render({ render: () => buildTree(initial, historyCount, extraProps) });

    const view = within(utils.container as HTMLElement);

    const tablist = () => view.getByRole('tablist');
    const tab = (name: string) => view.getByRole('tab', { name });

    return {
        ...utils,
        tablist,
        tab,
        selectedTabName: () => {
            const selected = view.getAllByRole('tab').find(t => t.getAttribute('aria-selected') === 'true');
            return selected?.textContent?.trim() ?? null;
        },
        // The UI SDK's tab opens on a click, as a person's mouse makes one.
        clickTab: (name: string) => fireEvent.click(tab(name)),
        activePanel: () => {
            // The UI SDK marks the panel that shows with `data-selected`.
            const panels = view.getAllByRole('tabpanel', { hidden: true });
            return panels.find(p => p.hasAttribute('data-selected')) ?? null;
        },
    };
}

/**
 * Renders FolderTabs with `:panel="false"` on all content panels.
 * Used to verify that line-tab mode still mounts and shows panel content.
 */
export function renderFolderTabsNoPanels(initial = 'details'): FolderTabsHarness {
    const tree = h(
        FolderTabs,
        { defaultValue: initial },
        {
            default: () => [
                h(FolderTabsList, {}, () => [
                    h(FolderTabsTrigger, { value: 'details' }, () => 'Details'),
                    h(FolderTabsTrigger, { value: 'history' }, () => 'History'),
                ]),
                h(FolderTabsContent, { value: 'details', panel: false }, () => 'Details no-panel'),
                h(FolderTabsContent, { value: 'history', panel: false }, () => 'History no-panel'),
            ],
        },
    );

    const utils = render({ render: () => tree });
    const view = within(utils.container as HTMLElement);
    const tablist = () => view.getByRole('tablist');
    const tab = (name: string) => view.getByRole('tab', { name });

    return {
        ...utils,
        tablist,
        tab,
        selectedTabName: () => {
            const selected = view.getAllByRole('tab').find(t => t.getAttribute('aria-selected') === 'true');
            return selected?.textContent?.trim() ?? null;
        },
        clickTab: (name: string) => fireEvent.click(tab(name)),
        activePanel: () => {
            const panels = view.getAllByRole('tabpanel', { hidden: true });
            return panels.find(p => p.hasAttribute('data-selected')) ?? null;
        },
    };
}
