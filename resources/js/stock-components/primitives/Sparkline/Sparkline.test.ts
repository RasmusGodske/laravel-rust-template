import { describe, expect, it } from 'vitest';
import { renderSparkline } from './Sparkline.harness';
import { sparklinePaths } from './sparkline.path';

describe('sparklinePaths', () => {
    it('scales a rising series from the baseline to the top, oldest first', () => {
        const paths = sparklinePaths([0, 5, 10], 28);
        expect(paths?.line).toBe('M0 26 L50 14 L100 2');
    });

    it('closes the area down to the bottom edge', () => {
        const paths = sparklinePaths([0, 10], 28);
        expect(paths?.area).toBe('M0 26 L100 2 L100 28 L0 28 Z');
    });

    it('draws a flat series at the baseline', () => {
        expect(sparklinePaths([7, 7, 7], 28)?.line).toBe('M0 26 L100 26');
    });

    it('draws an all-zero series at the baseline without dividing by zero', () => {
        const paths = sparklinePaths([0, 0, 0, 0], 28);
        expect(paths?.line).toBe('M0 26 L100 26');
        expect(paths?.line).not.toContain('NaN');
    });

    it('draws a single value as a flat baseline line', () => {
        expect(sparklinePaths([42], 28)?.line).toBe('M0 26 L100 26');
    });

    it('returns null for an empty series', () => {
        expect(sparklinePaths([], 28)).toBeNull();
    });

    it('handles negative values', () => {
        expect(sparklinePaths([-10, 0, 10], 28)?.line).toBe('M0 26 L50 14 L100 2');
    });

    it('follows the requested height', () => {
        expect(sparklinePaths([0, 10], 48)?.line).toBe('M0 46 L100 2');
    });
});

describe('Sparkline', () => {
    it('renders with only values', () => {
        const s = renderSparkline({ values: [42, 38, 61] });
        expect(s.chart()).toBeTruthy();
        expect(s.linePath()).toContain('M0');
    });

    it('is hidden from assistive tech by default', () => {
        const s = renderSparkline({ values: [1, 2, 3] });
        expect(s.chart()?.getAttribute('aria-hidden')).toBe('true');
    });

    it('lets aria attributes fall through for standalone use', () => {
        const s = renderSparkline({
            values: [1, 2, 3],
            attrs: { 'aria-hidden': 'false', role: 'img', 'aria-label': 'Revenue trend' },
        });
        expect(s.chart()?.getAttribute('aria-hidden')).toBe('false');
        expect(s.chart()?.getAttribute('aria-label')).toBe('Revenue trend');
    });

    it('defaults to a 28px height and honours a custom one', () => {
        expect(
            renderSparkline({ values: [1, 2] })
                .chart()
                ?.getAttribute('height'),
        ).toBe('28');
        expect(
            renderSparkline({ values: [1, 2], height: 40 })
                .chart()
                ?.getAttribute('height'),
        ).toBe('40');
    });

    it('renders flat, all-zero and single-value series without error', () => {
        for (const values of [[5, 5, 5], [0, 0, 0], [9]]) {
            const s = renderSparkline({ values });
            expect(s.chart()).toBeTruthy();
            expect(s.linePath()).not.toContain('NaN');
        }
    });

    it('renders nothing for an empty series', () => {
        expect(renderSparkline({ values: [] }).chart()).toBeNull();
    });

    it('renders each intent without error', () => {
        const intents = ['neutral', 'success', 'warning', 'destructive', 'info', 'brand'] as const;
        for (const intent of intents) {
            expect(renderSparkline({ values: [1, 3, 2], intent }).chart()).toBeTruthy();
        }
    });
});
