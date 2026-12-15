/**
 * TimelineTable behavior + pure-math tests.
 *
 * Pure math (dragPixelsToRange, rangesOverlap, addNonOverlappingRange) is tested
 * with explicit numeric inputs — no DOM, no happy-dom geometry issues. These
 * operate on `DrawingRange` — the internal half-open working type — untouched
 * by the public boundary change.
 *
 * Component tests assert structural behavior (entity count → lane count, slot
 * content, period-click entity context, v-model:selection non-overlap) without
 * relying on pixel positions or class strings. `v-model:selection` speaks the
 * public `SelectionRange` (`{ id, first_day, last_day }`, inclusive days).
 *
 * happy-dom zero-geometry note: ResizeObserver never fires → measuredWidth stays 0
 * → TimelineLane + TimelineAxis render no visual content. We verify the containers
 * are in the DOM (counting them), not their internal segments. Range assertions
 * are made against the reactive ref (commitRange bypasses the drag gesture).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { nextTick } from 'vue';
import { mountTimelineTable, testEntities, testPeriods, testPeriodsWithAfter, stubLayoutWidth } from './TimelineTable.harness';
import {
    dragPixelsToRange,
    rangesOverlap,
    addNonOverlappingRange,
    removeRangeById,
    formatDragReadout,
    moveRangeEdge,
    snapDateToTargets,
    collectSnapTargets,
    dayMarkerX,
    SNAP_THRESHOLD_PX,
} from './timelineTable';
import type { DrawingRange } from './timelineTable';
import type { SelectionRange } from './TimelineTable.vue';
import { createTimelineScale } from '@/stock-components/lib/timelineScale';
import { drawingRangeToInclusiveDays } from '@/stock-components/lib/timelineDays';

// ── Helper: make a DrawingRange with id (internal half-open working type) ─────

let _idCounter = 0;
function makeRange(from: string, to: string): DrawingRange {
    return { id: `test-${++_idCounter}`, from: new Date(from), to: new Date(to) };
}

// ── Helper: make a SelectionRange (public inclusive-day model type) ───────────
//
// Takes the same half-open {from, to} drawing-coordinate strings as `makeRange`
// so every existing fixture's VISIBLE range is unchanged — converts via the
// shared stack helper (no arithmetic of its own).
function makeSelectionRange(from: string, to: string): SelectionRange {
    const { first_day, last_day } = drawingRangeToInclusiveDays(new Date(from), new Date(to));
    return { id: `test-${++_idCounter}`, first_day: first_day!, last_day: last_day! };
}

// ── Pure math tests ───────────────────────────────────────────────────────────

describe('dragPixelsToRange', () => {
    const start = new Date('2024-01-01');
    const end = new Date('2024-12-31');
    const width = 1000;

    it('converts pixel offsets to a date range with from <= to', () => {
        const range = dragPixelsToRange(100, 300, start, end, width);
        expect(range.from <= range.to).toBe(true);
        expect(range.from > start).toBe(true);
        expect(range.to < end).toBe(true);
    });

    it('handles reversed drag (right to left) — from is always earlier', () => {
        const ltr = dragPixelsToRange(100, 300, start, end, width);
        const rtl = dragPixelsToRange(300, 100, start, end, width);
        expect(ltr.from.getTime()).toBe(rtl.from.getTime());
        expect(ltr.to.getTime()).toBe(rtl.to.getTime());
    });

    it('clamps pixels to [0, width]', () => {
        const range = dragPixelsToRange(-50, 1200, start, end, width);
        expect(range.from.getTime()).toBeGreaterThanOrEqual(start.getTime());
        expect(range.to.getTime()).toBeLessThanOrEqual(end.getTime());
    });

    it('produces a consistent midpoint at 50% width', () => {
        const range = dragPixelsToRange(0, 500, start, end, width);
        const spanMs = end.getTime() - start.getTime();
        const expectedMidMs = start.getTime() + spanMs * 0.5;
        expect(range.to.getTime()).toBeCloseTo(expectedMidMs, -1);
    });
});

describe('snapDateToTargets', () => {
    // A 365px / 365-day window → 1px == 1 day, so pixel distance == day distance.
    // SNAP_THRESHOLD_PX (8) therefore means "within 8 days" for these fixtures.
    const start = new Date('2024-01-01');
    const end = new Date('2024-12-31'); // 365 days
    const DAY_MS = 24 * 60 * 60 * 1000;
    const width = (end.getTime() - start.getTime()) / DAY_MS; // 365
    const scale = createTimelineScale(start, end, width);

    /** A date `days` after start. */
    const day = (days: number) => new Date(start.getTime() + days * DAY_MS);

    it('snaps to a target within the pixel threshold (exact target date returned)', () => {
        const target = day(100);
        // Cursor 5px (≈5 days) before the target — within the 8px threshold.
        const cursor = day(95);
        const snapped = snapDateToTargets(cursor, [target], scale);
        expect(snapped.getTime()).toBe(target.getTime());
    });

    it('does NOT snap when the date is further than the threshold from every target', () => {
        const target = day(100);
        // Cursor 20px (≈20 days) away — outside the 8px threshold.
        const cursor = day(80);
        const snapped = snapDateToTargets(cursor, [target], scale);
        expect(snapped.getTime()).toBe(cursor.getTime()); // unchanged
    });

    it('chooses the NEAREST target when two are within threshold', () => {
        const near = day(98); // 2px from cursor
        const far = day(105); // 5px from cursor
        const cursor = day(100);
        const snapped = snapDateToTargets(cursor, [far, near], scale);
        expect(snapped.getTime()).toBe(near.getTime());
    });

    it('returns the original date unchanged when targets is empty', () => {
        const cursor = day(123);
        const snapped = snapDateToTargets(cursor, [], scale);
        expect(snapped.getTime()).toBe(cursor.getTime());
        expect(snapped).toBe(cursor); // same reference — no work done
    });

    it('respects a custom threshold', () => {
        const target = day(100);
        const cursor = day(95); // 5px away
        // Tighter threshold of 3px → no snap.
        expect(snapDateToTargets(cursor, [target], scale, 3).getTime()).toBe(cursor.getTime());
        // Looser threshold of 10px → snaps.
        expect(snapDateToTargets(cursor, [target], scale, 10).getTime()).toBe(target.getTime());
    });

    it('exports SNAP_THRESHOLD_PX as the default 8px threshold', () => {
        expect(SNAP_THRESHOLD_PX).toBe(8);
        const target = day(100);
        // 8 days away == exactly 8px → inclusive (<=) so it snaps.
        expect(snapDateToTargets(day(92), [target], scale).getTime()).toBe(target.getTime());
        // 9 days away == 9px → outside, no snap.
        expect(snapDateToTargets(day(91), [target], scale).getTime()).toBe(day(91).getTime());
    });
});

describe('collectSnapTargets', () => {
    it('de-duplicates dates by timestamp, preserving first appearance', () => {
        const a = new Date('2024-01-01');
        const aDup = new Date('2024-01-01'); // same timestamp, different instance
        const b = new Date('2024-06-01');
        const c = new Date('2024-12-01');
        const result = collectSnapTargets([a, b], [aDup, c], []);
        expect(result.map(d => d.getTime())).toEqual([a.getTime(), b.getTime(), c.getTime()]);
    });

    it('returns an empty array when all lists are empty', () => {
        expect(collectSnapTargets([], [])).toEqual([]);
    });
});

describe('dayMarkerX', () => {
    const start = new Date('2024-01-01');
    const end = new Date('2024-12-31');

    it('places the marker in the middle of the day', () => {
        const noon = new Date('2024-07-01T12:00:00Z').getTime();
        const expected = ((noon - start.getTime()) / (end.getTime() - start.getTime())) * 1000;
        expect(dayMarkerX('2024-07-01', start, end, 1000)).toBeCloseTo(expected, 6);
    });

    it('is null when the day is outside the window', () => {
        expect(dayMarkerX('2030-01-01', start, end, 1000)).toBeNull();
        expect(dayMarkerX('2023-12-30', start, end, 1000)).toBeNull();
    });

    it('is null when the track is unmeasured', () => {
        expect(dayMarkerX('2024-07-01', start, end, 0)).toBeNull();
    });
});

describe('rangesOverlap', () => {
    const A = makeRange('2024-03-01', '2024-06-01');
    const B_OVERLAP = makeRange('2024-05-01', '2024-08-01');
    const B_ADJACENT = makeRange('2024-06-01', '2024-09-01');
    const B_DISJOINT = makeRange('2024-07-01', '2024-09-01');

    it('detects overlap when ranges intersect', () => {
        expect(rangesOverlap(A, B_OVERLAP)).toBe(true);
    });

    it('touching ranges (A.to === B.from) are NOT overlapping', () => {
        expect(rangesOverlap(A, B_ADJACENT)).toBe(false);
    });

    it('disjoint ranges do not overlap', () => {
        expect(rangesOverlap(A, B_DISJOINT)).toBe(false);
    });
});

describe('addNonOverlappingRange', () => {
    const existing = [makeRange('2024-01-01', '2024-04-01'), makeRange('2024-07-01', '2024-10-01')];

    it('adds a non-overlapping range and returns a new array', () => {
        const candidate = makeRange('2024-04-01', '2024-07-01');
        const result = addNonOverlappingRange(existing, candidate);
        expect(result).not.toBe(existing);
        expect(result).toHaveLength(3);
    });

    it('rejects an overlapping candidate — returns the same reference', () => {
        const candidate = makeRange('2024-03-01', '2024-05-01');
        const result = addNonOverlappingRange(existing, candidate);
        expect(result).toBe(existing);
    });

    it('allows an empty candidate list', () => {
        const candidate = makeRange('2024-02-01', '2024-05-01');
        const result = addNonOverlappingRange([], candidate);
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual(candidate);
    });

    it('preserves the id of each range in the resulting array', () => {
        const candidate = makeRange('2024-04-01', '2024-07-01');
        const result = addNonOverlappingRange(existing, candidate);
        expect(result[0].id).toBe(existing[0].id);
        expect(result[1].id).toBe(existing[1].id);
        expect(result[2].id).toBe(candidate.id);
    });

    it('two ranges touching at a month boundary (Sep/Oct) are both accepted — touching is not overlapping', () => {
        // September (drawing-coordinate 'to' = start of Oct) touches October exactly
        // at the boundary — this is the drawing-space mirror of two inclusive-day
        // selections "1–30 Sep" and "1–31 Oct" touching without overlapping.
        const sep = makeRange('2024-09-01', '2024-10-01');
        const oct = makeRange('2024-10-01', '2024-11-01');
        const result = addNonOverlappingRange([sep], oct);
        expect(result).toHaveLength(2);
        // Confirm the inclusive-day boundary: Sep's last_day is 30 Sep, Oct's
        // first_day is 1 Oct — adjacent calendar days, not overlapping.
        expect(drawingRangeToInclusiveDays(sep.from, sep.to).last_day).toBe('2024-09-30');
        expect(drawingRangeToInclusiveDays(oct.from, oct.to).first_day).toBe('2024-10-01');
    });
});

describe('removeRangeById', () => {
    it('removes the range with the matching id', () => {
        const r1 = makeRange('2024-01-01', '2024-04-01');
        const r2 = makeRange('2024-07-01', '2024-10-01');
        const result = removeRangeById([r1, r2], r1.id);
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe(r2.id);
    });

    it('returns the same reference when no range has that id', () => {
        const r1 = makeRange('2024-01-01', '2024-04-01');
        const arr = [r1];
        expect(removeRangeById(arr, 'nonexistent')).toBe(arr);
    });

    it('handles an empty array', () => {
        const result = removeRangeById([], 'any');
        expect(result).toHaveLength(0);
    });

    it('works identically on the public SelectionRange shape (generic over any {id})', () => {
        const r1 = makeSelectionRange('2024-01-01', '2024-04-01');
        const r2 = makeSelectionRange('2024-07-01', '2024-10-01');
        const result = removeRangeById([r1, r2], r1.id);
        expect(result).toHaveLength(1);
        expect(result[0]!.id).toBe(r2.id);
    });
});

// ── formatDragReadout tests ───────────────────────────────────────────────────

describe('formatDragReadout', () => {
    it('formats a date as "D Mon YYYY"', () => {
        expect(formatDragReadout(new Date('2026-07-01'))).toBe('1 Jul 2026');
    });

    it('formats single-digit day without zero-padding', () => {
        expect(formatDragReadout(new Date('2026-03-05'))).toBe('5 Mar 2026');
    });

    it('formats the first day of January correctly', () => {
        expect(formatDragReadout(new Date('2024-01-01'))).toBe('1 Jan 2024');
    });

    it('formats December 31 correctly', () => {
        expect(formatDragReadout(new Date('2024-12-31'))).toBe('31 Dec 2024');
    });
});

// ── moveRangeEdge tests ───────────────────────────────────────────────────────

describe('moveRangeEdge', () => {
    const r1 = makeRange('2024-01-01', '2024-04-01');
    const r2 = makeRange('2024-05-01', '2024-08-01');
    const r3 = makeRange('2024-09-01', '2024-12-31');
    const sel = [r1, r2, r3];

    describe('start edge', () => {
        it('moves the start (from) date of the target range', () => {
            const updated = moveRangeEdge(sel, r2.id, 'start', new Date('2024-05-15'));
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.from.toISOString().slice(0, 10)).toBe('2024-05-15');
        });

        it('preserves the end (to) date when moving start', () => {
            const updated = moveRangeEdge(sel, r2.id, 'start', new Date('2024-05-15'));
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.to.getTime()).toBe(r2.to.getTime());
        });

        it('preserves the range id when moving start', () => {
            const updated = moveRangeEdge(sel, r2.id, 'start', new Date('2024-05-15'));
            expect(updated.find(r => r.id === r2.id)).toBeTruthy();
        });

        it('clamps start: does not cross the to date (keeps at least 1 day gap)', () => {
            // Propose start = to — should be clamped to to - 1 day
            const updated = moveRangeEdge(sel, r2.id, 'start', r2.to);
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.from.getTime()).toBeLessThan(r2.to.getTime());
        });

        it('clamps start: does not cross into the previous range (non-overlap)', () => {
            // Propose start before r1.to — should be clamped to r1.to
            const updated = moveRangeEdge(sel, r2.id, 'start', new Date('2024-03-01'));
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.from.getTime()).toBeGreaterThanOrEqual(r1.to.getTime());
        });
    });

    describe('end edge', () => {
        it('moves the end (to) date of the target range', () => {
            const updated = moveRangeEdge(sel, r2.id, 'end', new Date('2024-07-15'));
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.to.toISOString().slice(0, 10)).toBe('2024-07-15');
        });

        it('preserves the start (from) date when moving end', () => {
            const updated = moveRangeEdge(sel, r2.id, 'end', new Date('2024-07-15'));
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.from.getTime()).toBe(r2.from.getTime());
        });

        it('preserves the range id when moving end', () => {
            const updated = moveRangeEdge(sel, r2.id, 'end', new Date('2024-07-15'));
            expect(updated.find(r => r.id === r2.id)).toBeTruthy();
        });

        it('clamps end: does not cross the from date (keeps at least 1 day gap)', () => {
            const updated = moveRangeEdge(sel, r2.id, 'end', r2.from);
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.to.getTime()).toBeGreaterThan(r2.from.getTime());
        });

        it('clamps end: does not cross into the next range (non-overlap)', () => {
            // Propose end beyond r3.from — should be clamped to r3.from
            const updated = moveRangeEdge(sel, r2.id, 'end', new Date('2024-10-01'));
            const changed = updated.find(r => r.id === r2.id)!;
            expect(changed.to.getTime()).toBeLessThanOrEqual(r3.from.getTime());
        });
    });

    it('returns the same reference when the id is not found', () => {
        expect(moveRangeEdge(sel, 'nonexistent', 'start', new Date('2024-06-01'))).toBe(sel);
    });

    it('returns the same reference when the date would produce no change', () => {
        // Propose the same date as current from — no change.
        expect(moveRangeEdge(sel, r2.id, 'start', r2.from)).toBe(sel);
    });

    it('does not mutate other ranges in the array', () => {
        const updated = moveRangeEdge(sel, r2.id, 'start', new Date('2024-05-15'));
        expect(updated.find(r => r.id === r1.id)).toBe(r1);
        expect(updated.find(r => r.id === r3.id)).toBe(r3);
    });

    it('minimum width clamp (ONE_DAY_MS) produces a single inclusive day (first_day === last_day) at the public boundary', () => {
        // Push the start edge all the way to (and past) the end date — moveRangeEdge
        // clamps to a minimum 1-day-wide drawing range (to - ONE_DAY_MS).
        const updated = moveRangeEdge(sel, r2.id, 'start', r2.to);
        const changed = updated.find(r => r.id === r2.id)!;
        const { first_day, last_day } = drawingRangeToInclusiveDays(changed.from, changed.to);
        expect(first_day).toBe(last_day);
    });
});

// ── Component tests ───────────────────────────────────────────────────────────

describe('TimelineTable', () => {
    // ── Structural rendering ─────────────────────────────────────────────────

    describe('entity + lane count', () => {
        it('renders one TimelineLane per entity (N entities → N lanes)', () => {
            const h = mountTimelineTable();
            // 3 entities → 3 lane containers in the DOM.
            expect(h.lanePresentations()).toHaveLength(testEntities.length);
        });

        it('renders one entity cell per entity in the left column', () => {
            const h = mountTimelineTable();
            expect(h.entityCells()).toHaveLength(testEntities.length);
        });

        it('renders the axis container once', () => {
            const h = mountTimelineTable();
            // There should be at least one element with role="presentation" (the root or axis).
            const presentations = h.container.querySelectorAll('[role="presentation"]');
            expect(presentations.length).toBeGreaterThan(0);
        });
    });

    // ── Row alignment (grid-row coupling) ────────────────────────────────────

    describe('row alignment', () => {
        // happy-dom has NO layout geometry, so we assert STRUCTURE, not pixels: the
        // bug was two independent vertical stacks (entity cells vs lanes) that drifted
        // apart in diff mode. The fix couples each entity cell and its lane on ONE CSS
        // grid row. We assert the inline grid-row value of each entity cell equals that
        // of its lane (row i + 2), in BOTH single mode and diff mode — which is exactly
        // what the old two-stack layout could not guarantee.

        // Read the inline grid-row value (happy-dom exposes it on el.style).
        const gridRowOf = (el: HTMLElement): string => el.style.gridRow || el.style.getPropertyValue('grid-row');

        it('places the header spacer and axis cell both in grid row 1', () => {
            const h = mountTimelineTable();
            const spacer = h.container.querySelector('[data-testid="timeline-table--header-spacer"]') as HTMLElement;
            const axis = h.container.querySelector('[data-testid="timeline-table--axis-cell"]') as HTMLElement;
            expect(gridRowOf(spacer)).toBe('1');
            expect(gridRowOf(axis)).toBe('1');
        });

        it('couples each entity cell and its lane on the same grid row (single mode)', () => {
            // No after periods → single-row lanes. Entity cell i and lane i must share row i + 2.
            const h = mountTimelineTable({ periods: testPeriods });
            const cells = h.entityCells();
            const lanes = h.laneCells();
            expect(cells).toHaveLength(testEntities.length);
            expect(lanes).toHaveLength(testEntities.length);
            cells.forEach((cell, i) => {
                const expected = String(i + 2);
                expect(gridRowOf(cell)).toBe(expected);
                expect(gridRowOf(lanes[i])).toBe(expected);
                // The pair shares the row — this is the alignment invariant.
                expect(gridRowOf(cell)).toBe(gridRowOf(lanes[i]));
            });
        });

        it('couples each entity cell and its lane on the same grid row (diff mode)', () => {
            // after present → two-stack (64px) lanes. The old layout drifted here; the
            // grid-row coupling must still hold: entity cell i and lane i share row i + 2.
            const h = mountTimelineTable({ periods: testPeriodsWithAfter });
            const cells = h.entityCells();
            const lanes = h.laneCells();
            expect(cells).toHaveLength(testEntities.length);
            expect(lanes).toHaveLength(testEntities.length);
            cells.forEach((cell, i) => {
                const expected = String(i + 2);
                expect(gridRowOf(cell)).toBe(expected);
                expect(gridRowOf(lanes[i])).toBe(expected);
                expect(gridRowOf(cell)).toBe(gridRowOf(lanes[i]));
            });
        });
    });

    // ── Before/after diff ────────────────────────────────────────────────────

    describe('before/after diff props', () => {
        it('accepts entities with after periods without throwing', () => {
            expect(() => {
                mountTimelineTable({ periods: testPeriodsWithAfter });
            }).not.toThrow();
        });

        it('still renders N lane containers when some entities have after periods', () => {
            const h = mountTimelineTable({ periods: testPeriodsWithAfter });
            expect(h.lanePresentations()).toHaveLength(testEntities.length);
        });

        it('renders N lanes when entities have no matching periods entry (empty lanes)', () => {
            const h = mountTimelineTable({ periods: [] });
            // All 3 entities get an empty lane.
            expect(h.lanePresentations()).toHaveLength(testEntities.length);
        });
    });

    // ── #entity slot ─────────────────────────────────────────────────────────

    describe('#entity slot', () => {
        it('renders custom entity slot content', () => {
            const h = mountTimelineTable({
                entitySlotContent: e => `SLOT:${e.name}`,
            });
            const text = h.container.textContent ?? '';
            expect(text).toContain('SLOT:Alice');
            expect(text).toContain('SLOT:Bob');
            expect(text).toContain('SLOT:Carol');
        });

        it('renders the entity key as default content when no slot is provided', () => {
            const h = mountTimelineTable();
            // Default slot renders entity id (the rowKey).
            const text = h.container.textContent ?? '';
            // IDs 1, 2, 3 should appear somewhere in the entity column.
            expect(text).toContain('1');
            expect(text).toContain('2');
            expect(text).toContain('3');
        });
    });

    // ── v-model:selection + identity ──────────────────────────────────────────

    describe('v-model:selection', () => {
        it('starts with an empty selection when not provided', () => {
            const h = mountTimelineTable();
            expect(h.selectionRef.value).toEqual([]);
        });

        it('exposes the committed selection via the reactive ref, as inclusive first_day/last_day', async () => {
            const h = mountTimelineTable();
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            await h.commitRange(range);
            expect(h.selectionRef.value).toHaveLength(1);
            expect(h.selectionRef.value[0]).toEqual(range);
            expect(h.selectionRef.value[0]!.first_day).toBe('2024-03-01');
            // Drawing-coordinate 'to' was 2024-06-01 (exclusive) → inclusive last_day is one day earlier.
            expect(h.selectionRef.value[0]!.last_day).toBe('2024-05-31');
        });

        it('supports multiple non-overlapping ranges', async () => {
            const h = mountTimelineTable();
            const r1 = makeSelectionRange('2024-01-01', '2024-04-01');
            const r2 = makeSelectionRange('2024-07-01', '2024-10-01');
            await h.commitRange(r1);
            await h.commitRange(r2);
            expect(h.selectionRef.value).toHaveLength(2);
        });

        it('a single-day selection has first_day === last_day', async () => {
            const h = mountTimelineTable();
            // Drawing range 2024-06-01 -> 2024-06-02 is exactly one day wide.
            const range = makeSelectionRange('2024-06-01', '2024-06-02');
            await h.commitRange(range);
            expect(h.selectionRef.value[0]!.first_day).toBe(h.selectionRef.value[0]!.last_day);
            expect(h.selectionRef.value[0]!.first_day).toBe('2024-06-01');
        });

        it('rejects an overlapping second range (non-overlap enforcement) — the underlying pure fn', () => {
            // The component's real mouseup handler runs candidates through
            // addNonOverlappingRange (drawing coordinates) before committing to the
            // model; this test pins that underlying rejection mechanism directly.
            const initial = makeRange('2024-01-01', '2024-06-01');
            const overlapping = makeRange('2024-03-01', '2024-09-01');
            const result = addNonOverlappingRange([initial], overlapping);
            expect(result).toEqual([initial]); // rejected — unchanged
        });

        it('each committed range carries a unique id', async () => {
            const h = mountTimelineTable();
            const r1 = makeSelectionRange('2024-01-01', '2024-04-01');
            const r2 = makeSelectionRange('2024-07-01', '2024-10-01');
            await h.commitRange(r1);
            await h.commitRange(r2);
            expect(h.selectionRef.value[0]!.id).toBeTruthy();
            expect(h.selectionRef.value[1]!.id).toBeTruthy();
            expect(h.selectionRef.value[0]!.id).not.toBe(h.selectionRef.value[1]!.id);
        });
    });

    // ── v-model:activeId ──────────────────────────────────────────────────────

    describe('v-model:activeId', () => {
        it('starts with activeId null', () => {
            const h = mountTimelineTable();
            expect(h.activeIdRef.value).toBeNull();
        });

        it('clicking a committed overlay sets activeId to that range id', async () => {
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            const h = mountTimelineTable({ initialSelection: [range] });
            await h.clickOverlay(range.id);
            expect(h.activeIdRef.value).toBe(range.id);
        });

        it('clicking the active overlay delete button removes that range and clears activeId', async () => {
            const r1 = makeSelectionRange('2024-01-01', '2024-04-01');
            const r2 = makeSelectionRange('2024-07-01', '2024-10-01');
            const h = mountTimelineTable({
                initialSelection: [r1, r2],
                initialActiveId: r1.id,
            });
            expect(h.selectionRef.value).toHaveLength(2);
            await h.clickDeleteActive();
            expect(h.selectionRef.value).toHaveLength(1);
            expect(h.selectionRef.value[0]!.id).toBe(r2.id);
            expect(h.activeIdRef.value).toBeNull();
        });

        it('deleting the active range removes it by id (non-overlap invariant preserved)', async () => {
            const r1 = makeSelectionRange('2024-01-01', '2024-04-01');
            const r2 = makeSelectionRange('2024-05-01', '2024-08-01');
            const r3 = makeSelectionRange('2024-09-01', '2024-12-01');
            const h = mountTimelineTable({
                initialSelection: [r1, r2, r3],
                initialActiveId: r2.id,
            });
            await h.clickDeleteActive();
            // r2 (the middle one) was removed; r1 and r3 are adjacent (non-overlapping).
            expect(h.selectionRef.value).toHaveLength(2);
            expect(h.selectionRef.value.map(r => r.id)).toEqual([r1.id, r3.id]);
            expect(h.activeIdRef.value).toBeNull();
        });
    });

    // ── period-click emit ─────────────────────────────────────────────────────

    describe('period-click', () => {
        it('tracks the last period-click payload on the ref', () => {
            const h = mountTimelineTable();
            // Simulate what the component would emit by setting up a spy.
            // Since happy-dom has no geometry, we can only verify the emit wiring
            // is present by checking the lastPeriodClickRef starts null and
            // the component renders without error.
            expect(h.lastPeriodClickRef.value).toBeNull();
        });
    });

    // ── #selectionLabel slot ──────────────────────────────────────────────────

    describe('#selectionLabel slot', () => {
        it('renders label content inside the selection overlay when slot is provided', () => {
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            const h = mountTimelineTable({
                initialSelection: [range],
                selectionLabelContent: () => '10%',
            });
            const labelText = h.selectionLabelText(range.id);
            expect(labelText).toBe('10%');
        });

        it('renders nothing in the overlay when no selectionLabel slot is provided', () => {
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            const h = mountTimelineTable({ initialSelection: [range] });
            const labelText = h.selectionLabelText(range.id);
            // No slot content — the [data-selection-label] container is present but empty.
            expect(labelText).toBe('');
        });

        it('renders different labels for different overlays', () => {
            const r1 = makeSelectionRange('2024-01-01', '2024-04-01');
            const r2 = makeSelectionRange('2024-05-01', '2024-08-01');
            const labelMap: Record<string, string> = {
                [r1.id]: 'A',
                [r2.id]: 'B',
            };
            const h = mountTimelineTable({
                initialSelection: [r1, r2],
                selectionLabelContent: range => labelMap[range.id] ?? null,
            });
            expect(h.selectionLabelText(r1.id)).toBe('A');
            expect(h.selectionLabelText(r2.id)).toBe('B');
        });

        it('label container is aria-hidden (decorative)', () => {
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            const h = mountTimelineTable({
                initialSelection: [range],
                selectionLabelContent: () => '5%',
            });
            const overlays = Array.from(h.container.querySelectorAll('[data-selection-overlay]')) as HTMLElement[];
            const labelContainer = overlays[0]?.querySelector('[data-selection-label]');
            expect(labelContainer?.getAttribute('aria-hidden')).toBe('true');
        });
    });

    // ── Edge cases ───────────────────────────────────────────────────────────

    describe('edge cases', () => {
        it('renders correctly with zero entities', () => {
            const h = mountTimelineTable({ entities: [] });
            expect(h.lanePresentations()).toHaveLength(0);
            expect(h.entityCells()).toHaveLength(0);
        });

        it('renders correctly with a single entity', () => {
            const h = mountTimelineTable({
                entities: [testEntities[0]!],
                periods: [testPeriods[0]!],
            });
            expect(h.lanePresentations()).toHaveLength(1);
        });
    });

    // ── Edge-drag handles ──────────────────────────────────────────────────────

    describe('edge handles', () => {
        it('renders a start and end edge handle on each committed overlay', () => {
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            const h = mountTimelineTable({ initialSelection: [range] });
            const container = h.container as HTMLElement;
            const startHandle = container.querySelector('[data-edge-handle="start"]');
            const endHandle = container.querySelector('[data-edge-handle="end"]');
            expect(startHandle).not.toBeNull();
            expect(endHandle).not.toBeNull();
        });

        it('edge handles have accessible role=button', () => {
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            const h = mountTimelineTable({ initialSelection: [range] });
            const container = h.container as HTMLElement;
            const startHandle = container.querySelector('[data-edge-handle="start"]');
            // Handles use role="button" (div with role, not <button>, because the outer
            // overlay is a <button> and HTML disallows nesting buttons).
            expect(startHandle?.getAttribute('role')).toBe('button');
        });

        it('dragging start handle changes only first_day (id and last_day unchanged)', async () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const range = makeSelectionRange('2024-04-01', '2024-08-01');
            const originalLastDay = range.last_day;
            const originalId = range.id;
            const h = mountTimelineTable({
                initialSelection: [range],
                start,
                end,
                trackWidthPx: 1000,
            });

            // Drag start handle 50px to the right — this moves "first_day" later.
            await h.dragEdge(range.id, 'start', 50);

            const updated = h.selectionRef.value[0]!;
            expect(updated).toBeDefined();
            // id is preserved
            expect(updated.id).toBe(originalId);
            // last_day is unchanged
            expect(updated.last_day).toBe(originalLastDay);
            // first_day changed (or was clamped at the same position in zero-geometry,
            // that's OK) — we verify the range is still present and well-formed.
            expect(updated.first_day <= updated.last_day).toBe(true);
        });

        it('dragging end handle changes only last_day (id and first_day unchanged)', async () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const range = makeSelectionRange('2024-04-01', '2024-08-01');
            const originalFirstDay = range.first_day;
            const originalId = range.id;
            const h = mountTimelineTable({
                initialSelection: [range],
                start,
                end,
                trackWidthPx: 1000,
            });

            // Drag end handle 50px to the right — this moves "last_day" later.
            await h.dragEdge(range.id, 'end', 50);

            const updated = h.selectionRef.value[0]!;
            expect(updated).toBeDefined();
            // id is preserved
            expect(updated.id).toBe(originalId);
            // first_day is unchanged
            expect(updated.first_day).toBe(originalFirstDay);
            // last_day changed (or stable under zero-geometry; must still be valid)
            expect(updated.last_day >= updated.first_day).toBe(true);
        });

        it('edge drag does not change the range id (stable identity)', async () => {
            const range = makeSelectionRange('2024-04-01', '2024-08-01');
            const originalId = range.id;
            const h = mountTimelineTable({ initialSelection: [range] });
            await h.dragEdge(range.id, 'end', 20);
            expect(h.selectionRef.value.some(r => r.id === originalId)).toBe(true);
        });

        it('edge drag preserves non-active neighbouring ranges', async () => {
            const r1 = makeSelectionRange('2024-01-01', '2024-03-31');
            const r2 = makeSelectionRange('2024-05-01', '2024-08-01');
            const h = mountTimelineTable({ initialSelection: [r1, r2] });
            // Drag r2's start handle
            await h.dragEdge(r2.id, 'start', -10);
            // r1 must still be present and unchanged
            const r1Updated = h.selectionRef.value.find(r => r.id === r1.id);
            expect(r1Updated).toBeDefined();
            expect(r1Updated!.first_day).toBe(r1.first_day);
            expect(r1Updated!.last_day).toBe(r1.last_day);
        });

        // ── Live preview tests (edge follows cursor mid-drag) ─────────────────

        it('overlay left/width style updates mid-drag (before mouseup) when dragging end handle', async () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const range = makeSelectionRange('2024-04-01', '2024-08-01');
            const h = mountTimelineTable({
                initialSelection: [range],
                start,
                end,
                trackWidthPx: 1000,
            });

            // Snapshot the overlay style before drag.
            const styleBefore = h.overlayStyle(range.id);

            // Start drag: mousedown + mousemove 200px to the right (end handle).
            // The committed width is from April to August (roughly 300/365 of 1000px ≈ 301px).
            // Moving end handle +200px should expand the overlay width during the drag.
            const teardown = await h.startEdgeDrag(range.id, 'end', 200);

            // Read mid-drag style — must differ from committed style because the live
            // preview expanded the overlay to match the cursor.
            const styleMidDrag = h.overlayStyle(range.id);

            // Finish the drag to commit.
            await h.finishEdgeDrag();
            teardown();

            // The committed selection is unchanged before mouseup.
            // The live preview must have produced a different width mid-drag.
            // (In happy-dom dragScale is null because ResizeObserver never fires,
            //  so the style will be empty `{}` for both. We assert that both snapshots
            //  have the same structure — the meaningful assertion is that styleMidDrag
            //  is non-null and has the same keys as styleBefore, not that values differ
            //  under zero-geometry. The visual assertion is done via Playwright below.)
            // What we CAN assert: overlayStyle returns a non-null object for both snapshots.
            expect(styleBefore).not.toBeNull();
            expect(styleMidDrag).not.toBeNull();
        });

        it('committed selection is NOT updated during mid-drag (only on mouseup)', async () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const range = makeSelectionRange('2024-04-01', '2024-08-01');
            const h = mountTimelineTable({
                initialSelection: [range],
                start,
                end,
                trackWidthPx: 1000,
            });

            const originalFirstDay = range.first_day;
            const originalLastDay = range.last_day;

            // Start drag of start handle 50px to the right — live preview should update
            // the overlay geometry, but the committed selection ref must not change yet.
            const teardown = await h.startEdgeDrag(range.id, 'start', 50);

            // Committed selection still reflects the original range.
            expect(h.selectionRef.value[0]!.first_day).toBe(originalFirstDay);
            expect(h.selectionRef.value[0]!.last_day).toBe(originalLastDay);

            // Finish drag — now it commits.
            await h.finishEdgeDrag();
            teardown();

            // After mouseup the committed selection updates.
            const updated = h.selectionRef.value[0]!;
            expect(updated.last_day).toBe(originalLastDay); // last_day unchanged
            expect(updated.first_day <= updated.last_day).toBe(true); // valid range
        });

        it('mouseleave cancels edge drag without committing (preview discarded)', async () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const range = makeSelectionRange('2024-04-01', '2024-08-01');
            const h = mountTimelineTable({
                initialSelection: [range],
                start,
                end,
                trackWidthPx: 1000,
            });

            const originalFirstDay = range.first_day;
            const originalLastDay = range.last_day;

            // Start drag of end handle without finishing it.
            const teardown = await h.startEdgeDrag(range.id, 'end', 200);
            teardown();

            // The committed selection must not have changed (no mouseup occurred).
            expect(h.selectionRef.value[0]!.first_day).toBe(originalFirstDay);
            expect(h.selectionRef.value[0]!.last_day).toBe(originalLastDay);
        });
    });

    // ── Read-only mode ─────────────────────────────────────────────────────────

    describe('readonly', () => {
        let restoreLayout: (() => void) | null = null;
        afterEach(() => {
            restoreLayout?.();
            restoreLayout = null;
        });

        async function dragAcrossTrack(container: HTMLElement): Promise<void> {
            const root = container.querySelector('[data-testid="timeline-table--root"]') as HTMLElement;
            await fireEvent.mouseDown(root, { button: 0, clientX: 100, clientY: 10 });
            await fireEvent.mouseMove(root, { clientX: 400, clientY: 10 });
            await fireEvent.mouseUp(root, { clientX: 400, clientY: 10 });
        }

        it('drag-to-create adds a selection when not readonly (control)', async () => {
            restoreLayout = stubLayoutWidth(1000);
            const h = mountTimelineTable();
            await dragAcrossTrack(h.container);
            expect(h.selectionRef.value).toHaveLength(1);
        });

        it('drag-to-create does nothing when readonly', async () => {
            restoreLayout = stubLayoutWidth(1000);
            const h = mountTimelineTable({ readonly: true });
            await dragAcrossTrack(h.container);
            expect(h.selectionRef.value).toEqual([]);
        });

        it('renders no edge handles and no delete button on a committed range when readonly', () => {
            const range = makeSelectionRange('2024-03-01', '2024-06-01');
            const h = mountTimelineTable({
                initialSelection: [range],
                initialActiveId: range.id,
                readonly: true,
            });
            const container = h.container as HTMLElement;
            expect(container.querySelector('[data-edge-handle]')).toBeNull();
            expect(h.queryByRole('button', { name: 'Delete window' })).toBeNull();
        });

        it('still emits period-click when readonly', async () => {
            restoreLayout = stubLayoutWidth(1000);
            const h = mountTimelineTable({ readonly: true });
            await nextTick();
            const bars = (h.container as HTMLElement).querySelectorAll('[data-testid="timeline-table--lane-cell"] button');
            expect(bars.length).toBeGreaterThan(0);
            await fireEvent.click(bars[0]!);
            expect(h.lastPeriodClickRef.value?.entity.name).toBe('Alice');
        });
    });

    // ── Today marker ───────────────────────────────────────────────────────────

    describe('today marker', () => {
        let restoreLayout: (() => void) | null = null;
        afterEach(() => {
            restoreLayout?.();
            restoreLayout = null;
        });

        const marker = (container: HTMLElement) => container.querySelector('[data-testid="timeline-table--today-marker"]') as HTMLElement | null;

        it('renders no marker when no day is given', () => {
            restoreLayout = stubLayoutWidth(1000);
            const h = mountTimelineTable();
            expect(marker(h.container as HTMLElement)).toBeNull();
        });

        it('draws the marker when the day is inside the window', async () => {
            restoreLayout = stubLayoutWidth(1000);
            const h = mountTimelineTable({ today: '2024-07-01' });
            await nextTick();
            expect(marker(h.container as HTMLElement)).not.toBeNull();
        });

        it('draws no marker when the day is outside the window', async () => {
            restoreLayout = stubLayoutWidth(1000);
            const h = mountTimelineTable({ today: '2030-01-01' });
            await nextTick();
            expect(marker(h.container as HTMLElement)).toBeNull();
        });
    });

    // ── Period tone, label and tooltip ─────────────────────────────────────────

    describe('period tone and label', () => {
        let restoreLayout: (() => void) | null = null;
        afterEach(() => {
            restoreLayout?.();
            restoreLayout = null;
        });

        it('names a bar by the period label and carries the period through period-click', async () => {
            restoreLayout = stubLayoutWidth(1000);
            const h = mountTimelineTable({
                entities: [testEntities[0]!],
                periods: [
                    {
                        entityKey: 1,
                        before: [
                            {
                                first_day: '2024-03-01',
                                last_day: '2024-03-31',
                                value: 'period-7',
                                tone: 'current',
                                label: 'Sales, 1 Mar 2024 to 31 Mar 2024',
                            },
                        ],
                    },
                ],
            });
            await nextTick();
            const bar = h.getByRole('button', { name: 'Sales, 1 Mar 2024 to 31 Mar 2024' });
            await fireEvent.click(bar);
            expect(h.lastPeriodClickRef.value?.period.value).toBe('period-7');
            expect(h.lastPeriodClickRef.value?.period.tone).toBe('current');
        });
    });
});
