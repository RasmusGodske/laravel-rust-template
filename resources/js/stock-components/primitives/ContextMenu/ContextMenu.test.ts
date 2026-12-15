import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { ContextMenu } from './index';
import { MenuItem } from '@/stock-components/primitives/Menu';
import { renderContextMenu, renderContextMenuComposed, renderContextMenuAroundTableRow } from './ContextMenu.harness';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

describe('ContextMenu — opens via right-click, not by default', () => {
    it('renders nothing when mounted (closed by default)', () => {
        expect(renderContextMenu().isClosed()).toBe(true);
    });

    it('opens on a synthetic contextmenu event at the trigger', async () => {
        const cm = renderContextMenu();
        await cm.openViaRightClick();
        const menu = await cm.findMenu();
        expect(menu.getAttribute('role')).toBe('menu');
    });

    it('renders items as menuitems once open', async () => {
        const cm = renderContextMenu();
        await cm.openViaRightClick();
        const items = await cm.findAllItems();
        expect(items).toHaveLength(2);
        expect(items[0].textContent?.trim()).toBe('Edit');
        expect(items[1].textContent?.trim()).toBe('Delete');
    });
});

describe('ContextMenu — keyboard behavior (reka-provided, must not be broken)', () => {
    it('Escape closes the open menu', async () => {
        const cm = renderContextMenu();
        await cm.openViaRightClick();
        const menu = await cm.findMenu();
        // Escape goes to the focused element, as a person's key press does, and closing flows through a
        // reactive state update — await the panel's removal rather than asserting synchronously.
        menu.focus();
        await fireEvent.keyDown(menu, { key: 'Escape' });
        await waitFor(() => expect(cm.isClosed()).toBe(true));
    });

    it('ArrowDown moves focus from the panel to the first item, then the next', async () => {
        const cm = renderContextMenu();
        await cm.openViaRightClick();
        const menu = await cm.findMenu();
        const items = await cm.findAllItems();
        // reka focuses the CONTENT panel itself on open, not an item —
        // roving focus only lands on an item once arrow-key navigation moves
        // it there.
        expect(document.activeElement).toBe(menu);
        await fireEvent.keyDown(menu, { key: 'ArrowDown' });
        await waitFor(() => expect(document.activeElement).toBe(items[0]));
        await fireEvent.keyDown(items[0], { key: 'ArrowDown' });
        await waitFor(() => expect(document.activeElement).toBe(items[1]));
    });
});

describe('ContextMenu — @select and disabled', () => {
    it('emits @select on click', async () => {
        const onSelect = vi.fn();
        const cm = renderContextMenu([{ label: 'Delete', onSelect }]);
        await cm.openViaRightClick();
        const [item] = await cm.findAllItems();
        await fireEvent.click(item);
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('emits @select on Enter', async () => {
        const onSelect = vi.fn();
        const cm = renderContextMenu([{ label: 'Delete', onSelect }]);
        await cm.openViaRightClick();
        const [item] = await cm.findAllItems();
        item.focus();
        await fireEvent.keyDown(item, { key: 'Enter' });
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('disabled items are inert — no @select on click', async () => {
        const onSelect = vi.fn();
        const cm = renderContextMenu([{ label: 'Delete', onSelect, disabled: true }]);
        await cm.openViaRightClick();
        const [item] = await cm.findAllItems();
        expect(item.getAttribute('aria-disabled')).toBe('true');
        await fireEvent.click(item);
        expect(onSelect).not.toHaveBeenCalled();
    });
});

describe('ContextMenu — Levels 3-5 (#trigger slot + composed Menu* content)', () => {
    it('opens and renders hand-composed MenuItems', async () => {
        const cm = renderContextMenuComposed();
        await cm.openViaRightClick();
        const items = await cm.findAllItems();
        expect(items.map(el => el.textContent?.trim())).toEqual(['View history', 'Delete']);
    });
});

describe('ContextMenu — R4.1: asChild trigger wraps a <tr> without injecting a wrapper element', () => {
    it('the rendered row is a real <tr>, with no wrapper element between it and its <tbody> parent', () => {
        const utils = renderContextMenuAroundTableRow();
        const row = utils.getRow();
        expect(row.tagName).toBe('TR');
        // asChild merges the trigger's behavior onto the <tr> itself — its
        // direct parent must be the real <tbody>, not a <div>/<span> the
        // canonical introduced. A wrapper here would be invalid table markup.
        expect(row.parentElement?.tagName).toBe('TBODY');
    });

    it('right-clicking the <tr> itself opens the menu', async () => {
        const utils = renderContextMenuAroundTableRow();
        const row = utils.getRow();
        row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 90, button: 2 }));
        const menu = await screen.findByRole('menu');
        expect(menu).toBeTruthy();
    });
});

describe('ContextMenu — @update:open is a read-out only', () => {
    it('emits update:open(true) when opened and update:open(false) when closed', async () => {
        const onUpdateOpen = vi.fn();
        const utils = render(
            defineComponent({
                setup() {
                    return () =>
                        h(
                            ContextMenu,
                            { componentEnvironment: createComponentEnvironment(), 'onUpdate:open': onUpdateOpen },
                            {
                                trigger: () => h('div', { 'data-testid': 'trigger' }, 'Right click me'),
                                default: () => h(MenuItem, { onSelect: () => {} }, { default: () => 'Delete' }),
                            },
                        );
                },
            }),
        );

        const trigger = utils.getByTestId('trigger');
        trigger.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 90, button: 2 }));
        await screen.findByRole('menu');
        expect(onUpdateOpen).toHaveBeenCalledWith(true);

        await fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
        expect(onUpdateOpen).toHaveBeenCalledWith(false);
    });
});
