import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { SidebarProvider } from '@/stock-components/ui/sidebar';
import { NavItem } from '@/stock-components/primitives/NavItem';
import { NavGroup } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the NavGroup pattern (the component-test analogue of a Pest
 * page object). It mounts a NavGroup wrapping real NavItems in the default slot —
 * exercising the actual composition, not a stand-in — inside a `SidebarProvider`
 * (NavGroup/NavItem read `useSidebar`, which throws without one).
 *
 * Tests talk to THIS and query role/label-first, so a restyle is a no-op.
 */

interface NavGroupProps {
    label?: string;
    collapsible?: boolean;
    open?: boolean;
}

interface NavGroupHarness extends RenderResult {
    /** The group label text, or null when the group is unlabelled. */
    label(): string | null;
    /** The nav rows currently rendered in the group (by link role). */
    rows(): HTMLElement[];
    /** Whether a row with the given label is currently visible. */
    hasRow(label: string): boolean;
}

const DEFAULT_ITEMS = [
    { label: 'Invoices', href: '/invoices' },
    { label: 'Receipts', href: '/receipts' },
];

/**
 * Mount a NavGroup wrapping the given items (defaults to two rows). `label`,
 * `collapsible`, and `open` are forwarded to NavGroup.
 */
export function renderNavGroup(props: NavGroupProps = {}, items: { label: string; href: string }[] = DEFAULT_ITEMS): NavGroupHarness {
    const utils = render(
        defineComponent({
            setup: () => () =>
                h(SidebarProvider, null, {
                    default: () =>
                        h(
                            NavGroup,
                            { label: 'Compensation', ...props },
                            {
                                default: () =>
                                    items.map(it =>
                                        h(
                                            NavItem,
                                            { componentEnvironment: createComponentEnvironment(), href: it.href, key: it.href },
                                            { default: () => it.label },
                                        ),
                                    ),
                            },
                        ),
                }),
        }),
    );

    const view = within(utils.container as HTMLElement);

    return {
        ...utils,
        label: () => utils.container.querySelector('[data-sidebar="group-label"]')?.textContent?.trim() ?? null,
        rows: () => view.queryAllByRole('link') as HTMLElement[],
        hasRow: (label: string) => view.queryAllByRole('link').some(el => el.textContent?.includes(label)),
    };
}
