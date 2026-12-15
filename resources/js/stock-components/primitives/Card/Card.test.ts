import { describe, expect, it, vi } from 'vitest';
import { renderCard, renderCollapsibleCard } from './Card.harness';

describe('Card', () => {
    it('renders slot content inside a region landmark', () => {
        const c = renderCard('Order summary', { slot: 'Order #42' });
        expect(c.slotText()).toContain('Order #42');
    });

    it('is accessible as a region when given an aria-label', () => {
        const c = renderCard('Stats panel');
        // getByRole('region') would throw if the element wasn't found.
        expect(c.region()).toBeTruthy();
    });

    it('renders with default padding without error', () => {
        const c = renderCard('Default card');
        expect(c.region()).toBeTruthy();
    });

    it('renders with spacious padding without error', () => {
        const c = renderCard('Spacious card', { padding: 'spacious' });
        expect(c.region()).toBeTruthy();
    });

    it('renders with none padding (flush body) without error', () => {
        const c = renderCard('Flush card', { padding: 'none' });
        expect(c.region()).toBeTruthy();
    });

    it('renders no header markup by default (no title/header slots)', () => {
        const c = renderCard('Plain card', { slot: 'Body' });
        // Heading only appears when a title/header is supplied.
        expect(c.queryByText('Plain card')).toBeNull();
        expect(c.slotText()).toContain('Body');
    });

    it('renders a header strip with a heading from the title prop', () => {
        const c = renderCard('Metrics', { title: 'Metrics', slot: 'Body' });
        expect(c.getByText('Metrics')).toBeTruthy();
        expect(c.slotText()).toContain('Body');
    });

    it('renders the #header slot in place of the default title', () => {
        const c = renderCard('Data Sources', { headerSlot: '<span>Custom header</span>', slot: 'Body' });
        expect(c.getByText('Custom header')).toBeTruthy();
    });

    it('renders the #header-actions slot in the header strip', () => {
        const c = renderCard('Data Sources', { title: 'Data Sources', headerActionsSlot: '<button>Add source</button>', slot: 'Body' });
        expect(c.getByText('Data Sources')).toBeTruthy();
        expect(c.getByText('Add source')).toBeTruthy();
    });

    it('non-collapsible Card renders no toggle button — collapsible is a no-op when false', () => {
        const c = renderCard('Plain card', { title: 'Plain card', slot: 'Body' });
        expect(c.region().querySelector('button')).toBeNull();
    });
});

describe('Card collapsible', () => {
    it('toggles the body open/closed on click', async () => {
        const c = renderCollapsibleCard({ title: 'Metrics', defaultOpen: false });
        expect(c.contentMounted('Card content')).toBe(false);
        await c.clickTrigger();
        expect(c.contentMounted('Card content')).toBe(true);
        await c.clickTrigger();
        expect(c.contentMounted('Card content')).toBe(false);
    });

    it('toggle button aria-expanded reflects open state', async () => {
        const c = renderCollapsibleCard({ title: 'Metrics', defaultOpen: false });
        expect(c.triggerExpanded()).toBe(false);
        await c.clickTrigger();
        expect(c.triggerExpanded()).toBe(true);
    });

    it('toggle button aria-controls points at the body panel id', () => {
        const c = renderCollapsibleCard({ title: 'Metrics' });
        const controls = c.triggerControls();
        expect(controls).toBeTruthy();
        expect(controls).toBe(c.bodyId());
    });

    it('a title-less collapsible card still renders a working toggle', async () => {
        const c = renderCollapsibleCard({ ariaLabel: 'Untitled panel', defaultOpen: false });
        expect(c.triggerExpanded()).toBe(false);
        await c.clickTrigger();
        expect(c.triggerExpanded()).toBe(true);
    });

    it('defaults to open when defaultOpen is unspecified', () => {
        const c = renderCollapsibleCard({ title: 'Metrics' });
        expect(c.triggerExpanded()).toBe(true);
        expect(c.contentMounted('Card content')).toBe(true);
    });

    it(':defaultOpen="false" starts collapsed', () => {
        const c = renderCollapsibleCard({ title: 'Metrics', defaultOpen: false });
        expect(c.triggerExpanded()).toBe(false);
        expect(c.contentMounted('Card content')).toBe(false);
    });

    it('v-model:open is two-way — an external set closes an open card', async () => {
        const c = renderCollapsibleCard({ title: 'Metrics', initialOpen: true });
        expect(c.triggerExpanded()).toBe(true);
        await c.setOpen(false);
        expect(c.triggerExpanded()).toBe(false);
        expect(c.isOpen()).toBe(false);
    });

    it('v-model:open is two-way — clicking the toggle reflects back to the caller-owned ref', async () => {
        const c = renderCollapsibleCard({ title: 'Metrics', initialOpen: true });
        await c.clickTrigger();
        expect(c.isOpen()).toBe(false);
    });

    it('warns in dev when a collapsible card has no title, #header, or aria-label', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        renderCollapsibleCard({});
        expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
        warnSpy.mockRestore();
    });

    it('does not warn when a title-less card has an aria-label', () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        renderCollapsibleCard({ ariaLabel: 'Untitled panel' });
        expect(warnSpy).not.toHaveBeenCalled();
        warnSpy.mockRestore();
    });

    it('the chevron is decorative — the header has exactly one button (the title toggle)', () => {
        const c = renderCollapsibleCard({ title: 'Metrics' });
        expect(c.buttonCount()).toBe(1);
    });

    it('the title is exposed as a heading, and the toggle button shares its accessible name (APG accordion pattern)', () => {
        const c = renderCollapsibleCard({ title: 'Metrics' });
        expect(c.heading('Metrics')).toBeTruthy();
        expect(c.triggerExpanded('Metrics')).toBeDefined();
    });

    it("the body panel bridges reka's collapsible height var to the shared accordion keyframe var", () => {
        const c = renderCollapsibleCard({ title: 'Metrics' });
        expect(c.bodyStyle()).toContain('--reka-accordion-content-height');
    });
});
