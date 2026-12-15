import { render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { ContextMenu } from './index';
import { MenuItem } from '@/stock-components/primitives/Menu';
import type { MenuItemDescriptor } from '@/stock-components/primitives/Menu';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the ContextMenu primitive (page-object analogue).
 *
 * ContextMenu has NO `open`/`defaultOpen` prop (R2.5) — there is no way to
 * force it open like DropdownMenu's stories/tests do. The only way to open it
 * is the real mechanism: dispatch a synthetic `contextmenu` MouseEvent on the
 * trigger, the same pattern verified in ADR 002's spike (R5.2) and reused by
 * port.mjs's story guardrail:
 *   new MouseEvent('contextmenu', { bubbles: true, cancelable: true,
 *     clientX, clientY, button: 2 })
 *
 * ContextMenu wraps reka-ui's ContextMenuRoot, which TELEPORTS its content
 * panel to document.body. So queries for the OPEN panel go through `screen`
 * (document-scoped), and are *awaited* via `findByRole('menu')`.
 */
interface ContextMenuHarness extends RenderResult {
    /** The trigger element (whatever was passed as trigger content). */
    getTrigger(): HTMLElement;
    /** Right-clicks the trigger at a fixed point, matching the ADR spike's coordinates. */
    openViaRightClick(): Promise<void>;
    /** The open menu panel — awaited (reka portals content). */
    findMenu(): Promise<HTMLElement>;
    /** Synchronous check for the CLOSED state (nothing to wait for). */
    isClosed(): boolean;
    /** All visible menu items once open. */
    findAllItems(): Promise<HTMLElement[]>;
}

const DEFAULT_ITEMS: MenuItemDescriptor[] = [
    { label: 'Edit', onSelect: () => {} },
    { label: 'Delete', intent: 'destructive', onSelect: () => {} },
];

/**
 * Renders a ContextMenu via #trigger + composed MenuItem content — the only
 * API ContextMenu has (no flat-list `:items` shortcut; see ContextMenu.vue's
 * docblock for why). This is the shape every real caller uses.
 */
export function renderContextMenu(items: MenuItemDescriptor[] = DEFAULT_ITEMS): ContextMenuHarness {
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        ContextMenu,
                        { componentEnvironment: createComponentEnvironment() },
                        {
                            trigger: () => h('div', { 'data-testid': 'ctx-trigger' }, 'Right click me'),
                            default: () =>
                                items.map((item, i) =>
                                    h(
                                        MenuItem,
                                        {
                                            key: i,
                                            intent: item.intent ?? 'default',
                                            disabled: item.disabled ?? false,
                                            onSelect: item.onSelect,
                                        },
                                        { default: () => item.label },
                                    ),
                                ),
                        },
                    );
            },
        }),
    );

    const getTrigger = () => utils.getByTestId('ctx-trigger');

    return {
        ...utils,
        getTrigger,
        openViaRightClick: async () => {
            getTrigger().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 90, button: 2 }));
            await screen.findByRole('menu');
        },
        findMenu: () => screen.findByRole('menu'),
        isClosed: () => screen.queryByRole('menu') === null,
        findAllItems: async () => {
            await screen.findByRole('menu');
            return screen.getAllByRole('menuitem');
        },
    };
}

/** Renders a ContextMenu via the #trigger slot + composed MenuItem/MenuSeparator content (Levels 3-5). */
export function renderContextMenuComposed(): ContextMenuHarness {
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        ContextMenu,
                        { componentEnvironment: createComponentEnvironment() },
                        {
                            trigger: () => h('div', { 'data-testid': 'ctx-trigger' }, 'Right click me'),
                            default: () => [
                                h(MenuItem, { onSelect: () => {} }, { default: () => 'View history' }),
                                h(MenuItem, { intent: 'destructive', onSelect: () => {} }, { default: () => 'Delete' }),
                            ],
                        },
                    );
            },
        }),
    );

    const getTrigger = () => utils.getByTestId('ctx-trigger');

    return {
        ...utils,
        getTrigger,
        openViaRightClick: async () => {
            getTrigger().dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 90, button: 2 }));
            await screen.findByRole('menu');
        },
        findMenu: () => screen.findByRole('menu'),
        isClosed: () => screen.queryByRole('menu') === null,
        findAllItems: async () => {
            await screen.findByRole('menu');
            return screen.getAllByRole('menuitem');
        },
    };
}

/** Renders a ContextMenu wrapping a real `<tr>` inside a `<table>`/`<tbody>`, to prove R4.1 (no wrapper element injected). */
export function renderContextMenuAroundTableRow(): RenderResult & { getRow(): HTMLElement } {
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h('table', {}, [
                        h('tbody', {}, [
                            h(
                                ContextMenu,
                                { componentEnvironment: createComponentEnvironment() },
                                {
                                    trigger: () => h('tr', { 'data-testid': 'ctx-row' }, [h('td', {}, 'Row content')]),
                                    default: () =>
                                        DEFAULT_ITEMS.map((item, i) =>
                                            h(
                                                MenuItem,
                                                {
                                                    key: i,
                                                    intent: item.intent ?? 'default',
                                                    disabled: item.disabled ?? false,
                                                    onSelect: item.onSelect,
                                                },
                                                { default: () => item.label },
                                            ),
                                        ),
                                },
                            ),
                        ]),
                    ]);
            },
        }),
    );

    return { ...utils, getRow: () => utils.getByTestId('ctx-row') };
}
