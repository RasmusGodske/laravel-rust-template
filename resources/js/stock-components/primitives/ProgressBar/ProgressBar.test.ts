import { describe, expect, it } from 'vitest';
import { renderProgressBar } from './ProgressBar.harness';

describe('ProgressBar', () => {
    it('renders a progressbar role', () => {
        const p = renderProgressBar({ value: 50 });
        expect(p.bar()).toBeTruthy();
    });

    it('reflects value and range via aria', () => {
        const p = renderProgressBar({ value: 60, max: 100 });
        const bar = p.bar();
        expect(bar.getAttribute('aria-valuenow')).toBe('60');
        expect(bar.getAttribute('aria-valuemin')).toBe('0');
        expect(bar.getAttribute('aria-valuemax')).toBe('100');
    });

    it('honours a custom max', () => {
        const p = renderProgressBar({ value: 3, max: 4 });
        expect(p.bar().getAttribute('aria-valuemax')).toBe('4');
        expect(p.bar().getAttribute('aria-valuenow')).toBe('3');
    });

    it('renders each intent without error', () => {
        const intents = ['neutral', 'success', 'warning', 'destructive', 'info', 'brand'] as const;
        for (const intent of intents) {
            const p = renderProgressBar({ value: 50, intent });
            expect(p.bar()).toBeTruthy();
        }
    });

    it('renders both sizes without error', () => {
        const sizes = ['sm', 'md'] as const;
        for (const size of sizes) {
            const p = renderProgressBar({ value: 50, size });
            expect(p.bar()).toBeTruthy();
        }
    });
});
