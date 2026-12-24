import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { BadgeIntent, BadgeVariant } from './Badge.vue';
import { Badge } from './index';

/**
 * Test harness for the Badge primitive — the component-test analogue of a
 * Pest page object. Tests query by role and text, never by class strings.
 */
interface BadgeHarness extends RenderResult {
    badge(): HTMLElement;
    text(): string;
}

interface BadgeOptions {
    intent?: BadgeIntent;
    variant?: BadgeVariant;
    class?: string;
    dot?: boolean;
    slot?: string;
}

function badgeApi(utils: RenderResult, slot: string): BadgeHarness {
    // Scope to this render's container — so multiple instances don't cross-match.
    const badge = () => within(utils.container as HTMLElement).getByText(slot) as HTMLElement;

    return {
        ...utils,
        badge,
        text: () => badge().textContent ?? '',
    };
}

/** Render a Badge with the given props and slot content. */
export function renderBadge(slot: string, options: BadgeOptions = {}): BadgeHarness {
    const { intent, variant, class: cls, dot } = options;
    return badgeApi(
        render(Badge, {
            props: {
                ...(intent !== undefined && { intent }),
                ...(variant !== undefined && { variant }),
                ...(dot !== undefined && { dot }),
                ...(cls !== undefined && { class: cls }),
            },
            slots: { default: slot },
        }),
        slot,
    );
}
