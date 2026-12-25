import { render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { DropdownMenu, ActionMenu } from './index';
import { MenuItem, MenuSeparator, MenuGroup, MenuLabel, MenuSub, MenuSubTrigger, MenuSubContent } from '@/stock-components/primitives/Menu';
import type { MenuItemDescriptor } from '@/stock-components/primitives/Menu';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the DropdownMenu primitive (page-object analogue).
 *
 * DropdownMenu wraps reka-ui's DropdownMenuRoot, which TELEPORTS its content
 * panel to document.body and mounts it a tick after trigger interaction. So:
 *   - Queries for the OPEN panel go through `screen` (document-scoped), not
 *     `within(utils.container)`.
 *   - The open panel is *awaited* via `findByRole('menu')`.
 *   - The CLOSED case is synchronous: `queryByRole('menu') === null`.
 *
 * Scope: open/closed state, accessible menu role, menuitem roles, v-model:open
 * round-trip, item selection, and separator presence are covered.
 */
interface DropdownMenuHarness extends RenderResult {
    /** The trigger button — click to open the menu. */
    getTrigger(): HTMLElement;
    /** The open menu panel — awaited (reka portals content a tick after mount). */
    findMenu(): Promise<HTMLElement>;
    /** Synchronous check for the CLOSED state (nothing to wait for). */
    isClosed(): boolean;
    /** All visible menu items once open. */
    findAllItems(): Promise<HTMLElement[]>;
}

/**
 * Renders a DropdownMenu with a visible trigger button and a list of text items.
 *
 * @param initialOpen  whether the menu starts open (default false)
 * @param items        item labels to render as MenuItems
 * @param extra        extra props forwarded to DropdownMenu (e.g. `{ align: 'end' }`)
 */
export function renderDropdownMenu(
    initialOpen = false,
    items: string[] = ['Edit', 'Delete'],
    extra: Record<string, unknown> = {},
): DropdownMenuHarness {
    const openState = ref(initialOpen);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        DropdownMenu,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            open: openState.value,
                            'onUpdate:open': (v?: boolean) => {
                                openState.value = v ?? false;
                            },
                            ...extra,
                        },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open menu'),
                            default: () => items.map((label, i) => h(MenuItem, { key: i }, { default: () => label })),
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        getTrigger: () => screen.getByRole('button', { name: 'Open menu' }),
        findMenu: () => screen.findByRole('menu'),
        isClosed: () => screen.queryByRole('menu') === null,
        findAllItems: async () => {
            await screen.findByRole('menu');
            return screen.getAllByRole('menuitem');
        },
    };
}

interface SubmenuHarness extends RenderResult {
    /** The root trigger button. */
    getTrigger(): HTMLElement;
    /** The root open menu panel. */
    findMenu(): Promise<HTMLElement>;
    /** The sub-trigger item (opens the submenu). */
    findSubTrigger(name: string): Promise<HTMLElement>;
    /** All visible menuitems in the document (includes sub-menu items). */
    findAllItems(): Promise<HTMLElement[]>;
}

/**
 * Renders a DropdownMenu with a nested MenuSub, forced open at both levels.
 */
export function renderSubmenu(): SubmenuHarness {
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        DropdownMenu,
                        { componentEnvironment: createComponentEnvironment(), open: true },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open menu'),
                            default: () => [
                                h(MenuItem, null, { default: () => 'Edit' }),
                                h(MenuSeparator),
                                h(
                                    MenuSub,
                                    { open: true },
                                    {
                                        default: () => [
                                            h(MenuSubTrigger, null, {
                                                default: () => 'More options',
                                            }),
                                            h(MenuSubContent, null, {
                                                default: () => [
                                                    h(MenuItem, null, {
                                                        default: () => 'Duplicate',
                                                    }),
                                                    h(MenuItem, null, {
                                                        default: () => 'Archive',
                                                    }),
                                                ],
                                            }),
                                        ],
                                    },
                                ),
                            ],
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        getTrigger: () => screen.getByRole('button', { name: 'Open menu' }),
        // When a submenu is open there are multiple `role="menu"` panels —
        // use findAllByRole and return the first (the root panel).
        findMenu: async () => {
            const menus = await screen.findAllByRole('menu');
            return menus[0];
        },
        findSubTrigger: (name: string) => screen.findByRole('menuitem', { name: new RegExp(name, 'i') }),
        findAllItems: async () => {
            await screen.findAllByRole('menu');
            return screen.getAllByRole('menuitem');
        },
    };
}

interface GroupHarness extends RenderResult {
    /** The root trigger button. */
    getTrigger(): HTMLElement;
    /** The root open menu panel. */
    findMenu(): Promise<HTMLElement>;
    /** Find a group by its label text. */
    findGroupLabel(text: string): Promise<HTMLElement>;
    /** All visible menuitems. */
    findAllItems(): Promise<HTMLElement[]>;
}

/**
 * Renders a DropdownMenu with two MenuGroups each containing a
 * MenuLabel and two MenuItems, forced open.
 */
export function renderGroupAndLabel(): GroupHarness {
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        DropdownMenu,
                        { componentEnvironment: createComponentEnvironment(), open: true },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open menu'),
                            default: () => [
                                h(MenuGroup, null, {
                                    default: () => [
                                        h(MenuLabel, null, { default: () => 'Account' }),
                                        h(MenuItem, null, { default: () => 'Profile' }),
                                        h(MenuItem, null, { default: () => 'Settings' }),
                                    ],
                                }),
                                h(MenuSeparator),
                                h(MenuGroup, null, {
                                    default: () => [
                                        h(MenuLabel, null, { default: () => 'Actions' }),
                                        h(MenuItem, null, { default: () => 'Export' }),
                                        h(MenuItem, null, { default: () => 'Delete' }),
                                    ],
                                }),
                            ],
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        getTrigger: () => screen.getByRole('button', { name: 'Open menu' }),
        findMenu: () => screen.findByRole('menu'),
        // MenuLabel wraps reka's own Label directly (no ui/ vendored wrapper, so
        // no data-slot attribute to key off) — the label carries no role
        // (non-interactive, see DropdownMenu.test.ts), so text is the only
        // query left; both group labels in this composition are unique strings.
        findGroupLabel: (text: string) => screen.findByText(text),
        findAllItems: async () => {
            await screen.findByRole('menu');
            return screen.getAllByRole('menuitem');
        },
    };
}

/**
 * Renders an ActionMenu with a standard kebab trigger and an items list.
 *
 * @param initialOpen  whether the menu starts open (default false)
 * @param items        MenuItemDescriptor descriptors
 */
export function renderActionMenu(
    initialOpen = false,
    items: MenuItemDescriptor[] = [
        { label: 'Edit', onSelect: () => {} },
        { label: 'Delete', intent: 'destructive', onSelect: () => {} },
    ],
): DropdownMenuHarness {
    const openState = ref(initialOpen);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(ActionMenu, {
                        uxDecision: 'row-actions-display.several',
                        componentEnvironment: createComponentEnvironment(),
                        open: openState.value,
                        'onUpdate:open': (v?: boolean) => {
                            openState.value = v ?? false;
                        },
                        label: 'Row actions',
                        items,
                    });
            },
        }),
    );

    return {
        ...utils,
        getTrigger: () => screen.getByRole('button', { name: 'Row actions' }),
        findMenu: () => screen.findByRole('menu'),
        isClosed: () => screen.queryByRole('menu') === null,
        findAllItems: async () => {
            await screen.findByRole('menu');
            return screen.getAllByRole('menuitem');
        },
    };
}
