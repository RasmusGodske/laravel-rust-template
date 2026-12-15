import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { SidebarProvider } from '@/stock-components/ui/sidebar';
import { NavItem } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the NavItem primitive (the component-test analogue of a Pest
 * page object). Tests talk to THIS, never to the DOM, and query role/label-first
 * so a restyle can't turn a test red.
 *
 * NavItem wraps shadcn's `SidebarMenuButton`, which reads `useSidebar()` and
 * THROWS without a provider — so the harness always mounts NavItem inside a
 * `SidebarProvider`, exactly as the real sidebar does. No link is injected, so the
 * row degrades to a plain `<a>` (the standalone fallback), which is what we assert.
 */

interface NavItemProps {
    href?: string;
    active?: boolean;
    tooltip?: string;
}

interface NavItemHarness extends RenderResult {
    /** The row's link, resolved by accessible role. */
    link(): HTMLAnchorElement;
    /** The visible label text on the row. */
    label(): string;
    /** The link's href attribute. */
    href(): string | null;
    /** Whether the row is marked active (the stable `data-active` contract attr). */
    isActive(): boolean;
}

const DEFAULT_HREF = '/dashboard';
const DEFAULT_LABEL = 'Dashboard';

/**
 * Mount a single NavItem (inside a SidebarProvider) with the given props and a
 * label in the default slot. The default slot label defaults to "Dashboard".
 */
export function renderNavItem(props: NavItemProps = {}, label = DEFAULT_LABEL): NavItemHarness {
    const utils = render(
        defineComponent({
            setup: () => () =>
                h(SidebarProvider, null, {
                    default: () =>
                        h(NavItem, { componentEnvironment: createComponentEnvironment(), href: DEFAULT_HREF, ...props }, { default: () => label }),
                }),
        }),
    );

    const view = within(utils.container as HTMLElement);
    const link = () => view.getByRole('link') as HTMLAnchorElement;

    return {
        ...utils,
        link,
        label: () => link().textContent?.trim() ?? '',
        href: () => link().getAttribute('href'),
        // data-active is a stable contract attribute set by SidebarMenuButton from
        // `isActive` — not a class — so querying it does not couple to styling.
        isActive: () => link().getAttribute('data-active') === 'true',
    };
}
