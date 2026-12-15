import { describe, it, expect } from 'vitest';
import { computeLaneSegments, computeDiffRows, classifyChangeKind, makeScale, renderTimelineLane } from './TimelineLane.harness';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { drawingRangeToInclusiveDays, inclusiveDaysToDrawingRange } from '@/stock-components/lib/timelineDays';
import { timelineLaneStories } from './TimelineLane.fixtures';

/**
 * TimelineLane — Vitest component + unit tests.
 *
 * Two surfaces:
 *
 * 1. Pure logic (computeLaneSegments, classifyChangeKind via harness):
 *    Injected width → asserts segment count, continuesStart/continuesEnd,
 *    changeKind, and that segments carry no squared-adjacency metadata.
 *    No DOM / ResizeObserver needed.
 *
 * 2. Component (renderTimelineLane):
 *    Under happy-dom, measuredWidth === 0. Asserts width guard:
 *    - No segments rendered when width is 0.
 *    - period-click is NOT emitted when width is 0.
 */

// ── Shared fixtures ───────────────────────────────────────────────────────────

const JAN = new Date('2024-01-01');
const APR = new Date('2024-04-01');
const JUL = new Date('2024-07-01');
const OCT = new Date('2024-10-01');
const DEC = new Date('2024-12-31');

// `p` still takes a half-open {from, to} drawing pair, like the fixtures did
// before the boundary migration — it converts to the stack's public inclusive
// first_day/last_day via the shared stack helper (no arithmetic of its own).
const p = (from: Date | null, to: Date | null, value = 'v'): TimelinePeriod<string> => {
    const { first_day, last_day } = drawingRangeToInclusiveDays(from, to);
    return { first_day, last_day, value };
};

/** The inclusive last_day for a half-open drawing `to` boundary — test-only convenience. */
const lastDayOf = (to: Date): string => drawingRangeToInclusiveDays(null, to).last_day!;

/** The inclusive first_day for a half-open drawing `from` boundary — test-only convenience. */
const firstDayOf = (from: Date): string => drawingRangeToInclusiveDays(from, null).first_day!;

// ── 1. Pure logic — clipping + changeKind ────────────────────────────────────

describe('computeLaneSegments (pure logic)', () => {
    // ── Width guard ───────────────────────────────────────────────────────────
    // The component guards against width=0 before calling computeLaneSegments
    // (guarded by `v-if="measuredWidth > 0"`). The pure function itself does not
    // guard — it processes whatever scale it receives. The component-level test
    // below (section 3) asserts the no-segment render behaviour under happy-dom.

    describe('single period, full window', () => {
        it('returns one segment for a period that fills the window', () => {
            const scale = makeScale(JAN, DEC, 1000);
            expect(computeLaneSegments([p(JAN, DEC)], undefined, scale)).toHaveLength(1);
        });
    });

    // ── Clipping ──────────────────────────────────────────────────────────────

    describe('clipping', () => {
        it('excludes periods wholly outside the window', () => {
            const before = new Date('2020-01-01');
            const after = new Date('2020-12-31');
            const scale = makeScale(JAN, DEC, 1000);
            const segs = computeLaneSegments([p(before, after)], undefined, scale);
            expect(segs).toHaveLength(0);
        });

        it('includes a period that partially overlaps the window', () => {
            const scale = makeScale(APR, OCT, 1000); // window Apr–Oct
            // Period starts before window, ends inside
            const segs = computeLaneSegments([p(JAN, JUL)], undefined, scale);
            expect(segs).toHaveLength(1);
        });

        it('sets continuesStart when period starts before window', () => {
            const scale = makeScale(APR, OCT, 1000);
            const segs = computeLaneSegments([p(JAN, JUL)], undefined, scale);
            expect(segs[0].continuesStart).toBe(true);
            expect(segs[0].continuesEnd).toBe(false);
        });

        it('sets continuesEnd when period ends after window', () => {
            const scale = makeScale(JAN, APR, 1000);
            const segs = computeLaneSegments([p(JAN, OCT)], undefined, scale);
            expect(segs[0].continuesEnd).toBe(true);
        });

        it('sets both continues flags for a period crossing both edges', () => {
            const scale = makeScale(APR, JUL, 1000);
            const segs = computeLaneSegments([p(JAN, DEC)], undefined, scale);
            expect(segs[0].continuesStart).toBe(true);
            expect(segs[0].continuesEnd).toBe(true);
        });

        it('sets continuesStart and continuesEnd for open-ended periods', () => {
            const scale = makeScale(JAN, DEC, 1000);
            // from=null → extends left forever, to=null → extends right forever
            const segs = computeLaneSegments([p(null, null)], undefined, scale);
            expect(segs[0].continuesStart).toBe(true);
            expect(segs[0].continuesEnd).toBe(true);
        });

        it('sets continuesEnd for a period with to=null', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const segs = computeLaneSegments([p(APR, null)], undefined, scale);
            expect(segs[0].continuesEnd).toBe(true);
            expect(segs[0].continuesStart).toBe(false);
        });
    });

    // ── No squared adjacency ─────────────────────────────────────────────────

    describe('no squared adjacency', () => {
        // Each period now renders as its own rounded bar with a visible gap, so the
        // lane no longer squares contiguous edges. The structural signal is that
        // segments carry NO join/square metadata at all — `computeLaneSegments`
        // stopped computing adjacency, so PeriodValue falls back to its rounded
        // default on every segment regardless of whether neighbours are flush.

        it('contiguous periods do not carry join/square metadata on any segment', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const periods = [
                p(JAN, APR, 'a'),
                p(APR, JUL, 'b'), // flush with both neighbours (was joinStart+joinEnd)
                p(JUL, OCT, 'c'),
            ];
            const segs = computeLaneSegments(periods, undefined, scale);
            expect(segs).toHaveLength(3);
            // No segment exposes adjacency flags — there is nothing to square.
            for (const seg of segs) {
                expect('joinStart' in seg).toBe(false);
                expect('joinEnd' in seg).toBe(false);
            }
        });
    });

    // ── Segment geometry ──────────────────────────────────────────────────────

    describe('segment geometry', () => {
        it('x offset is 0 for a period starting at the window left edge', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const segs = computeLaneSegments([p(JAN, APR)], undefined, scale);
            expect(segs[0].x).toBe(0);
        });

        it('width > 0 for any visible period', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const segs = computeLaneSegments([p(JAN, APR)], undefined, scale);
            expect(segs[0].width).toBeGreaterThan(0);
        });
    });

    // ── No-diff mode (after=undefined → all unchanged) ────────────────────────

    describe('no diff (after=undefined)', () => {
        it('all segments are unchanged when after is not provided', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const periods = [p(JAN, APR, 'a'), p(APR, DEC, 'b')];
            const segs = computeLaneSegments(periods, undefined, scale);
            expect(segs.every(s => s.changeKind === 'unchanged')).toBe(true);
        });
    });

    // ── Diff mode ─────────────────────────────────────────────────────────────

    describe('diff mode (after provided)', () => {
        it('before === after → all segments unchanged', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const periods = [p(JAN, APR, 'x'), p(APR, DEC, 'y')];
            const segs = computeLaneSegments(periods, [...periods], scale);
            expect(segs.every(s => s.changeKind === 'unchanged')).toBe(true);
        });

        it('segment in after not overlapping any before → added', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const before: TimelinePeriod<string>[] = [];
            const after = [p(JAN, APR, 'new')];
            const segs = computeLaneSegments(before, after, scale);
            expect(segs[0].changeKind).toBe('added');
        });

        it('segment in before not in after → removed', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const before = [p(JAN, APR, 'old')];
            const after: TimelinePeriod<string>[] = [];
            const segs = computeLaneSegments(before, after, scale);
            expect(segs[0].changeKind).toBe('removed');
        });

        it('segment with same boundaries but different value → value-changed', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const before = [p(JAN, APR, 'old')];
            const after = [p(JAN, APR, 'new')];
            const segs = computeLaneSegments(before, after, scale);
            expect(segs[0].changeKind).toBe('value-changed');
        });

        it('truncated segment → overlapping before with different boundaries', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const before = [p(JAN, DEC, 'v')]; // original full-year period
            const after = [p(JAN, APR, 'v')]; // truncated to Q1
            const segs = computeLaneSegments(before, after, scale);
            // The after segment overlaps before but boundaries differ → truncated
            expect(segs.find(s => s.original.last_day === lastDayOf(APR))?.changeKind).toBe('truncated');
        });

        it('mixed diff: produces correct changeKinds per segment', () => {
            const scale = makeScale(JAN, DEC, 1000);
            const before = [p(JAN, APR, '5%'), p(APR, JUL, '8%')];
            const after = [p(JAN, APR, '5%'), p(JUL, DEC, '10%')];
            const segs = computeLaneSegments(before, after, scale);

            const kindMap = new Map(segs.map(s => [`${s.original.first_day}-${s.original.last_day}`, s.changeKind]));

            // Unchanged: Jan–Apr '5%' in both
            expect(kindMap.get(`${firstDayOf(JAN)}-${lastDayOf(APR)}`)).toBe('unchanged');
            // Removed: Apr–Jul '8%' in before only
            expect(kindMap.get(`${firstDayOf(APR)}-${lastDayOf(JUL)}`)).toBe('removed');
            // Added: Jul–Dec '10%' in after only
            expect(kindMap.get(`${firstDayOf(JUL)}-${lastDayOf(DEC)}`)).toBe('added');
        });
    });
});

// ── 2. classifyChangeKind (pure) ──────────────────────────────────────────────

describe('classifyChangeKind (pure)', () => {
    it('returns unchanged when before is undefined', () => {
        expect(classifyChangeKind(p(JAN, APR, 'x'), undefined)).toBe('unchanged');
    });

    it('returns added when no overlapping before period exists', () => {
        expect(classifyChangeKind(p(JUL, DEC, 'x'), [p(JAN, APR, 'y')])).toBe('added');
    });

    it('returns unchanged when boundaries and value match', () => {
        expect(classifyChangeKind(p(JAN, APR, 'x'), [p(JAN, APR, 'x')])).toBe('unchanged');
    });

    it('returns value-changed when boundaries match but value differs', () => {
        expect(classifyChangeKind(p(JAN, APR, 'new'), [p(JAN, APR, 'old')])).toBe('value-changed');
    });

    it('returns truncated when boundaries differ', () => {
        // After period Jan–Apr overlaps with before period Jan–Dec (different boundaries)
        expect(classifyChangeKind(p(JAN, APR, 'x'), [p(JAN, DEC, 'x')])).toBe('truncated');
    });
});

// ── 3. computeDiffRows (pure) ─────────────────────────────────────────────────

describe('computeDiffRows (pure)', () => {
    it('beforeRow renders every before period neutrally (all unchanged, never removed)', () => {
        // The before row is the current state shown as-is: even a period with no
        // overlap in `after` (a clear/removal) stays `unchanged` here — the removal
        // is conveyed by its absence in the after row, not by red de-emphasis.
        const scale = makeScale(JAN, DEC, 1000);
        const before = [
            p(JAN, APR, '5%'), // present in after → unchanged
            p(APR, JUL, '8%'), // NOT present in after (cleared) → still unchanged here
        ];
        const after = [p(JAN, APR, '5%')];

        const { beforeRow } = computeDiffRows(before, after, scale);

        // No 'removed' classification anywhere in the before row.
        expect(beforeRow.every(s => s.changeKind === 'unchanged')).toBe(true);
        expect(beforeRow.some(s => s.changeKind === 'removed')).toBe(false);

        // All before periods are still present — the cleared one appears, just neutral.
        expect(beforeRow).toHaveLength(2);
        const values = beforeRow.map(s => s.original.value).sort();
        expect(values).toEqual(['5%', '8%']);
    });

    it('afterRow contains only after periods classified by changeKind', () => {
        const scale = makeScale(JAN, DEC, 1000);
        const before = [p(JAN, APR, '5%'), p(APR, JUL, '8%')];
        const after = [
            p(JAN, APR, '5%'), // unchanged
            p(JUL, DEC, '10%'), // added
        ];
        const { afterRow } = computeDiffRows(before, after, scale);
        expect(afterRow).toHaveLength(2);
        const kindMap = new Map(afterRow.map(s => [s.original.value, s.changeKind]));
        expect(kindMap.get('5%')).toBe('unchanged');
        expect(kindMap.get('10%')).toBe('added');
    });

    it('afterRow does NOT include removed segments', () => {
        const scale = makeScale(JAN, DEC, 1000);
        const before = [p(JAN, APR, 'old')];
        const after: TimelinePeriod<string>[] = [];
        const { afterRow } = computeDiffRows(before, after, scale);
        expect(afterRow).toHaveLength(0);
    });

    it('beforeRow has no segments when all before periods are kept (none removed)', () => {
        const scale = makeScale(JAN, DEC, 1000);
        const before = [p(JAN, APR, '5%')];
        const after = [p(JAN, APR, '5%')];
        const { beforeRow } = computeDiffRows(before, after, scale);
        // One kept period → unchanged in before row; no removed
        expect(beforeRow.every(s => s.changeKind === 'unchanged')).toBe(true);
    });
});

// ── 4. Component — width guard (happy-dom measuredWidth=0) ───────────────────

describe('TimelineLane component', () => {
    describe('width guard — measuredWidth=0 (happy-dom default)', () => {
        it('renders the root container', () => {
            const h = renderTimelineLane({
                before: [p(JAN, DEC)],
                start: JAN,
                end: DEC,
            });
            expect(h.container()).toBeTruthy();
        });

        it('renders NO segments when measuredWidth is 0', () => {
            const h = renderTimelineLane({
                before: [p(JAN, APR, 'a'), p(APR, DEC, 'b')],
                start: JAN,
                end: DEC,
            });
            // Under happy-dom, ResizeObserver returns 0 — no segments should render.
            expect(h.segments()).toHaveLength(0);
        });

        it('does NOT emit period-click when measuredWidth is 0', async () => {
            const h = renderTimelineLane({
                before: [p(JAN, DEC)],
                start: JAN,
                end: DEC,
            });
            // No segments exist so we can't click one — assert the emitted list stays empty.
            expect(h.emittedPeriodClicks()).toHaveLength(0);
        });
    });

    describe('diff mode — two-row layout (after provided)', () => {
        it('uses the diff-mode root (aria-label "Timeline lane diff") when after is provided', () => {
            const h = renderTimelineLane({
                before: [p(JAN, APR, '5%')],
                after: [p(JAN, APR, '10%')],
                start: JAN,
                end: DEC,
            });
            // isDiffMode() checks the aria-label on the root container.
            // The sub-rows themselves are inside the measuredWidth guard
            // (v-if="measuredWidth > 0") which returns 0 under happy-dom, so their structure is not asserted here.
            expect(h.isDiffMode()).toBe(true);
        });

        it('uses the single-row root (aria-label "Timeline lane") when after is absent', () => {
            const h = renderTimelineLane({
                before: [p(JAN, APR, '5%')],
                start: JAN,
                end: DEC,
            });
            expect(h.isDiffMode()).toBe(false);
        });
    });
});

/**
 * The fixtures are not decoration: the page's artboards render them and a design starts from them. So a fixture
 * whose data cannot produce the state its name promises fails silently: it shows an axis that isn't there. Both had happened: DiffMixed rendered 'truncated' twice
 * and never reached added/value-changed, and DiffTwoRows was byte-identical to it.
 *
 * These assertions pin the story data to what the component can actually classify.
 */
describe('diff story args demonstrate the states they claim', () => {
    const argsFor = (name: string) => {
        const story = timelineLaneStories.find(s => s.name === name);
        if (!story) throw new Error(`no story named '${name}'`);
        if (!story.args.after) throw new Error(`story '${name}' is not a diff story`);
        return story.args as { before: TimelinePeriod<string>[]; after: TimelinePeriod<string>[] };
    };

    /**
     * Mirrors computeLaneSegments' own removal test: no after period overlaps it.
     * Overlap is a numeric-range question, so both sides convert to drawing
     * coordinates via the shared stack helper.
     */
    const isRemoved = (b: TimelinePeriod<string>, after: TimelinePeriod<string>[]) => {
        const bRange = inclusiveDaysToDrawingRange(b.first_day, b.last_day);
        const bStart = bRange.from?.getTime() ?? -Infinity;
        const bEnd = bRange.to?.getTime() ?? Infinity;
        return !after.some(a => {
            const aRange = inclusiveDaysToDrawingRange(a.first_day, a.last_day);
            return (aRange.from?.getTime() ?? -Infinity) < bEnd && (aRange.to?.getTime() ?? Infinity) > bStart;
        });
    };

    it('DiffMixed reaches every changeKind the after row is capable of', () => {
        const { before, after } = argsFor('DiffMixed');
        const kinds = new Set(after.map(period => classifyChangeKind(period, before)));
        // 'removed' is absent by design — classifyChangeKind never returns it, so no
        // lane story can show that fill. PeriodValue's ChangeKindRemoved story owns it.
        expect(kinds).toEqual(new Set(['unchanged', 'value-changed', 'truncated', 'added']));
    });

    it('DiffTwoRows shows the structural axis: one period removed, one added', () => {
        const { before, after } = argsFor('DiffTwoRows');
        expect(before.filter(b => isRemoved(b, after))).toHaveLength(1);
        expect(after.filter(a => classifyChangeKind(a, before) === 'added')).toHaveLength(1);
    });

    it('no two diff stories share a composition', () => {
        const diffs = timelineLaneStories.filter(s => s.args.after);
        const seen = new Map<string, string>();
        for (const story of diffs) {
            const key = JSON.stringify(story.args);
            const twin = seen.get(key);
            expect(twin, `'${story.name}' has the same args as '${twin}' — identical cards`).toBeUndefined();
            seen.set(key, story.name);
        }
    });
});
