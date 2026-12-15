import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { PanelPadding } from './panel.styles';
import { Panel } from './index';

/**
 * Test harness for the Panel primitive — the component-test analogue of a
 * Pest page object. Tests query by role/text, never by class strings.
 *
 * Panel renders as a `<section>` (role="region" when aria-label is provided).
 * All queries are scoped to this render's container so several panels can be
 * mounted in one test without queries matching across them.
 */
interface PanelHarness extends RenderResult {
    region(): HTMLElement;
    bodyText(): string;
    /** Every element with role="button" inside this panel. */
    buttons(): HTMLElement[];
    /** A button by its accessible name. */
    button(name: string): HTMLElement;
    /** Whether `outer` contains `inner` — used to assert non-nesting. */
    contains(outer: HTMLElement, inner: HTMLElement): boolean;
}

interface PanelOptions {
    padding?: PanelPadding;
    title?: string;
    slot?: string;
    titleSlot?: string;
    actionsSlot?: string;
}

function panelApi(utils: RenderResult, label: string): PanelHarness {
    const region = () => within(utils.container as HTMLElement).getByRole('region', { name: label }) as HTMLElement;

    return {
        ...utils,
        region,
        bodyText: () => region().textContent ?? '',
        buttons: () => within(region()).queryAllByRole('button') as HTMLElement[],
        button: (name: string) => within(region()).getByRole('button', { name }) as HTMLElement,
        contains: (outer: HTMLElement, inner: HTMLElement) => outer !== inner && outer.contains(inner),
    };
}

/** Render a Panel with the given props/slots and an aria-label for querying. */
export function renderPanel(label: string, options: PanelOptions = {}): PanelHarness {
    const { padding, title, slot = 'Panel body', titleSlot, actionsSlot } = options;

    const slots: Record<string, string> = { default: slot };
    if (titleSlot !== undefined) {
        slots.title = titleSlot;
    }
    if (actionsSlot !== undefined) {
        slots.actions = actionsSlot;
    }

    return panelApi(
        render(Panel, {
            props: {
                ...(padding !== undefined && { padding }),
                ...(title !== undefined && { title }),
            },
            attrs: {
                'aria-label': label,
            },
            slots,
        }),
        label,
    );
}
