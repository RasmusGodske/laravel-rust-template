import { describe, expect, it } from 'vitest';
import { renderAccordion } from './Accordion.harness';

describe('Accordion', () => {
    it('opening one item in single mode closes the previously-open item', async () => {
        const a = renderAccordion();
        expect(a.isOpen('item-1')).toBe(true);
        await a.clickTrigger('Section 2');
        expect(a.isOpen('item-1')).toBe(false);
        expect(a.isOpen('item-2')).toBe(true);
    });

    it('in single mode, clicking the open trigger closes it (all-collapsed)', async () => {
        const a = renderAccordion();
        expect(a.isOpen('item-1')).toBe(true);
        await a.clickTrigger('Section 1');
        expect(a.isOpen('item-1')).toBe(false);
    });

    it('with :multiple, two items can be open simultaneously', async () => {
        const a = renderAccordion({ multiple: true });
        // item-1 starts open; open item-2 without closing item-1
        await a.clickTrigger('Section 2');
        expect(a.isOpen('item-1')).toBe(true);
        expect(a.isOpen('item-2')).toBe(true);
    });

    it('trigger exposes aria-expanded reflecting open state', async () => {
        const a = renderAccordion();
        expect(a.triggerExpanded('Section 1')).toBe(true);
        await a.clickTrigger('Section 1');
        expect(a.triggerExpanded('Section 1')).toBe(false);
    });

    it('collapsed content is absent from the DOM (unmount assertion)', async () => {
        const a = renderAccordion();
        // item-2 starts closed — its content should not be in the DOM
        expect(a.contentMounted('item-2-content')).toBe(false);
        // Open item-1 is mounted
        expect(a.contentMounted('item-1-content')).toBe(true);
    });
});
