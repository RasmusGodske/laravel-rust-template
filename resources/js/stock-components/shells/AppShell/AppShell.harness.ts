import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import type { PropType } from 'vue';
import { AppShell, type Breadcrumb } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the AppShell frame (the component-test analogue of a Pest page
 * object). Mounts AppShell with real slot content and queries role/label-first,
 * so a restyle of the chrome can't turn a test red. AppShell composes the shadcn
 * SidebarProvider itself, so no extra provider wrapper is needed.
 */

interface AppShellProps {
    title?: string;
    breadcrumbs?: Breadcrumb[];
    titleInBar?: boolean;
    fillHeight?: boolean;
    fullWidth?: boolean;
    edgeToEdgeOnPhone?: boolean;
}

interface AppShellHarness extends RenderResult {
    /** The current-page breadcrumb text (the title when no trail is supplied). */
    currentCrumb(): string;
    /** All breadcrumb labels in order (links + current). */
    crumbLabels(): string[];
    /** The page content region (the <main id="content">). */
    content(): HTMLElement;
    /** The sidebar toggle control. */
    sidebarToggle(): HTMLElement;
    /** True when an element with the given text is present anywhere in the frame. */
    hasText(text: string): boolean;
}

const DEFAULT_TITLE = 'Dashboard';

/**
 * Mount AppShell. Fills the nav / logo / sidebar-footer / topbar-actions / default
 * slots with simple labelled markers so the test can assert each region renders.
 */
export function renderAppShell(props: AppShellProps = {}): AppShellHarness {
    const utils = render(
        defineComponent({
            props: {
                shellProps: { type: Object as PropType<AppShellProps>, default: () => ({}) },
            },
            setup: p => () =>
                h(
                    AppShell,
                    { componentEnvironment: createComponentEnvironment(), title: DEFAULT_TITLE, ...p.shellProps },
                    {
                        logo: () => h('span', 'Acme'),
                        nav: () => h('a', { href: '/dashboard' }, 'Dashboard nav'),
                        'sidebar-footer': () => h('span', 'Footer region'),
                        'topbar-actions': () => h('button', { type: 'button' }, 'New'),
                        default: () => h('p', 'Page content here'),
                    },
                ),
        }),
        { props: { shellProps: props } },
    );

    const view = within(utils.container as HTMLElement);

    return {
        ...utils,
        currentCrumb: () => utils.container.querySelector('[data-testid="app-layout--breadcrumb-current"]')?.textContent?.trim() ?? '',
        crumbLabels: () =>
            Array.from(utils.container.querySelectorAll('[data-testid="app-layout--breadcrumb-trail"] li'))
                .map(li => li.textContent?.trim() ?? '')
                .filter(Boolean),
        content: () => utils.container.querySelector('#content') as HTMLElement,
        sidebarToggle: () => view.getByRole('button', { name: /toggle sidebar/i }),
        hasText: (text: string) => (utils.container.textContent ?? '').includes(text),
    };
}
