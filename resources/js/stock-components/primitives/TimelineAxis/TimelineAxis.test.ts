import { describe, expect, it } from 'vitest';
import { createTimelineScale } from '@/stock-components/lib/timelineScale';
import { computeCalendar, computeTicks, renderTimelineAxis } from './TimelineAxis.harness';

/**
 * TimelineAxis — Vitest component + unit tests.
 *
 * Two test surfaces:
 *
 * 1. Pure tick-logic (computeAxisTicks via harness.computeTicks):
 *    Injected width → asserts labels, count, x positions.
 *    No DOM / ResizeObserver needed.
 *
 * 2. Component (renderTimelineAxis):
 *    Under happy-dom, measuredWidth === 0 (ResizeObserver returns 0).
 *    Asserts that the WIDTH GUARD works correctly:
 *    - No ticks rendered when width is 0.
 *    - axis-click is NOT emitted when width is 0.
 */

// ── 1. Pure tick-logic ───────────────────────────────────────────────────────

describe('computeAxisTicks (pure logic)', () => {
    describe('width guard', () => {
        it('returns [] when width is 0', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            expect(computeTicks(start, end, 0)).toEqual([]);
        });
    });

    describe('auto-interval selection', () => {
        it('selects month ticks for a short sub-quarter range (3 months)', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-03-31');
            const ticks = computeTicks(start, end, 1200);
            const labels = ticks.map(t => t.label);
            expect(labels).toContain('Jan 2024');
            expect(labels).toContain('Feb 2024');
            expect(labels).toContain('Mar 2024');
        });

        it('selects month ticks for a 1-year range (12 months ≤ 14-month boundary)', () => {
            // Decision: a 1-year range MUST show monthly ticks (not quarter).
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const ticks = computeTicks(start, end, 1200);
            const labels = ticks.map(t => t.label);
            expect(labels).toContain('Jan 2024');
            expect(labels).toContain('Jun 2024');
            expect(labels).toContain('Dec 2024');
            // Must NOT produce quarter labels for a 12-month range.
            expect(labels.some(l => l.startsWith('Q'))).toBe(false);
        });

        it('selects month ticks at the upper boundary (14 months)', () => {
            // 14 months = the last value that produces month ticks.
            const start = new Date('2024-01-01');
            const end = new Date('2025-03-01'); // 14 months
            const ticks = computeTicks(start, end, 1200);
            const labels = ticks.map(t => t.label);
            expect(labels.some(l => l.startsWith('Q'))).toBe(false);
            expect(labels).toContain('Jan 2024');
            expect(labels).toContain('Mar 2025');
        });

        it('selects quarter ticks just above the boundary (15 months)', () => {
            // 15 months = first value that flips to quarter ticks.
            const start = new Date('2024-01-01');
            const end = new Date('2025-04-01'); // 15 months
            const ticks = computeTicks(start, end, 1200);
            const labels = ticks.map(t => t.label);
            expect(labels.some(l => l.startsWith('Q'))).toBe(true);
        });

        it('selects quarter ticks for a ~2-year range (24 months, within 15–36 band)', () => {
            const start = new Date('2023-01-01');
            const end = new Date('2024-12-31');
            const ticks = computeTicks(start, end, 1200);
            const labels = ticks.map(t => t.label);
            expect(labels).toContain('Q1 2023');
            expect(labels).toContain('Q1 2024');
        });

        it('selects year ticks for a multi-year range (> 36 months)', () => {
            const start = new Date('2022-01-01');
            const end = new Date('2025-12-31');
            const ticks = computeTicks(start, end, 1200);
            const labels = ticks.map(t => t.label);
            expect(labels).toContain('2022');
            expect(labels).toContain('2023');
            expect(labels).toContain('2024');
            expect(labels).toContain('2025');
        });
    });

    describe('explicit interval override', () => {
        it('honours tickInterval="month" regardless of range', () => {
            const start = new Date('2022-01-01');
            const end = new Date('2025-12-31');
            const ticks = computeTicks(start, end, 1200, 'month');
            // With a 4-year range and monthly ticks there should be 48 boundaries.
            expect(ticks.length).toBe(48);
        });

        it('honours tickInterval="year" regardless of range', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const ticks = computeTicks(start, end, 1200, 'year');
            // Only 1 year tick (Jan 1 2024 is at the start boundary).
            const labels = ticks.map(t => t.label);
            expect(labels).toContain('2024');
        });

        it('honours tickInterval="quarter"', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const ticks = computeTicks(start, end, 1200, 'quarter');
            const labels = ticks.map(t => t.label);
            expect(labels).toEqual(['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024']);
        });
    });

    describe('tick positions (x offsets)', () => {
        it('first tick has x >= 0', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const ticks = computeTicks(start, end, 1200, 'quarter');
            expect(ticks[0].x).toBeGreaterThanOrEqual(0);
        });

        it('ticks are in ascending x order', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const ticks = computeTicks(start, end, 1200, 'month');
            for (let i = 1; i < ticks.length; i++) {
                expect(ticks[i].x).toBeGreaterThan(ticks[i - 1].x);
            }
        });

        it('first tick at start has x=0 when range aligns exactly', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            // Jan 1 2024 is at pixel 0 of a [2024-01-01, 2024-12-31] window.
            const ticks = computeTicks(start, end, 1200, 'month');
            expect(ticks[0].x).toBe(0);
        });
    });

    describe('axis-click date conversion (scale.date)', () => {
        it('maps x=0 to start date', () => {
            // Test via createTimelineScale directly — exercises the same code path
            // as the axis-click handler (which calls scale.date(offsetX)).
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const scale = createTimelineScale(start, end, 1200);
            expect(scale.date(0).getTime()).toBe(start.getTime());
        });

        it('maps x=width to end date', () => {
            const start = new Date('2024-01-01');
            const end = new Date('2024-12-31');
            const scale = createTimelineScale(start, end, 1200);
            expect(scale.date(1200).getTime()).toBe(end.getTime());
        });
    });
});

// ── 2. Component (width guard asserted under happy-dom) ──────────────────────

describe('TimelineAxis component', () => {
    describe('width guard — measuredWidth=0 (happy-dom default)', () => {
        it('renders the root container', () => {
            const h = renderTimelineAxis({
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            });
            // Root element should always be present.
            expect(h.container()).toBeTruthy();
        });

        it('renders NO tick labels when measuredWidth is 0', () => {
            const h = renderTimelineAxis({
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            });
            // Under happy-dom, ResizeObserver returns 0 — no ticks should render.
            expect(h.tickLabels()).toHaveLength(0);
        });

        it('does NOT emit axis-click when measuredWidth is 0', async () => {
            const h = renderTimelineAxis({
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            });
            await h.clickAt(200);
            // Width guard: scale is null when measuredWidth===0 → no emit.
            expect(h.emittedClicks()).toHaveLength(0);
        });
    });
});

// ── 3. Calendar mode (yearWidth set) ─────────────────────────────────────────

describe('calendar mode (pure layout)', () => {
    const start = new Date('2025-01-01T00:00:00Z');
    const end = new Date('2027-01-01T00:00:00Z');

    it('lays out every year the window touches at the fixed width', () => {
        const axis = computeCalendar(start, end, 720);
        expect(axis.years.map(y => y.year)).toEqual([2025, 2026]);
        expect(axis.years.map(y => y.x)).toEqual([0, 720]);
        expect(axis.width).toBe(1440);
    });

    it('reads an end on 1 January as the end of the year before', () => {
        expect(computeCalendar(start, new Date('2026-12-31T00:00:00Z'), 720).years).toHaveLength(2);
        expect(computeCalendar(start, end, 720).years).toHaveLength(2);
    });

    it('puts twelve month labels under each year, a twelfth of a year apart', () => {
        const axis = computeCalendar(start, end, 720);
        expect(axis.months).toHaveLength(24);
        expect(axis.months.slice(0, 3).map(m => [m.label, m.x])).toEqual([
            ['Jan', 0],
            ['Feb', 60],
            ['Mar', 120],
        ]);
        expect(axis.months[12]).toMatchObject({ label: 'Jan', x: 720 });
    });

    it('drops the month labels when a month is too narrow to hold one', () => {
        expect(computeCalendar(start, end, 120).months).toEqual([]);
    });

    it('marks the year and month of today and places the today dot', () => {
        const axis = computeCalendar(start, end, 720, '2026-10-01');
        expect(axis.years.filter(y => y.current).map(y => y.year)).toEqual([2026]);
        expect(axis.months.filter(m => m.current).map(m => m.key)).toEqual(['2026-10']);
        expect(axis.todayX).toBe(720 + 9 * 60);
    });

    it('has no today dot when today is outside the years', () => {
        expect(computeCalendar(start, end, 720, '2030-01-01').todayX).toBeNull();
        expect(computeCalendar(start, end, 720).todayX).toBeNull();
    });
});

describe('TimelineAxis component — calendar mode', () => {
    it('renders year and month labels without measuring itself', () => {
        const h = renderTimelineAxis({
            start: new Date('2026-01-01T00:00:00Z'),
            end: new Date('2026-12-31T00:00:00Z'),
            yearWidth: 720,
        });
        const labels = h.tickLabels();
        expect(labels).toContain('2026');
        expect(labels).toContain('Jan');
        expect(labels).toContain('Dec');
    });
});
