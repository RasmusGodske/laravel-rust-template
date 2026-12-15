import { describe, expect, it, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/vue';
import { renderDropdownMenu, renderActionMenu, renderSubmenu, renderGroupAndLabel } from './DropdownMenu.harness';

describe('DropdownMenu', () => {
    it('renders nothing when closed', () => {
        expect(renderDropdownMenu(false).isClosed()).toBe(true);
    });

    it('renders the trigger button', () => {
        const dm = renderDropdownMenu(false);
        expect(dm.getTrigger()).toBeTruthy();
    });

    it('opens the menu when the trigger is clicked', async () => {
        const dm = renderDropdownMenu(false);
        await fireEvent.click(dm.getTrigger());
        const menu = await dm.findMenu();
        expect(menu).toBeTruthy();
    });

    it('renders a menu with role="menu" when open', async () => {
        const dm = renderDropdownMenu(true);
        const menu = await dm.findMenu();
        expect(menu.getAttribute('role')).toBe('menu');
    });

    it('renders items as menuitems when open', async () => {
        const dm = renderDropdownMenu(true, ['Edit', 'Delete']);
        const items = await dm.findAllItems();
        expect(items).toHaveLength(2);
        expect(items[0].textContent?.trim()).toBe('Edit');
        expect(items[1].textContent?.trim()).toBe('Delete');
    });

    it('renders the menu when open=true is set', async () => {
        // Verify open prop controls visibility (reka-ui controlled mode).
        // Menu is teleported so we must await it even when initialOpen=true.
        const dm = renderDropdownMenu(true, ['Edit']);
        const menu = await dm.findMenu();
        expect(menu).toBeTruthy();
    });
});

describe('ActionMenu', () => {
    it('renders nothing when closed', () => {
        expect(renderActionMenu(false).isClosed()).toBe(true);
    });

    it('renders a kebab trigger button with the provided label', () => {
        const am = renderActionMenu(false);
        expect(am.getTrigger()).toBeTruthy();
        expect(am.getTrigger().getAttribute('aria-label')).toBe('Row actions');
    });

    it('opens the menu when the trigger is clicked', async () => {
        const am = renderActionMenu(false);
        await fireEvent.click(am.getTrigger());
        const menu = await am.findMenu();
        expect(menu).toBeTruthy();
    });

    it('renders menu items with correct labels when open', async () => {
        const am = renderActionMenu(true, [
            { label: 'Edit', onSelect: () => {} },
            { label: 'Delete', intent: 'destructive', onSelect: () => {} },
        ]);
        const items = await am.findAllItems();
        expect(items).toHaveLength(2);
        expect(items[0].textContent?.trim()).toBe('Edit');
        expect(items[1].textContent?.trim()).toBe('Delete');
    });

    it('calls onSelect when an item is selected', async () => {
        const onEdit = vi.fn();
        const am = renderActionMenu(true, [{ label: 'Edit', onSelect: onEdit }]);
        const items = await am.findAllItems();
        await fireEvent.click(items[0]);
        expect(onEdit).toHaveBeenCalledOnce();
    });

    it('renders with aria-label on the trigger', () => {
        renderActionMenu(false);
        const trigger = screen.getByRole('button', { name: 'Row actions' });
        expect(trigger).toBeTruthy();
    });
});

describe('MenuSub (under DropdownMenu)', () => {
    it('renders the root menu panel when open=true', async () => {
        const sm = renderSubmenu();
        const menu = await sm.findMenu();
        expect(menu.getAttribute('role')).toBe('menu');
    });

    it('renders the sub-trigger as a menuitem', async () => {
        const sm = renderSubmenu();
        const subTrigger = await sm.findSubTrigger('More options');
        expect(subTrigger.getAttribute('role')).toBe('menuitem');
    });

    it('renders sub-content items when the submenu is open', async () => {
        const sm = renderSubmenu();
        // Both root and sub are forced open; all menuitems should be present.
        const items = await sm.findAllItems();
        // items: Edit, More options (sub-trigger), Duplicate, Archive
        const labels = items.map(el => el.textContent?.trim());
        expect(labels).toContain('Duplicate');
        expect(labels).toContain('Archive');
    });
});

describe('MenuGroup + MenuLabel (under DropdownMenu)', () => {
    it('renders a menu panel with role="menu" when open=true', async () => {
        const g = renderGroupAndLabel();
        const menu = await g.findMenu();
        expect(menu.getAttribute('role')).toBe('menu');
    });

    it('renders group labels as non-interactive text', async () => {
        const g = renderGroupAndLabel();
        const accountLabel = await g.findGroupLabel('Account');
        expect(accountLabel).toBeTruthy();
        // Labels are not interactive — they carry no role that a user can tab to.
        expect(accountLabel.getAttribute('role')).toBeNull();
    });

    it('renders all items from both groups', async () => {
        const g = renderGroupAndLabel();
        const items = await g.findAllItems();
        const labels = items.map(el => el.textContent?.trim());
        expect(labels).toContain('Profile');
        expect(labels).toContain('Settings');
        expect(labels).toContain('Export');
        expect(labels).toContain('Delete');
    });
});
