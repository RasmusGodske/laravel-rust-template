import { describe, expect, it } from 'vitest';
import { within } from '@testing-library/vue';
import { renderFolderTabs, renderFolderTabsNoPanels } from './FolderTabs.harness';

describe('FolderTabs', () => {
    it('renders a tablist with one tab per trigger', () => {
        const f = renderFolderTabs();
        expect(f.tablist()).toBeTruthy();
        expect(f.tab('Details')).toBeTruthy();
        expect(f.tab('History')).toBeTruthy();
        expect(f.tab('Invoices')).toBeTruthy();
    });

    it('reflects the initial value — the correct tab starts selected', () => {
        const f = renderFolderTabs('history');
        expect(f.selectedTabName()).toBe('History');
    });

    it('details tab is selected by default', () => {
        const f = renderFolderTabs();
        expect(f.selectedTabName()).toBe('Details');
    });

    it('clicking a trigger selects that tab (aria-selected)', async () => {
        const f = renderFolderTabs('details');
        expect(f.selectedTabName()).toBe('Details');
        await f.clickTab('History');
        expect(f.selectedTabName()).toBe('History');
    });

    it('the correct panel is active for the selected tab', async () => {
        const f = renderFolderTabs('details');

        // Details panel should be active initially
        const initialPanel = f.activePanel();
        expect(initialPanel).not.toBeNull();
        // The active panel's aria-labelledby should point at the Details trigger
        expect(initialPanel!.getAttribute('aria-labelledby')).toContain('details');

        // Switch to History — the History panel becomes active
        await f.clickTab('History');
        const historyPanel = f.activePanel();
        expect(historyPanel).not.toBeNull();
        expect(historyPanel!.getAttribute('aria-labelledby')).toContain('history');
    });

    it('renders a count Badge on the History trigger when count prop is set', () => {
        const f = renderFolderTabs('details', 6);
        const historyTab = f.tab('History');
        // The count badge text should appear within the trigger element
        expect(historyTab.textContent).toContain('6');
    });

    it('does NOT render a count Badge when count is null', () => {
        const f = renderFolderTabs('details', null);
        const historyTab = f.tab('History');
        // Only the label — no badge number
        expect(historyTab.textContent?.trim()).toBe('History');
    });

    it('switches to Invoices tab on click', async () => {
        const f = renderFolderTabs('details');
        await f.clickTab('Invoices');
        expect(f.selectedTabName()).toBe('Invoices');
        const panel = f.activePanel();
        expect(panel).not.toBeNull();
        // The active panel's aria-labelledby points at the Invoices trigger
        expect(panel!.getAttribute('aria-labelledby')).toContain('invoices');
    });

    it('tabs are accessible as role="tab" within a role="tablist"', () => {
        const f = renderFolderTabs();
        const tablist = f.tablist();
        const tabs = within(tablist).getAllByRole('tab');
        expect(tabs).toHaveLength(3);
    });

    it('active panel has the data-slot="tabs-panel" attribute (panel surface rendered by default)', () => {
        const f = renderFolderTabs('details');
        const panel = f.activePanel();
        expect(panel).not.toBeNull();
        expect(panel!.getAttribute('data-slot')).toBe('tabs-panel');
    });

    it(':panel="false" still renders the panel element and its content is accessible', async () => {
        const f = renderFolderTabsNoPanels('details');
        const panel = f.activePanel();
        expect(panel).not.toBeNull();
        // The tabpanel role is still present — content is reachable
        expect(panel!.getAttribute('role')).toBe('tabpanel');
        expect(panel!.hasAttribute('data-selected')).toBe(true);
    });
});
