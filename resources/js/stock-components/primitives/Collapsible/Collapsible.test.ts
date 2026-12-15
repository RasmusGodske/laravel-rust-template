import { describe, expect, it } from 'vitest';
import { renderCollapsible, renderCollapsibleWithTriggerSlot } from './Collapsible.harness';

describe('Collapsible', () => {
    it('v-model:open reflects external open state in the DOM', async () => {
        const c = renderCollapsible({ initialOpen: false });
        expect(c.isOpen()).toBe(false);
        expect(c.contentMounted('collapsible-content')).toBe(false);

        await c.setOpen(true);
        expect(c.isOpen()).toBe(true);
        expect(c.contentMounted('collapsible-content')).toBe(true);
    });

    it('clicking trigger emits update and toggles open state', async () => {
        const c = renderCollapsible({ initialOpen: false });
        expect(c.isOpen()).toBe(false);
        await c.clickTrigger();
        expect(c.isOpen()).toBe(true);
        await c.clickTrigger();
        expect(c.isOpen()).toBe(false);
    });

    it('title prop renders as the trigger accessible name', async () => {
        const c = renderCollapsible({ title: 'My section' });
        // The trigger button should be accessible by its title name
        expect(c.triggerExpanded('My section')).toBe(false);
    });

    it('#trigger slot overrides the title row when provided', async () => {
        const c = renderCollapsibleWithTriggerSlot();
        // Custom trigger slot text should appear
        expect(c.contentMounted('Custom trigger')).toBe(true);
        // The default title should NOT be present (it was overridden)
        expect(c.contentMounted('Section title')).toBe(false);
    });

    it('trigger exposes aria-expanded reflecting open state', async () => {
        const c = renderCollapsible({ initialOpen: false });
        expect(c.triggerExpanded()).toBe(false);
        await c.clickTrigger();
        expect(c.triggerExpanded()).toBe(true);
        await c.clickTrigger();
        expect(c.triggerExpanded()).toBe(false);
    });

    it('collapsed content is absent from the DOM (unmount assertion)', async () => {
        const c = renderCollapsible({ initialOpen: false });
        expect(c.contentMounted('collapsible-content')).toBe(false);

        await c.setOpen(true);
        expect(c.contentMounted('collapsible-content')).toBe(true);

        await c.setOpen(false);
        expect(c.contentMounted('collapsible-content')).toBe(false);
    });

    it('trigger aria-controls matches the content id on initial mount, with no interaction (regression: reka contentId is not reactive)', () => {
        const c = renderCollapsible({ initialOpen: true });
        const controls = c.triggerControls();
        expect(controls).toBeTruthy();
        expect(controls).toBe(c.bodyId());
    });
});
