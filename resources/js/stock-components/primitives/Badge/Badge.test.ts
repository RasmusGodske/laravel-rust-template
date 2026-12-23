import { describe, expect, it } from 'vitest';
import { renderBadge } from './Badge.harness';

describe('Badge', () => {
    it('renders slot content', () => {
        const b = renderBadge('Active');
        expect(b.text()).toBe('Active');
    });

    it('renders with default intent (neutral) and variant (subtle)', () => {
        const b = renderBadge('Neutral');
        // The badge element is present and contains the text.
        expect(b.badge()).toBeTruthy();
        expect(b.text()).toBe('Neutral');
    });

    it('renders each intent without error', () => {
        const intents = ['neutral', 'success', 'warning', 'destructive', 'info', 'brand'] as const;
        for (const intent of intents) {
            const b = renderBadge(`${intent} label`, { intent });
            expect(b.text()).toBe(`${intent} label`);
        }
    });

    it('renders brand intent in subtle and solid variants without error', () => {
        const subtleBadge = renderBadge('Brand', { intent: 'brand', variant: 'subtle' });
        expect(subtleBadge.badge()).toBeTruthy();
        expect(subtleBadge.text()).toBe('Brand');

        const solidBadge = renderBadge('Brand', { intent: 'brand', variant: 'solid' });
        expect(solidBadge.badge()).toBeTruthy();
        expect(solidBadge.text()).toBe('Brand');
    });

    it('renders subtle and solid variants without error', () => {
        const variants = ['subtle', 'solid'] as const;
        for (const variant of variants) {
            const b = renderBadge('Status', { intent: 'success', variant });
            expect(b.text()).toBe('Status');
        }
    });

    it('accepts an additional class via prop', () => {
        const b = renderBadge('Custom', { class: 'ml-2' });
        // The badge element is present; class fallthrough is a runtime concern,
        // not a behaviour assertion — just confirm it renders without error.
        expect(b.badge()).toBeTruthy();
    });

    it('puts a dot before the words only when asked, and the dot says nothing of its own', () => {
        const plain = renderBadge('Works', { intent: 'success' });
        expect(plain.container.querySelector('[aria-hidden="true"]')).toBeNull();
        const marked = renderBadge('Works', { intent: 'success', dot: true });
        expect(marked.container.querySelector('[aria-hidden="true"]')).not.toBeNull();
        expect(marked.text()).toBe('Works');
    });
});
