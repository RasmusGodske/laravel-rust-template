import { onScopeDispose, ref, shallowRef, type Ref, type ShallowRef } from 'vue';
import type { PeriodGridHoverCard } from './periodGridText';

/** How long the pointer rests on a cell before its card opens. */
const OPEN_DELAY = 150;

/** For this long after a card closes, the next one opens at once, so running along a row doesn't wait at every cell. */
const SKIP_DELAY = 300;

/**
 * What else a card says while the grid is being edited: what a changed span was
 * or will be, and a hint about the gesture the cell offers.
 */
export interface PeriodGridHoverCardExtras {
    change: string | null;
    hint: string | null;
}

/** The cell a card is about, the card, and its editing lines. */
interface PeriodGridShownCard {
    target: HTMLElement;
    card: PeriodGridHoverCard;
    extras: PeriodGridHoverCardExtras | null;
}

/** The grid's hover card: whether it is open, what it shows, and what cells report to it. */
export interface PeriodGridHoverCardState {
    open: Ref<boolean>;
    /** The last card shown; kept after closing, so the card can animate out. */
    shown: ShallowRef<PeriodGridShownCard | null>;
    /** The pointer rests on a cell. */
    point: (target: HTMLElement, card: PeriodGridHoverCard, extras?: PeriodGridHoverCardExtras | null) => void;
    /** A cell takes focus. */
    focus: (target: HTMLElement, card: PeriodGridHoverCard, extras?: PeriodGridHoverCardExtras | null) => void;
    /** The pointer or focus leaves a cell. */
    leave: (target: HTMLElement) => void;
    /** A cell is pressed. */
    press: (event: PointerEvent) => void;
    close: () => void;
}

/**
 * The one hover card of a PeriodGrid. A tooltip per cell made a long history
 * slow to open (each one mounts its own tooltip machinery, and a grid holds
 * thousands of cells), so cells report pointer and focus here and the grid
 * shows one card, anchored to whichever cell is active.
 *
 * It opens like the grid's tooltips did: after a short rest of the pointer, at
 * once while moving from cell to cell, and at once on keyboard focus. It closes
 * when the pointer or focus leaves the cell and when the cell is pressed; focus
 * that comes from pressing a cell doesn't open it.
 *
 * PeriodGridHoverCard draws it; the grid itself never reads its state, so
 * opening a card doesn't re-render the grid.
 */
export function usePeriodGridHoverCard(): PeriodGridHoverCardState {
    const open = ref(false);
    const shown = shallowRef<PeriodGridShownCard | null>(null);
    let pending: { target: HTMLElement; timer: ReturnType<typeof setTimeout> } | null = null;
    let closedRecently = false;
    let closedTimer: ReturnType<typeof setTimeout> | undefined;
    let pressing = false;

    function cancelPending(): void {
        if (pending) {
            clearTimeout(pending.timer);
            pending = null;
        }
    }

    function show(target: HTMLElement, card: PeriodGridHoverCard, extras: PeriodGridHoverCardExtras | null): void {
        cancelPending();
        shown.value = { target, card, extras };
        open.value = true;
    }

    function close(): void {
        cancelPending();

        if (open.value) {
            open.value = false;
            // A card closed a moment ago lets the next one open at once (moving between neighbouring cells).
            closedRecently = true;
            clearTimeout(closedTimer);
            closedTimer = setTimeout(() => (closedRecently = false), SKIP_DELAY);
        }
    }

    function point(target: HTMLElement, card: PeriodGridHoverCard, extras: PeriodGridHoverCardExtras | null = null): void {
        if (open.value || closedRecently) {
            show(target, card, extras);

            return;
        }

        cancelPending();
        pending = { target, timer: setTimeout(() => show(target, card, extras), OPEN_DELAY) };
    }

    function focus(target: HTMLElement, card: PeriodGridHoverCard, extras: PeriodGridHoverCardExtras | null = null): void {
        if (!pressing) {
            show(target, card, extras);
        }
    }

    function leave(target: HTMLElement): void {
        if (pending?.target === target) {
            cancelPending();
        }

        if (open.value && shown.value?.target === target) {
            close();
        }
    }

    function press(event: PointerEvent): void {
        close();
        pressing = true;
        // The focus that follows the press comes first; clear the flag after it.
        (event.target as Node).ownerDocument?.addEventListener('pointerup', () => setTimeout(() => (pressing = false)), { once: true });
    }

    onScopeDispose(cancelPending);

    return { open, shown, point, focus, leave, press, close };
}
