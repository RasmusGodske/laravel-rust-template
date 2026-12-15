import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { normalizeMetaSegments } from './vertical-event-feed.styles';
import { renderVerticalEventFeed, renderVerticalEventFeedWithContentSlot, renderVerticalEventFeedWithMarkerSlot } from './VerticalEventFeed.harness';

// A stand-in "lucide icon" — any Vue functional component is a valid `icon`
// value, so a trivial `h('svg')` render function exercises the icon-present
// path without importing lucide (the design-system layer never does).
const StubIcon = () => h('svg');

describe('normalizeMetaSegments', () => {
    it('wraps a plain string as a non-strong segment', () => {
        expect(normalizeMetaSegments(['System'])).toEqual([{ text: 'System', strong: false }]);
    });

    it('preserves an explicit strong flag', () => {
        expect(normalizeMetaSegments([{ text: '12.121.212 DKK', strong: true }])).toEqual([{ text: '12.121.212 DKK', strong: true }]);
    });

    it('defaults strong to false when omitted from an object segment', () => {
        expect(normalizeMetaSegments([{ text: 'Jul 1' }])).toEqual([{ text: 'Jul 1', strong: false }]);
    });

    it('returns an empty array when meta is undefined', () => {
        expect(normalizeMetaSegments(undefined)).toEqual([]);
    });

    it('normalizes a mix of strings and objects in order', () => {
        expect(normalizeMetaSegments(['System', 'Jul 1', { text: '12.121.212 DKK', strong: true }])).toEqual([
            { text: 'System', strong: false },
            { text: 'Jul 1', strong: false },
            { text: '12.121.212 DKK', strong: true },
        ]);
    });
});

describe('VerticalEventFeed — marker selection', () => {
    it('renders a marker for every item', () => {
        const h1 = renderVerticalEventFeed([{ title: 'A', icon: StubIcon }, { title: 'B' }, { title: 'C', icon: StubIcon }]);
        expect(h1.markers()).toHaveLength(3);
    });

    it('renders each intent without error', () => {
        const intents = ['neutral', 'success', 'warning', 'destructive', 'info', 'brand'] as const;
        for (const intent of intents) {
            const h1 = renderVerticalEventFeed([{ title: `${intent} event`, icon: StubIcon, intent }]);
            expect(h1.markers()).toHaveLength(1);
            expect(h1.titleTextAt(0)).toBe(`${intent} event`);
        }
    });

    it('defaults to neutral intent when omitted', () => {
        const h1 = renderVerticalEventFeed([{ title: 'Default intent' }]);
        expect(h1.markers()).toHaveLength(1);
    });
});

describe('VerticalEventFeed — connectors', () => {
    it('renders one fewer connector than items — never after the last', () => {
        const h1 = renderVerticalEventFeed([{ title: 'A' }, { title: 'B' }, { title: 'C' }]);
        expect(h1.rows()).toHaveLength(3);
        expect(h1.connectors()).toHaveLength(2);
    });

    it('renders no connector for a single item', () => {
        const h1 = renderVerticalEventFeed([{ title: 'Only' }]);
        expect(h1.connectors()).toHaveLength(0);
    });
});

describe('VerticalEventFeed — content', () => {
    it('renders the title', () => {
        const h1 = renderVerticalEventFeed([{ title: 'Invoice calculated' }]);
        expect(h1.titleTextAt(0)).toBe('Invoice calculated');
    });

    it('joins meta segments with "·" and emphasizes strong segments', () => {
        const h1 = renderVerticalEventFeed([{ title: 'Invoice calculated', meta: ['System', 'Jul 1', { text: '12.121.212 DKK', strong: true }] }]);
        expect(h1.metaTextAt(0)).toBe('System · Jul 1 · 12.121.212 DKK');
    });

    it('omits the meta line entirely when meta is absent', () => {
        const h1 = renderVerticalEventFeed([{ title: 'No meta here' }]);
        expect(h1.metaTextAt(0)).toBe('');
    });
});

describe('VerticalEventFeed — slots', () => {
    it('replaces a marker via #marker', () => {
        const h1 = renderVerticalEventFeedWithMarkerSlot(
            [
                { id: 'a', title: 'A' },
                { id: 'b', title: 'B' },
            ],
            item => `custom-marker-${item.id}`,
        );
        expect(h1.getByTestId('custom-marker-a')).toBeTruthy();
        expect(h1.getByTestId('custom-marker-b')).toBeTruthy();
    });

    it('replaces the content via #content, leaving the marker rail intact', () => {
        const h1 = renderVerticalEventFeedWithContentSlot([{ id: 'a', title: 'A' }], item => `custom-content-${item.id}`);
        expect(h1.getByTestId('custom-content-a')).toBeTruthy();
        expect(h1.markers()).toHaveLength(1);
    });
});

describe('VerticalEventFeed — keys', () => {
    it('renders every item in order when id is omitted, falling back to the index', () => {
        const h1 = renderVerticalEventFeed([{ title: 'First' }, { title: 'Second' }, { title: 'Third' }]);
        expect(h1.titleTextAt(0)).toBe('First');
        expect(h1.titleTextAt(1)).toBe('Second');
        expect(h1.titleTextAt(2)).toBe('Third');
    });
});

describe('VerticalEventFeed — empty state', () => {
    it('renders nothing for an empty items array', () => {
        const h1 = renderVerticalEventFeed([]);
        expect(h1.container.querySelector('ul')).toBeNull();
        expect(h1.rows()).toHaveLength(0);
    });
});
