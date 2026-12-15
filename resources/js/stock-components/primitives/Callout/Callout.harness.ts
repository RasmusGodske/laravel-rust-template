import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { CalloutIntent, CalloutLive } from './Callout.vue';
import { Callout } from './index';

/**
 * Test harness for the Callout primitive — the component-test analogue of a
 * Pest page object. Tests query by role and text, never by class strings.
 */
interface CalloutHarness extends RenderResult {
    /** The live-region element, or null when the callout makes no announcement. */
    liveRegion(): HTMLElement | null;
    /** The callout's whole text, title and body together, whitespace-collapsed. */
    text(): string;
    /** The action rendered in the #action slot, found by its accessible name. */
    action(name: string): HTMLElement | null;
    /** Whether the decorative intent icon rendered. */
    hasIcon(): boolean;
}

interface CalloutOptions {
    intent?: CalloutIntent;
    title?: string;
    icon?: boolean;
    live?: CalloutLive;
    /** HTML string rendered in the #action slot. */
    action?: string;
}

/** Render a Callout with an HTML-string body and optional props and #action slot. */
export function renderCallout(body: string, options: CalloutOptions = {}): CalloutHarness {
    const { action, ...props } = options;
    const utils = render(Callout, {
        props: { ...props },
        slots: {
            default: body,
            ...(action !== undefined && { action }),
        },
    });

    // Scope all queries to this render's container so concurrent test instances
    // do not cross-match (see component-testing.md).
    const scope = () => within(utils.container as HTMLElement);
    const root = () => utils.container.firstElementChild as HTMLElement;

    return {
        ...utils,
        liveRegion: () => scope().queryByRole('status') ?? scope().queryByRole('alert'),
        text: () => (root().textContent ?? '').replace(/\s+/g, ' ').trim(),
        action: (name: string) => scope().queryByRole('link', { name }) ?? scope().queryByRole('button', { name }),
        hasIcon: () => root().querySelector('svg[aria-hidden="true"]') !== null,
    };
}
