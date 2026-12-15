import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { SidebarProvider } from '@/stock-components/ui/sidebar';
import { NavAction } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the NavAction primitive (page-object analogue). NavAction wraps
 * shadcn's `SidebarMenuButton`, which reads `useSidebar()` and THROWS without a
 * provider — so the harness mounts it inside a `SidebarProvider`. Tests talk to
 * THIS and query role-first; they assert behaviour (it's a button that emits
 * click) not classes.
 */
interface NavActionHarness extends RenderResult {
    /** The action's button, resolved by accessible role. */
    button(): HTMLButtonElement;
    /** The visible label text. */
    label(): string;
    /** Click the action. */
    click(): Promise<void>;
}

const DEFAULT_LABEL = 'Search customers';

/** Render a single NavAction (inside a SidebarProvider) with optional listeners. */
export function renderNavAction(props: Record<string, unknown> = {}, label = DEFAULT_LABEL): NavActionHarness {
    const utils = render(
        defineComponent({
            setup: () => () =>
                h(SidebarProvider, null, {
                    default: () => h(NavAction, { componentEnvironment: createComponentEnvironment(), ...props }, { default: () => label }),
                }),
        }),
    );

    const view = within(utils.container as HTMLElement);
    const button = () => view.getByRole('button') as HTMLButtonElement;

    return {
        ...utils,
        button,
        label: () => button().textContent?.trim() ?? '',
        click: () => fireEvent.click(button()),
    };
}
