import { describe, expect, it } from 'vitest';
import { renderCardSelector } from './CardSelector.harness';

describe('CardSelector', () => {
    it('renders a labelled radiogroup with one radio per option, reflecting the model', () => {
        const c = renderCardSelector('pro');
        expect(c.group().getAttribute('aria-label')).toBe('Pricing');
        expect(c.checkedLabel()).toBe('Pro');
    });

    it('selects a card on click (v-model round-trip)', async () => {
        const c = renderCardSelector('starter');
        await c.click('Scale');
        expect(c.value()).toBe('scale');
        expect(c.checkedLabel()).toBe('Scale');
    });

    it('moves the selection with ArrowRight', async () => {
        const c = renderCardSelector('starter');
        await c.pressArrowRight();
        expect(c.value()).toBe('pro');
    });

    it('keeps only the selected card tabbable (roving tabindex)', () => {
        const c = renderCardSelector('pro');
        expect(c.tabindexOf('Pro')).toBe('0');
        expect(c.tabindexOf('Starter')).toBe('-1');
        expect(c.tabindexOf('Scale')).toBe('-1');
    });
});
