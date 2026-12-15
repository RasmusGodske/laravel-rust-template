import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import type { VerticalEventFeedItem } from './VerticalEventFeed.vue';
import { VerticalEventFeed } from './index';

/**
 * Test harness for the VerticalEventFeed primitive — the component-test
 * analogue of a Pest page object. Tests query structure (rows/markers/
 * connectors via data-testid, since markers are decorative aria-hidden
 * elements with no accessible role) and text content, never class strings.
 */
interface VerticalEventFeedHarness extends RenderResult {
    /** Every rendered row (`<li>`). */
    rows(): HTMLElement[];
    /** Every rendered marker (icon-in-circle or dot), in row order. */
    markers(): HTMLElement[];
    /** Every rendered connector — one fewer than the item count. */
    connectors(): HTMLElement[];
    titleTextAt(index: number): string;
    metaTextAt(index: number): string;
}

function verticalEventFeedApi(utils: RenderResult): VerticalEventFeedHarness {
    const container = utils.container as HTMLElement;

    const rows = (): HTMLElement[] => Array.from(container.querySelectorAll('li'));
    const markers = (): HTMLElement[] => Array.from(container.querySelectorAll('[data-testid^="vertical-event-feed--marker-"]'));
    const connectors = (): HTMLElement[] => Array.from(container.querySelectorAll('[data-testid^="vertical-event-feed--connector-"]'));

    return {
        ...utils,
        rows,
        markers,
        connectors,
        titleTextAt: index => rows()[index]?.querySelector('p')?.textContent?.trim() ?? '',
        metaTextAt: index => rows()[index]?.querySelectorAll('p')[1]?.textContent?.trim() ?? '',
    };
}

/** Render a VerticalEventFeed from a plain items array. */
export function renderVerticalEventFeed(items: VerticalEventFeedItem[]): VerticalEventFeedHarness {
    return verticalEventFeedApi(render(VerticalEventFeed, { props: { items } }));
}

/** Render a VerticalEventFeed with the #marker slot overriding each marker's rendering. */
export function renderVerticalEventFeedWithMarkerSlot(
    items: VerticalEventFeedItem[],
    slotTestId: (item: VerticalEventFeedItem) => string,
): VerticalEventFeedHarness {
    return verticalEventFeedApi(
        render(VerticalEventFeed, {
            props: { items },
            slots: {
                marker: ({ item }: { item: VerticalEventFeedItem }) => h('span', { 'data-testid': slotTestId(item) }, 'marker'),
            },
        }),
    );
}

/** Render a VerticalEventFeed with the #content slot overriding the title/meta rendering. */
export function renderVerticalEventFeedWithContentSlot(
    items: VerticalEventFeedItem[],
    slotTestId: (item: VerticalEventFeedItem) => string,
): VerticalEventFeedHarness {
    return verticalEventFeedApi(
        render(VerticalEventFeed, {
            props: { items },
            slots: {
                content: ({ item }: { item: VerticalEventFeedItem }) => h('span', { 'data-testid': slotTestId(item) }, 'content'),
            },
        }),
    );
}
