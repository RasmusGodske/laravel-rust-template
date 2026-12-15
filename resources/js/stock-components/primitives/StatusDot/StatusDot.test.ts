import { describe, expect, it } from 'vitest';
import { renderStatusDot } from './StatusDot.harness';

describe('StatusDot', () => {
    it('renders a dot element', () => {
        const d = renderStatusDot();
        expect(d.dot()).toBeTruthy();
    });

    it('is decorative by default (aria-hidden)', () => {
        const d = renderStatusDot();
        expect(d.dot().getAttribute('aria-hidden')).toBe('true');
    });

    it('exposes an accessible status when given a label', () => {
        const d = renderStatusDot({ intent: 'success', label: 'Online' });
        const status = d.getByRole('status');
        expect(status.getAttribute('aria-label')).toBe('Online');
        expect(status.getAttribute('aria-hidden')).toBe('false');
    });

    it('renders each intent without error', () => {
        const intents = ['neutral', 'success', 'warning', 'destructive', 'info', 'brand'] as const;
        for (const intent of intents) {
            const d = renderStatusDot({ intent });
            expect(d.dot()).toBeTruthy();
        }
    });

    it('renders both sizes without error', () => {
        const sizes = ['sm', 'md'] as const;
        for (const size of sizes) {
            const d = renderStatusDot({ intent: 'success', size });
            expect(d.dot()).toBeTruthy();
        }
    });

    it('renders the pulse state without error', () => {
        const d = renderStatusDot({ intent: 'success', pulse: true });
        expect(d.dot()).toBeTruthy();
    });
});
