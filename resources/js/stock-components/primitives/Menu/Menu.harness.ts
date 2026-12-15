import { render, screen, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { DropdownMenu } from '@/stock-components/primitives/DropdownMenu';
import { ContextMenu } from '@/stock-components/primitives/ContextMenu';
import { MenuItem, MenuSeparator } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test roots for the Menu vocabulary: the real DropdownMenu (forced open) and ContextMenu (opened by a synthetic
 * right-click), so the items are exercised with the UI SDK's real behaviour (keyboard, open/close, highlight).
 */
interface MenuItemHarness extends RenderResult {
    /** The trigger element — a button for Dropdown, a plain div for ContextMenu. */
    getTrigger(): HTMLElement;
    /** The open menu panel — awaited (reka portals content). */
    findMenu(): Promise<HTMLElement>;
    /** A specific menuitem by accessible name. */
    findItem(name: string | RegExp): Promise<HTMLElement>;
}

/** Mounts a single MenuItem inside a REAL, forced-open DropdownMenuRoot. */
export function renderMenuItemUnderDropdown(itemProps: Record<string, unknown> = {}, label = 'Delete'): MenuItemHarness {
    const viewport = document.body.appendChild(document.createElement('div'));
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        DropdownMenu,
                        { componentEnvironment: createComponentEnvironment({ viewport }), open: true },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open menu'),
                            default: () => h(MenuItem, itemProps, () => label),
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        getTrigger: () => within(utils.container as HTMLElement).getByRole('button', { name: 'Open menu' }),
        findMenu: () => within(viewport).findByRole('menu'),
        findItem: name => within(viewport).findByRole('menuitem', { name }),
    };
}

/**
 * Mounts a single MenuItem inside a REAL ContextMenuRoot, opened via the same
 * synthetic `contextmenu` MouseEvent pattern verified in ADR 002's spike
 * (R5.2): `{bubbles:true, cancelable:true, clientX, clientY, button:2}`.
 */
export async function renderMenuItemUnderContextMenu(itemProps: Record<string, unknown> = {}, label = 'Delete'): Promise<MenuItemHarness> {
    const viewport = document.body.appendChild(document.createElement('div'));
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        ContextMenu,
                        { componentEnvironment: createComponentEnvironment({ viewport }) },
                        {
                            trigger: () => h('div', { 'data-testid': 'ctx-area' }, 'Right click me'),
                            default: () => h(MenuItem, itemProps, () => label),
                        },
                    );
            },
        }),
    );

    const area = utils.getByTestId('ctx-area');
    area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 20, button: 2 }));
    await within(viewport).findByRole('menu');

    return {
        ...utils,
        getTrigger: () => area,
        findMenu: () => within(viewport).findByRole('menu'),
        findItem: name => within(viewport).findByRole('menuitem', { name }),
    };
}

/** Mounts a MenuItem + MenuSeparator pair inside a forced-open DropdownMenuRoot, to test MenuSeparator in context. */
export function renderItemAndSeparatorUnderDropdown(): RenderResult & {
    findMenu(): Promise<HTMLElement>;
    findAllItems(): Promise<HTMLElement[]>;
} {
    const viewport = document.body.appendChild(document.createElement('div'));
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        DropdownMenu,
                        { componentEnvironment: createComponentEnvironment({ viewport }), open: true },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open menu'),
                            default: () => [
                                h(MenuItem, null, () => 'Edit'),
                                h(MenuSeparator),
                                h(MenuItem, { intent: 'destructive' }, () => 'Delete'),
                            ],
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        findMenu: () => within(viewport).findByRole('menu'),
        findAllItems: async () => {
            await within(viewport).findByRole('menu');
            return screen.getAllByRole('menuitem');
        },
    };
}
