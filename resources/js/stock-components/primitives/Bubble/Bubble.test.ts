import { describe, expect, it } from 'vitest';
import { renderBubble, renderBubbleGroup, renderBubbleReactions } from './Bubble.harness';

describe('Bubble', () => {
    it('renders slot content', () => {
        const b = renderBubble('Hello there');
        expect(b.text()).toBe('Hello there');
    });

    it('defaults to the secondary variant and start align', () => {
        const b = renderBubble('Default');
        expect(b.variant()).toBe('secondary');
        expect(b.align()).toBe('start');
    });

    it('renders each of the 7 variants without error, exposed via data-variant', () => {
        const variants = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive'] as const;
        for (const variant of variants) {
            const b = renderBubble(`${variant} message`, { variant });
            expect(b.variant()).toBe(variant);
            expect(b.text()).toBe(`${variant} message`);
        }
    });

    it('reflects align via data-align', () => {
        const start = renderBubble('Start', { align: 'start' });
        expect(start.align()).toBe('start');

        const end = renderBubble('End', { align: 'end' });
        expect(end.align()).toBe('end');
    });

    it('accepts an additional class via prop', () => {
        const b = renderBubble('Custom', { class: 'mb-4' });
        expect(b.bubble()).toBeTruthy();
    });

    it('BubbleContent renders as a real anchor via as-child (interactive bubble)', () => {
        const b = renderBubble('Open link', { asChildLink: true });
        const link = b.content();
        expect(link.tagName).toBe('A');
        expect(link.getAttribute('href')).toBe('#');
        expect(link.textContent).toBe('Open link');
    });
});

describe('BubbleGroup', () => {
    it('groups consecutive bubbles from one sender', () => {
        const g = renderBubbleGroup(['First', 'Second', 'Third']);
        expect(g.group()).toBeTruthy();
        expect(g.bubbleCount()).toBe(3);
        expect(g.container.textContent).toContain('First');
        expect(g.container.textContent).toContain('Second');
        expect(g.container.textContent).toContain('Third');
    });
});

describe('BubbleReactions', () => {
    it('is a pure positioning row — renders whatever is slotted in, defaults to bottom/end', () => {
        const r = renderBubbleReactions(['👍 2', '🎉 1']);
        expect(r.side()).toBe('bottom');
        expect(r.align()).toBe('end');
        expect(r.chipLabels()).toEqual(['👍 2', '🎉 1']);
    });

    it('reflects side and align via data attributes', () => {
        const r = renderBubbleReactions(['❤️ 1'], { side: 'top', align: 'start' });
        expect(r.side()).toBe('top');
        expect(r.align()).toBe('start');
    });
});
