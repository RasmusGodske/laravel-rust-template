import { describe, expect, it } from 'vitest';
import { renderMarker } from './Marker.harness';

describe('Marker', () => {
    it('renders slot content', () => {
        const m = renderMarker('Today');
        expect(m.text()).toBe('Today');
    });

    it('defaults to the default variant and streaming off', () => {
        const m = renderMarker('Note');
        expect(m.variant()).toBe('default');
        expect(m.streaming()).toBe('false');
    });

    it('renders each of the 3 variants without error, exposed via data-variant', () => {
        const variants = ['default', 'border', 'separator'] as const;
        for (const variant of variants) {
            const m = renderMarker(`${variant} note`, { variant });
            expect(m.variant()).toBe(variant);
            expect(m.text()).toBe(`${variant} note`);
        }
    });

    it('reflects streaming via data-streaming', () => {
        const on = renderMarker('Thinking…', { streaming: true });
        expect(on.streaming()).toBe('true');
    });

    it('accepts an additional class via prop', () => {
        const m = renderMarker('Custom', { class: 'mb-4' });
        expect(m.marker()).toBeTruthy();
    });
});

describe('MarkerIcon', () => {
    it('is decorative (aria-hidden), never reaches assistive tech', () => {
        const m = renderMarker('Thinking…', { withIcon: true });
        expect(m.icon()?.getAttribute('aria-hidden')).toBe('true');
    });
});

describe('status markers', () => {
    it('announce updates via role=status (falls through, no declared prop)', () => {
        const m = renderMarker('Message failed', { role: 'status' });
        expect(m.marker().getAttribute('role')).toBe('status');
    });

    it('omits role when not passed', () => {
        const m = renderMarker('New messages below');
        expect(m.marker().hasAttribute('role')).toBe(false);
    });
});
