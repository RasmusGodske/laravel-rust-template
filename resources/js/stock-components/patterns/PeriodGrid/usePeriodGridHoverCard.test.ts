import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { usePeriodGridHoverCard } from './usePeriodGridHoverCard';

const cardA = { title: '6,000', lines: ['1 Jan 2026 → 31 Mar 2026 · 3 months'] };
const cardB = { title: '6,500', lines: ['1 Apr 2026 → 30 Jun 2026 · 3 months'] };

describe('usePeriodGridHoverCard', () => {
    const scope = effectScope();
    let a: HTMLElement;
    let b: HTMLElement;

    beforeEach(() => {
        vi.useFakeTimers();
        a = document.createElement('button');
        b = document.createElement('button');
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    const hoverCard = () => scope.run(() => usePeriodGridHoverCard())!;

    it('opens when the pointer has rested on a cell a moment', () => {
        const card = hoverCard();
        card.point(a, cardA);
        expect(card.open.value).toBe(false);

        vi.advanceTimersByTime(150);
        expect(card.open.value).toBe(true);
        expect(card.shown.value).toEqual({ target: a, card: cardA, extras: null });
    });

    it("doesn't open when the pointer passes over a cell", () => {
        const card = hoverCard();
        card.point(a, cardA);
        card.leave(a);

        vi.advanceTimersByTime(500);
        expect(card.open.value).toBe(false);
    });

    it('moves at once from cell to cell', () => {
        const card = hoverCard();
        card.point(a, cardA);
        vi.advanceTimersByTime(150);

        card.leave(a);
        card.point(b, cardB);
        expect(card.open.value).toBe(true);
        expect(card.shown.value?.card).toEqual(cardB);
    });

    it('opens at once on focus and closes when focus leaves', () => {
        const card = hoverCard();
        card.focus(a, cardA);
        expect(card.open.value).toBe(true);

        card.leave(a);
        expect(card.open.value).toBe(false);
        // Kept, so the card can animate out.
        expect(card.shown.value?.card).toEqual(cardA);
    });

    it("closes when the cell is pressed, and the focus from the press doesn't reopen it", () => {
        const card = hoverCard();
        card.focus(a, cardA);

        card.press({ target: document.body } as unknown as PointerEvent);
        card.focus(a, cardA);
        expect(card.open.value).toBe(false);

        document.dispatchEvent(new Event('pointerup'));
        vi.advanceTimersByTime(1);
        card.focus(a, cardA);
        expect(card.open.value).toBe(true);
    });

    it("ignores a cell it isn't showing leaving", () => {
        const card = hoverCard();
        card.focus(a, cardA);

        card.leave(b);
        expect(card.open.value).toBe(true);
    });
});
