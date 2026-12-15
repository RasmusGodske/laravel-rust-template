import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { BannerIntent } from './Banner.vue';
import { Banner } from './index';

/**
 * Test harness for the Banner primitive — the component-test analogue of a
 * Pest page object. Tests query by role and text, never by class strings.
 *
 * Two render helpers cover the two surface variants:
 *   renderBanner            — no action slot
 *   renderBannerWithAction  — with a populated #action slot
 */
interface BannerHarness extends RenderResult {
    /** The banner root element (queried by its ARIA role). */
    banner(): HTMLElement;
    /** The trimmed text content of the banner element. */
    text(): string;
}

interface BannerOptions {
    intent?: BannerIntent;
    class?: string;
    /** Overrides the default role="status" (e.g. "alert"). */
    role?: string;
}

function bannerApi(utils: RenderResult, role: string): BannerHarness {
    // Scope all queries to this render's container so concurrent test instances
    // do not cross-match (see component-testing.md).
    const scope = within(utils.container as HTMLElement);
    return {
        ...utils,
        banner: () => scope.getByRole(role),
        text: () => scope.getByRole(role).textContent?.trim() ?? '',
    };
}

/** Render a Banner with a plain-text (or HTML string) message and no action slot. */
export function renderBanner(message: string, options: BannerOptions = {}): BannerHarness {
    const { intent, class: cls, role = 'status' } = options;
    return bannerApi(
        render(Banner, {
            props: {
                ...(intent !== undefined && { intent }),
                ...(cls !== undefined && { class: cls }),
                // Undeclared props fall into $attrs — this is how role override reaches the root.
                ...(options.role !== undefined && { role }),
            },
            slots: { default: message },
        }),
        role,
    );
}

/** Render a Banner with a message and an HTML string in the #action slot. */
export function renderBannerWithAction(message: string, actionSlot: string, options: BannerOptions = {}): BannerHarness {
    const { intent, class: cls, role = 'status' } = options;
    return bannerApi(
        render(Banner, {
            props: {
                ...(intent !== undefined && { intent }),
                ...(cls !== undefined && { class: cls }),
                ...(options.role !== undefined && { role }),
            },
            slots: {
                default: message,
                action: actionSlot,
            },
        }),
        role,
    );
}
